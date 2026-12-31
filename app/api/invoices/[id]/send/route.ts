import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, users } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import {
  resend,
  FROM_EMAIL,
  isResendConfigured,
  mapResendSendError,
} from '@/lib/email/resend'
import { invoiceSentTemplate } from '@/lib/email/templates'
import { demoReadOnly } from '@/lib/demo-guard'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const blocked = demoReadOnly(
    session.user,
    'The demo account cannot send emails.',
  )
  if (blocked) return blocked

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
  if (invoice.status === 'paid') {
    return Response.json(
      { error: 'PAID_INVOICE', message: 'This invoice is already paid.' },
      { status: 409 },
    )
  }

  const [client, user] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.users.findFirst({ where: eq(users.id, session.user.id) }),
  ])

  if (!client || !user) {
    return Response.json({ error: 'Data error' }, { status: 500 })
  }

  if (!isResendConfigured()) {
    console.error('[Resend send error]', {
      name:       'missing_api_key',
      message:    'RESEND_API_KEY is not set',
      statusCode: null,
    })
    return Response.json(
      { error: "Email isn't configured" },
      { status: 500 },
    )
  }

  if (!client.email?.trim()) {
    console.error('[Resend send error]', {
      name:       'validation_error',
      message:    'Invoice client has no email',
      statusCode: null,
    })
    return Response.json(
      { error: 'Invalid recipient email' },
      { status: 400 },
    )
  }

  const invoiceUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${id}/view`

  const dueDate = new Date(invoice.dueDate).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })

  let html: string
  try {
    html = invoiceSentTemplate({
      invoiceNumber: invoice.invoiceNumber,
      clientName:    client.name,
      senderName:    user.businessName || user.name,
      total:         invoice.total,
      currency:      invoice.currency ?? 'USD',
      dueDate,
      invoiceUrl,
      notes:         message || invoice.notes,
    })
  } catch (err) {
    console.error('[Resend send error]', {
      name:       'template_error',
      message:    err instanceof Error ? err.message : 'Template render failed',
      statusCode: null,
    })
    return Response.json(
      { error: "Couldn't send, try again" },
      { status: 500 },
    )
  }

  // Send via Resend
  const { error } = await resend.emails.send({
    from:    FROM_EMAIL,
    to:      client.email,
    subject: `Invoice ${invoice.invoiceNumber} from ${user.businessName || user.name} — ${
      invoice.currency === 'USD' ? '$' :
      invoice.currency === 'EUR' ? '€' :
      invoice.currency === 'GBP' ? '£' : '৳'
    }${parseFloat(invoice.total).toFixed(2)} due ${dueDate}`,
    html,
  })

  if (error) {
    console.error('[Resend send error]', {
      name:       error.name,
      message:    error.message,
      statusCode: error.statusCode,
    })
    return Response.json(
      { error: mapResendSendError(error) },
      { status: 500 },
    )
  }

  // Drafts become sent. A reminder for an overdue invoice stays overdue.
  await db
    .update(invoices)
    .set({ status: 'sent', updatedAt: new Date() })
    .where(
      and(
        eq(invoices.id, id),
        eq(invoices.userId, session.user.id),
        eq(invoices.status, 'draft'),
      ),
    )

  return Response.json({ success: true })
}
