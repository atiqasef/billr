import { getSession } from '@/lib/session'
import { db, sql } from '@/lib/db'
import { invoices, clients, lineItems } from '@/lib/db/schema'
import { eq, and, count, lt, gte } from 'drizzle-orm'
import { calcSubtotal, calcVat, calcTotal } from '@/lib/invoice-calc'
import { ensureUserProfile } from '@/lib/ensure-user-profile'
import { createId } from '@paralleldrive/cuid2'
import { invoiceFormSchema } from '@/lib/validations'
import { z } from 'zod'

const createInvoiceBodySchema = invoiceFormSchema.extend({
  aiGenerated: z.boolean().optional(),
  aiRawPrompt: z.string().max(500).nullable().optional(),
})

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const userId = session.user.id

  // Ensure profile row exists (handles first-ever invoice creation)
  await ensureUserProfile(userId, session.user.name, session.user.email)

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return Response.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const parsed = createInvoiceBodySchema.safeParse(rawBody)
  if (!parsed.success) {
    return Response.json(
      {
        error:   'VALIDATION_ERROR',
        message: 'Invalid invoice data',
        issues:  parsed.error.issues.map(i => ({
          path:    i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 }
    )
  }

  const {
    clientName,
    clientEmail,
    currency,
    issueDate,
    dueDate,
    lineItems: items,
    mushakEnabled,
    vatRate,
    notes,
    aiGenerated,
    aiRawPrompt,
  } = parsed.data

  // ── Find or create client ──────────────────────────────────
  let client = await db.query.clients.findFirst({
    where: and(
      eq(clients.userId, userId),
      eq(clients.email, clientEmail.toLowerCase().trim())
    ),
  })

  if (!client) {
    const [newClient] = await db.insert(clients).values({
      id:     createId(),
      userId,
      name:   clientName.trim(),
      email:  clientEmail.toLowerCase().trim(),
    }).returning()
    client = newClient
  }

  // ── Calculate totals on the server — never trust client amounts ──
  const computedItems = items.map((item) => ({
    ...item,
    amount: (parseFloat(item.quantity) * parseFloat(item.unitPrice)).toFixed(2),
  }))

  const subtotal  = calcSubtotal(computedItems)
  const vatAmount = mushakEnabled ? calcVat(subtotal, vatRate) : '0.00'
  const total     = calcTotal(subtotal, vatAmount)

  // ── Atomic free-tier check + invoice number + insert ───────
  // Driver is drizzle-orm/neon-http (no interactive transactions).
  // One SQL statement takes pg_advisory_xact_lock(user) for the
  // implicit transaction, then INSERT ... SELECT with the monthly
  // count condition and next INV-#### from total count.
  const invoiceId = createId()
  const firstOfMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1,
  )
  const resolvedVatRate = mushakEnabled ? vatRate : '0.00'
  const resolvedNotes = notes || null
  const resolvedAiGenerated = aiGenerated ?? false
  const resolvedAiRawPrompt = aiRawPrompt ?? null

  const inserted = await sql`
    WITH lock AS (
      SELECT pg_advisory_xact_lock(872014, hashtext(${userId}))
    ),
    plan_row AS (
      SELECT COALESCE(plan, 'free') AS plan
      FROM users
      WHERE id = ${userId}
    ),
    counts AS (
      SELECT
        (
          SELECT COUNT(*)::int FROM invoices
          WHERE user_id = ${userId}
            AND created_at >= ${firstOfMonth}
        ) AS used_this_month,
        (
          SELECT COUNT(*)::int FROM invoices
          WHERE user_id = ${userId}
        ) AS total_count
    ),
    allowed AS (
      SELECT
        c.used_this_month,
        c.total_count,
        COALESCE(p.plan, 'free') AS plan
      FROM counts c
      CROSS JOIN lock
      LEFT JOIN plan_row p ON true
    )
    INSERT INTO invoices (
      id, user_id, client_id, invoice_number, status, currency,
      issue_date, due_date, subtotal, vat_rate, vat_amount, total,
      mushak_enabled, notes, ai_generated, ai_raw_prompt
    )
    SELECT
      ${invoiceId},
      ${userId},
      ${client!.id},
      'INV-' || lpad((a.total_count + 1)::text, 4, '0'),
      'draft',
      ${currency}::currency,
      ${new Date(issueDate).toISOString()}::timestamp,
      ${new Date(dueDate).toISOString()}::timestamp,
      ${subtotal},
      ${resolvedVatRate},
      ${vatAmount},
      ${total},
      ${mushakEnabled},
      ${resolvedNotes},
      ${resolvedAiGenerated},
      ${resolvedAiRawPrompt}
    FROM allowed a
    WHERE a.plan = 'pro' OR a.used_this_month < 5
    RETURNING id, invoice_number
  `

  if (!inserted || inserted.length === 0) {
    const usedResult = await db
      .select({ count: count() })
      .from(invoices)
      .where(
        and(
          eq(invoices.userId, userId),
          gte(invoices.createdAt, firstOfMonth)
        )
      )
    return Response.json(
      {
        error: 'FREE_TIER_LIMIT',
        used:  Number(usedResult[0].count),
        limit: 5,
      },
      { status: 403 }
    )
  }

  const invoiceNumber = String(inserted[0].invoice_number)

  await db.insert(lineItems).values(
    computedItems.map((item, idx) => ({
      id:          createId(),
      invoiceId,
      description: item.description,
      quantity:    item.quantity,
      unitPrice:   item.unitPrice,
      amount:      item.amount,
      sortOrder:   idx,
    }))
  )

  return Response.json({ success: true, invoiceId, invoiceNumber })
}

// ── GET: list invoices ─────────────────────────────────────────
export async function GET() {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // Lazy overdue update
  await markOverdueInvoices(session.user.id)

  const rows = await db.query.invoices.findMany({
    where: eq(invoices.userId, session.user.id),
    with:  { client: true },
    orderBy: (inv, { desc }) => [desc(inv.createdAt)],
  })

  return Response.json({ invoices: rows })
}

async function markOverdueInvoices(userId: string) {
  await db
    .update(invoices)
    .set({ status: 'overdue', updatedAt: new Date() })
    .where(
      and(
        eq(invoices.userId, userId),
        eq(invoices.status, 'sent'),
        lt(invoices.dueDate, new Date())
      )
    )
}
