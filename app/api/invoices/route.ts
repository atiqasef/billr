import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, lineItems, users } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { calcSubtotal, calcVat, calcTotal } from '@/lib/invoice-calc'
import { ensureUserProfile } from '@/lib/ensure-user-profile'
import { createId } from '@paralleldrive/cuid2'

// Install cuid2 if not already:
// npm install @paralleldrive/cuid2

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const userId = session.user.id

  // Ensure profile row exists (handles first-ever invoice creation)
  await ensureUserProfile(userId, session.user.name, session.user.email)

  const body = await req.json()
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
  } = body

  // ── Billing gate ───────────────────────────────────────────
  const { canCreate, count: usedCount } = await checkBillingLimit(userId)
  if (!canCreate) {
    return Response.json(
      { error: 'FREE_TIER_LIMIT', used: usedCount, limit: 5 },
      { status: 403 }
    )
  }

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

  // ── Calculate totals ───────────────────────────────────────
  const computedItems = items.map((item: any) => ({
    ...item,
    amount: (parseFloat(item.quantity) * parseFloat(item.unitPrice)).toFixed(2),
  }))

  const subtotal  = calcSubtotal(computedItems)
  const vatAmount = mushakEnabled ? calcVat(subtotal, vatRate) : '0.00'
  const total     = calcTotal(subtotal, vatAmount)

  // ── Get next invoice number ────────────────────────────────
  const countResult = await db
    .select({ count: count() })
    .from(invoices)
    .where(eq(invoices.userId, userId))

  const invoiceNumber = `INV-${(Number(countResult[0].count) + 1)
    .toString().padStart(4, '0')}`

  // ── Insert invoice + line items ──────
  const invoiceId = createId()

  await db.insert(invoices).values({
    id:            invoiceId,
    userId,
    clientId:      client!.id,
    invoiceNumber,
    status:        'draft',
    currency,
    issueDate:     new Date(issueDate),
    dueDate:       new Date(dueDate),
    subtotal,
    vatRate:       mushakEnabled ? vatRate : '0.00',
    vatAmount,
    total,
    mushakEnabled,
    notes:         notes || null,
    aiGenerated:   aiGenerated ?? false,
    aiRawPrompt:   aiRawPrompt ?? null,
  })

  await db.insert(lineItems).values(
    computedItems.map((item: any, idx: number) => ({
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

// ── Helpers ────────────────────────────────────────────────────

import { count, lt } from 'drizzle-orm'

async function checkBillingLimit(userId: string) {
  const now          = new Date()
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  // Check user plan first
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  })
  if ((user as any)?.plan === 'pro') return { canCreate: true, count: 0 }

  const result = await db
    .select({ count: count() })
    .from(invoices)
    .where(
      and(
        eq(invoices.userId, userId),
        gte(invoices.createdAt, firstOfMonth)
      )
    )

  const used = Number(result[0].count)
  return { canCreate: used < 5, count: used }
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

// Add to imports at top:
import { gte } from 'drizzle-orm'