import { getSession } from '@/lib/session'
import { db, sql } from '@/lib/db'
import { invoices, clients } from '@/lib/db/schema'
import { eq, and, count, gte } from 'drizzle-orm'
import { calcSubtotal, calcVat, calcTotal } from '@/lib/invoice-calc'
import { ensureUserProfile } from '@/lib/ensure-user-profile'
import { createId } from '@paralleldrive/cuid2'
import { invoiceFormSchema } from '@/lib/validations'
import { demoReadOnly } from '@/lib/demo-guard'
import { markOverdueInvoices } from '@/lib/mark-overdue'
import { z } from 'zod'

const createInvoiceBodySchema = invoiceFormSchema.extend({
  aiGenerated: z.boolean().optional(),
  aiRawPrompt: z.string().max(500).nullable().optional(),
})

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const blocked = demoReadOnly(
    session.user,
    'The demo account cannot save invoices. Create a free account to save this one.',
  )
  if (blocked) return blocked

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

  // ── Free-tier check, invoice number and inserts, all or nothing ──
  // The lock is its own statement on purpose: in READ COMMITTED a statement
  // only sees rows committed before it started, so taking the lock inside the
  // INSERT would still let two parallel saves read the same latest number.
  const invoiceId = createId()
  const firstOfMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1,
  )
  const itemRows = JSON.stringify(
    computedItems.map((item, idx) => ({
      id:          createId(),
      description: item.description,
      quantity:    item.quantity,
      unit_price:  item.unitPrice,
      amount:      item.amount,
      sort_order:  idx,
    })),
  )

  const [, inserted] = await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(872014, hashtext(${userId}))`,
    sql`
      WITH used AS (
        SELECT COUNT(*)::int AS this_month
        FROM invoices
        WHERE user_id = ${userId} AND created_at >= ${firstOfMonth}
      ),
      latest AS (
        SELECT COALESCE(MAX(substring(invoice_number FROM 5)::bigint), 0) + 1 AS next
        FROM invoices
        WHERE user_id = ${userId} AND invoice_number ~ '^INV-[0-9]{1,15}$'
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
        'INV-' || lpad(latest.next::text, greatest(4, length(latest.next::text)), '0'),
        'draft',
        ${currency}::currency,
        ${new Date(issueDate).toISOString()}::timestamp,
        ${new Date(dueDate).toISOString()}::timestamp,
        ${subtotal}::numeric,
        ${mushakEnabled ? vatRate : '0.00'}::numeric,
        ${vatAmount}::numeric,
        ${total}::numeric,
        ${mushakEnabled}::boolean,
        ${notes || null}::text,
        ${aiGenerated ?? false}::boolean,
        ${aiRawPrompt ?? null}::text
      FROM used CROSS JOIN latest
      WHERE used.this_month < 5
        OR EXISTS (SELECT 1 FROM users WHERE id = ${userId} AND plan = 'pro')
      RETURNING id, invoice_number
    `,
    // Inserts nothing when the free-tier check above blocked the invoice.
    sql`
      INSERT INTO line_items (
        id, invoice_id, description, quantity, unit_price, amount, sort_order
      )
      SELECT item.id, inv.id, item.description, item.quantity,
             item.unit_price, item.amount, item.sort_order
      FROM jsonb_to_recordset(${itemRows}::jsonb) AS item(
        id text, description text, quantity numeric,
        unit_price numeric, amount numeric, sort_order int
      )
      JOIN invoices inv ON inv.id = ${invoiceId}
    `,
  ], { isolationLevel: 'ReadCommitted' })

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
