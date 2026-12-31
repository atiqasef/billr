import { and, eq, lt } from 'drizzle-orm'
import { db } from './db'
import { invoices } from './db/schema'
import { startOfDayUTC } from './invoice-rules'

/** Move sent invoices past their due date to overdue. Runs lazily on read. */
export async function markOverdueInvoices(userId: string) {
  await db
    .update(invoices)
    .set({ status: 'overdue', updatedAt: new Date() })
    .where(
      and(
        eq(invoices.userId, userId),
        eq(invoices.status, 'sent'),
        lt(invoices.dueDate, startOfDayUTC()),
      ),
    )
}
