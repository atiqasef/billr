import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, users } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { resend, FROM_EMAIL } from '@/lib/email/resend'
import { invoiceSentTemplate } from '@/lib/email/templates'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const { message } = await req.json().catch(() => ({ message: '' }))

  // Fetch invoice — must belong to current user
  const invoice = await db.query.invoices.findFirst({
    where: and(
      eq(invoices.id, id),
      eq(invoices.userId, session.user.id)
    ),
  })
  if (!invoice) {
    return Response.json({ error: 'Invoice not found' }, { status: 404 })
  }

  const [client, user] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.users.findFirst({ where: eq(users.id, session.user.id) }),
  ])

  if (!client || !user) {
    return Response.json({ error: 'Data error' }, { status: 500 })
  }

  const invoiceUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${id}/view`

  const dueDate = new Date(invoice.dueDate).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })

  // Send via Resend
  const { error } = await resend.emails.send({
    from:    FROM_EMAIL,
    to:      client.email,
    subject: `Invoice ${invoice.invoiceNumber} from ${user.businessName || user.name} — ${
      invoice.currency === 'USD' ? '$' :
      invoice.currency === 'EUR' ? '€' :
      invoice.currency === 'GBP' ? '£' : '৳'
    }${parseFloat(invoice.total).toFixed(2)} due ${dueDate}`,
    html: invoiceSentTemplate({
      invoiceNumber: invoice.invoiceNumber,
      clientName:    client.name,
      senderName:    user.businessName || user.name,
      total:         invoice.total,
      currency:      invoice.currency ?? 'USD',
      dueDate,
      invoiceUrl,
      notes:         message || invoice.notes,
    }),
  })

  if (error) {
    console.error('[Resend send error]', error)
    return Response.json({ error: 'Email delivery failed' }, { status: 500 })
  }

  // Update status to 'sent'
  await db
    .update(invoices)
    .set({ status: 'sent', updatedAt: new Date() })
    .where(eq(invoices.id, id))

  return Response.json({ success: true })
}