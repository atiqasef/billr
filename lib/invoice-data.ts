import { db } from './db'
import { invoices, clients, users, lineItems } from './db/schema'
import { eq } from 'drizzle-orm'

export type PublicInvoiceData = {
  invoice: typeof invoices.$inferSelect
  client:  typeof clients.$inferSelect
  user:    typeof users.$inferSelect
  items:   (typeof lineItems.$inferSelect)[]
}

export async function getPublicInvoiceData(
  invoiceId: string,
  opts?: { viewerUserId?: string | null }
): Promise<PublicInvoiceData | null> {
  const invoice = await db.query.invoices.findFirst({
    where: eq(invoices.id, invoiceId),
  })
  if (!invoice) return null

  // Draft invoices are private unless the owner is viewing
  if (invoice.status === 'draft') {
    if (!opts?.viewerUserId || opts.viewerUserId !== invoice.userId) {
      return null
    }
  }

  const [client, user, items] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.users.findFirst({ where: eq(users.id, invoice.userId) }),
    db.query.lineItems.findMany({
      where: eq(lineItems.invoiceId, invoiceId),
      orderBy: (lineItems, { asc }) => [asc(lineItems.sortOrder)],
    }),
  ])

  if (!client || !user) return null

  return { invoice, client, user, items }
}
