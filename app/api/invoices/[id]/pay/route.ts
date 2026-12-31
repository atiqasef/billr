import { after, NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, users } from '@/lib/db/schema'
import { eq, and, ne } from 'drizzle-orm'
import { resend, FROM_EMAIL, isResendConfigured } from '@/lib/email/resend'
import { paymentConfirmationTemplate } from '@/lib/email/templates'
import { demoReadOnly } from '@/lib/demo-guard'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const blocked = demoReadOnly(
    session.user,
    'The demo account cannot change invoice status.',
  )
  if (blocked) return blocked

  const { id } = await params

  // Must own this invoice. Skipping paid ones keeps the first paidAt and
  // stops a double click from emailing the client twice.
  const [invoice] = await db
    .update(invoices)
    .set({ status: 'paid', paidAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(invoices.id, id),
        eq(invoices.userId, session.user.id),
        ne(invoices.status, 'paid'),
      )
    )
    .returning()

  if (!invoice) {
    const existing = await db.query.invoices.findFirst({
      where: and(eq(invoices.id, id), eq(invoices.userId, session.user.id)),
    })
    return existing
      ? Response.json({ success: true })
      : Response.json({ error: 'Invoice not found' }, { status: 404 })
  }

  const [client, user] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.users.findFirst({ where: eq(users.id, session.user.id) }),
  ])

  if (!client || !user || !isResendConfigured()) {
    return Response.json({ success: true }) // Paid but no email — acceptable
  }

  const invoiceUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${id}/view`

  const dueDate = new Date(invoice.dueDate).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })

  const email = {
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
  }

  // Respond first, but keep the function alive until the email is handed over.
  after(async () => {
    try {
      const { error } = await resend.emails.send(email)
      if (error) console.error('[Resend pay confirm error]', error.name, error.message)
    } catch (err) {
      console.error('[Resend pay confirm error]', err)
    }
  })

  return Response.json({ success: true })
}
