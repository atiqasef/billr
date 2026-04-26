import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, users } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { resend, FROM_EMAIL } from '@/lib/email/resend'
import { paymentConfirmationTemplate } from '@/lib/email/templates'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  // Update to paid — must own this invoice
  const [invoice] = await db
    .update(invoices)
    .set({ status: 'paid', paidAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(invoices.id, id),
        eq(invoices.userId, session.user.id)
      )
    )
    .returning()

  if (!invoice) {
    return Response.json({ error: 'Invoice not found' }, { status: 404 })
  }

  const [client, user] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.users.findFirst({ where: eq(users.id, session.user.id) }),
  ])

  if (!client || !user) {
    return Response.json({ success: true })   // Paid but no email — acceptable
  }

  const invoiceUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${id}/view`

  const dueDate = new Date(invoice.dueDate).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })

  // Fire-and-forget — don't block response on email delivery
  resend.emails.send({
    from:    FROM_EMAIL,
    to:      client.email,
    subject: `Payment confirmed — Invoice ${invoice.invoiceNumber}`,
    html: paymentConfirmationTemplate({
      invoiceNumber: invoice.invoiceNumber,
      clientName:    client.name,
      senderName:    user.businessName || user.name,
      total:         invoice.total,
      currency:      invoice.currency ?? 'USD',
      dueDate,
      invoiceUrl,
    }),
  }).catch(err => console.error('[Resend pay confirm error]', err))

  return Response.json({ success: true })
}