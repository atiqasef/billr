import { db } from './db'
import { invoices, users } from './db/schema'
import { eq, and, lt } from 'drizzle-orm'

export type InvoiceWithClient = {
  id:            string
  invoiceNumber: string
  status:        string
  currency:      string
  total:         string
  dueDate:       Date | string
  createdAt:     Date | string
  client: {
    name:  string
    email: string
  }
}

export type DashboardStats = {
  /** Per-currency totals, e.g. "USD 1,200.00 · EUR 300.00" */
  outstanding:       string
  paidThisMonth:     string
  overdueCount:      number
  invoicesThisMonth: number
}

function formatCurrencyTotals(totals: Record<string, number>): string {
  const entries = Object.entries(totals)
    .filter(([, amount]) => amount > 0)
    .sort(([a], [b]) => a.localeCompare(b))

  if (entries.length === 0) return '—'

  return entries
    .map(([currency, amount]) => {
      const formatted = amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
      return `${currency} ${formatted}`
    })
    .join(' · ')
}

export async function getDashboardData(userId: string): Promise<{
  invoices: InvoiceWithClient[]
  stats:    DashboardStats
  plan:     string
}> {
  // Lazy overdue sweep before fetching
  await markOverdueInvoices(userId)

  const rows = await db.query.invoices.findMany({
    where: eq(invoices.userId, userId),
    with:  { client: true },
    orderBy: (inv, { desc }) => [desc(inv.createdAt)],
  })

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  })

  // Stats computed in a single pass — no extra queries
  const now          = new Date()
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const outstandingByCurrency: Record<string, number> = {}
  const paidByCurrency: Record<string, number> = {}
  let overdueCount  = 0
  let invoicesThisMonth = 0

  for (const inv of rows) {
    const total = parseFloat(inv.total)
    const currency = inv.currency ?? 'USD'
    const createdAt = new Date(inv.createdAt!)

    if (createdAt >= firstOfMonth) invoicesThisMonth++

    if (inv.status === 'sent' || inv.status === 'overdue') {
      outstandingByCurrency[currency] =
        (outstandingByCurrency[currency] ?? 0) + total
    }
    if (inv.status === 'overdue') {
      overdueCount++
    }
    if (inv.status === 'paid' && inv.paidAt && new Date(inv.paidAt) >= firstOfMonth) {
      paidByCurrency[currency] = (paidByCurrency[currency] ?? 0) + total
    }
  }

  const formatted: InvoiceWithClient[] = rows.map(row => ({
    id:            row.id,
    invoiceNumber: row.invoiceNumber,
    status:        row.status ?? 'draft',
    currency:      row.currency ?? 'USD',
    total:         row.total,
    dueDate:       row.dueDate,
    createdAt:     row.createdAt!,
    client: {
      name:  row.client?.name  ?? 'Unknown',
      email: row.client?.email ?? '',
    },
  }))

  return {
    invoices: formatted,
    stats: {
      outstanding:      formatCurrencyTotals(outstandingByCurrency),
      paidThisMonth:    formatCurrencyTotals(paidByCurrency),
      overdueCount,
      invoicesThisMonth,
    },
    plan: user?.plan ?? 'free',
  }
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
