import { and, eq, gte } from 'drizzle-orm'
import { db } from './db'
import { clients, invoices, lineItems, users } from './db/schema'
import { calcLineAmount, calcSubtotal, calcTotal, calcVat } from './invoice-calc'
import { startOfDayUTC } from './invoice-rules'

const DAY_MS = 86_400_000

const DEMO_PROFILE = {
  businessName:  'Demo Freelancer',
  payoneerEmail: 'demo@example.com',
  wiseHandle:    '@demo-freelancer',
  bkashNumber:   '01XXXXXXXXX',
}

const CLIENTS = [
  ['Harbor Lane Coffee', 'accounts@harborlane.example.com'],
  ['Northwind Studio',   'maya@northwind.example.com'],
  ['Cedar Clinic',       'office@cedarclinic.example.com'],
  ['Ridge Cycles',       'tom@ridgecycles.example.com'],
  ['Shapla Textiles',    'billing@shapla.example.com'],
] as const

type DemoInvoice = {
  client:   number
  status:   'draft' | 'sent' | 'paid' | 'overdue'
  currency: 'USD' | 'EUR' | 'GBP' | 'BDT'
  /** Days from today. */
  issued:   number
  due:      number
  paid?:    number
  mushak?:  boolean
  notes?:   string
  items:    [description: string, quantity: string, unitPrice: string][]
}

const INVOICES: DemoInvoice[] = [
  { client: 3, status: 'paid', currency: 'USD', issued: -74, due: -60, paid: -63,
    notes: 'Thank you for the project!',
    items: [['WooCommerce checkout fix', '1', '320.00'], ['Speed optimisation', '1', '180.00']] },
  { client: 1, status: 'paid', currency: 'USD', issued: -48, due: -34, paid: -36,
    items: [['Landing page design', '1', '650.00'], ['Next.js build', '18', '35.00']] },
  { client: 0, status: 'overdue', currency: 'USD', issued: -33, due: -12,
    notes: 'Second reminder sent.',
    items: [['Online ordering setup', '1', '540.00']] },
  { client: 2, status: 'paid', currency: 'GBP', issued: -20, due: -6, paid: 0,
    items: [['Booking form integration', '1', '480.00'], ['Email notifications', '1', '120.00']] },
  { client: 1, status: 'sent', currency: 'USD', issued: -9, due: 12,
    items: [['Dashboard development', '24', '35.00'], ['API integration', '1', '260.00']] },
  { client: 4, status: 'sent', currency: 'BDT', issued: -6, due: 15, mushak: true,
    notes: 'VAT included as per Mushak-6.3.',
    items: [['Product catalogue website', '1', '45000.00'], ['Product photo upload', '60', '50.00']] },
  { client: 3, status: 'sent', currency: 'EUR', issued: -2, due: 28,
    items: [['Shipping rate plugin', '1', '390.00']] },
  { client: 0, status: 'draft', currency: 'USD', issued: 0, due: 14,
    items: [['Monthly maintenance', '1', '150.00']] },
]

/** Sample records dated around `now`, with totals from the real invoice maths. */
export function buildDemoData(userId: string, now: Date = new Date()) {
  const today = startOfDayUTC(now).getTime()
  const lastMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime() - 1
  const day   = (offset: number) => new Date(today + offset * DAY_MS)

  const clientRows = CLIENTS.map(([name, email], i) => ({
    id: `client_demo_${pad(i + 1)}`, userId, name, email,
  }))

  const lineItemRows: (typeof lineItems.$inferInsert)[] = []
  const invoiceRows = INVOICES.map((inv, i): typeof invoices.$inferInsert => {
    const id    = `inv_demo_${pad(i + 1)}`
    const items = inv.items.map(([description, quantity, unitPrice], n) => ({
      id: `li_demo_${pad(i + 1)}_${n + 1}`,
      invoiceId: id,
      description,
      quantity,
      unitPrice,
      amount:    calcLineAmount(quantity, unitPrice),
      sortOrder: n,
    }))
    lineItemRows.push(...items)

    const subtotal  = calcSubtotal(items)
    const vatRate   = inv.mushak ? '15.00' : '0.00'
    const vatAmount = calcVat(subtotal, vatRate)

    return {
      id,
      userId,
      clientId:      clientRows[inv.client].id,
      invoiceNumber: `INV-${String(i + 1).padStart(4, '0')}`,
      status:        inv.status,
      currency:      inv.currency,
      issueDate:     day(inv.issued),
      dueDate:       day(inv.due),
      subtotal,
      vatRate,
      vatAmount,
      total:         calcTotal(subtotal, vatAmount),
      mushakEnabled: Boolean(inv.mushak),
      notes:         inv.notes ?? null,
      // "Paid today" keeps the current time so it always counts in this month.
      paidAt:        inv.paid === undefined ? null : inv.paid === 0 ? now : day(inv.paid),
      // Only the newest two count towards this month, so the demo never shows
      // the free-plan limit as reached.
      createdAt:     i < INVOICES.length - 2
        ? new Date(Math.min(day(inv.issued).getTime(), lastMonth - (INVOICES.length - i) * 60_000))
        : day(inv.issued),
    }
  })

  return { clients: clientRows, invoices: invoiceRows, lineItems: lineItemRows }
}

function pad(n: number) {
  return String(n).padStart(3, '0')
}

/** Replace everything the demo user owns with fresh sample records, all or nothing. */
export async function resetDemoData(userId: string, now: Date = new Date()) {
  const data = buildDemoData(userId, now)
  await db.batch([
    db.delete(invoices).where(eq(invoices.userId, userId)), // line items cascade
    db.delete(clients).where(eq(clients.userId, userId)),
    db.update(users).set(DEMO_PROFILE).where(eq(users.id, userId)),
    db.insert(clients).values(data.clients),
    db.insert(invoices).values(data.invoices),
    db.insert(lineItems).values(data.lineItems),
  ])
}

/**
 * The sample dates age, so the demo would slowly fill with overdue invoices and an
 * empty "Paid this month". Refresh it once a month, when no payment falls in the
 * current month. Only call this for the demo user.
 */
export async function refreshDemoDataIfStale(userId: string, now: Date = new Date()) {
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  try {
    const current = await db.query.invoices.findFirst({
      where: and(eq(invoices.userId, userId), gte(invoices.paidAt, firstOfMonth)),
    })
    if (!current) await resetDemoData(userId, now)
  } catch (err) {
    // Two visitors can trigger this together. The loser keeps the winner's data.
    console.error('[demo] refresh failed', err instanceof Error ? err.message : err)
  }
}
