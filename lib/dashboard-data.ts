import { db } from './db'
import { invoices, clients, users } from './db/schema'
import { eq, and, lt, gte, count } from 'drizzle-orm'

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
  outstanding:      string   // sum of sent+overdue totals
  paidThisMonth:    string   // sum of paid totals this month
  overdueCount:     number
  invoicesThisMonth: number  // for free tier display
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

  let outstanding   = 0
  let paidThisMonth = 0
  let overdueCount  = 0
  let invoicesThisMonth = 0

  for (const inv of rows) {
    const total = parseFloat(inv.total)
    const createdAt = new Date(inv.createdAt!)

    if (createdAt >= firstOfMonth) invoicesThisMonth++

    if (inv.status === 'sent' || inv.status === 'overdue') {
      outstanding += total
    }
    if (inv.status === 'overdue') {
      overdueCount++
    }
    if (inv.status === 'paid' && new Date(inv.paidAt!) >= firstOfMonth) {
      paidThisMonth += total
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
      name:  (row as any).client?.name  ?? 'Unknown',
      email: (row as any).client?.email ?? '',
    },
  }))

  return {
    invoices: formatted,
    stats: {
      outstanding:      outstanding.toFixed(2),
      paidThisMonth:    paidThisMonth.toFixed(2),
      overdueCount,
      invoicesThisMonth,
    },
    plan: (user as any)?.plan ?? 'free',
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