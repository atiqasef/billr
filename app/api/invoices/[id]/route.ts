import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, lineItems } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { createId } from '@paralleldrive/cuid2'
import { invoiceFormSchema } from '@/lib/validations'
import { calcSubtotal, calcVat, calcTotal } from '@/lib/invoice-calc'
import { isPastDue } from '@/lib/invoice-rules'
import { isDemoUser } from '@/lib/is-demo-user'

const EDITABLE_STATUSES = new Set(['draft', 'sent', 'overdue'])

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  const invoice = await db.query.invoices.findFirst({
    where: and(
      eq(invoices.id, id),
      eq(invoices.userId, session.user.id)
    ),
  })

  if (!invoice) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  const [client, items] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.lineItems.findMany({
      where:   eq(lineItems.invoiceId, id),
      orderBy: (li, { asc }) => [asc(li.sortOrder)],
    }),
  ])

  return Response.json({ invoice, client, items })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (isDemoUser(session.user)) {
    return Response.json(
      {
        error:   'DEMO_READ_ONLY',
        message: 'Demo account cannot delete invoices.',
      },
      { status: 403 },
    )
  }

  const { id } = await params

  const existing = await db.query.invoices.findFirst({
    where: and(
      eq(invoices.id, id),
      eq(invoices.userId, session.user.id)
    ),
  })

  if (!existing) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  if (existing.status === 'paid') {
    return Response.json(
      {
        error:   'PAID_INVOICE',
        message: 'Paid invoices cannot be deleted.',
      },
      { status: 409 },
    )
  }

  const deleted = await db
    .delete(invoices)
    .where(
      and(
        eq(invoices.id, id),
        eq(invoices.userId, session.user.id)
      )
    )
    .returning()

  if (deleted.length === 0) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  return Response.json({ success: true })
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (isDemoUser(session.user)) {
    return Response.json(
      {
        error:   'DEMO_READ_ONLY',
        message: 'Demo account cannot edit invoices.',
      },
      { status: 403 },
    )
  }

  const { id } = await params
  const userId = session.user.id

  const existing = await db.query.invoices.findFirst({
    where: and(
      eq(invoices.id, id),
      eq(invoices.userId, userId)
    ),
  })

  if (!existing) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  if (existing.status === 'paid') {
    return Response.json(
      {
        error:   'PAID_INVOICE',
        message: 'Paid invoices cannot be edited.',
      },
      { status: 409 },
    )
  }

  if (!EDITABLE_STATUSES.has(existing.status ?? 'draft')) {
    return Response.json(
      {
        error:   'NOT_EDITABLE',
        message: 'This invoice cannot be edited.',
      },
      { status: 409 },
    )
  }

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return Response.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid JSON body' },
      { status: 400 },
    )
  }

  const parsed = invoiceFormSchema.safeParse(rawBody)
  if (!parsed.success) {
    return Response.json(
      {
        error:   'VALIDATION_ERROR',
        message: 'Invalid invoice data',
        issues:  parsed.error.issues.map(i => ({
          path:    i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 },
    )
  }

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
  } = parsed.data

  // Find or create client for this user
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
  } else if (client.name !== clientName.trim()) {
    const [updatedClient] = await db
      .update(clients)
      .set({ name: clientName.trim() })
      .where(eq(clients.id, client.id))
      .returning()
    client = updatedClient
  }

  const computedItems = items.map((item) => ({
    ...item,
    amount: (parseFloat(item.quantity) * parseFloat(item.unitPrice)).toFixed(2),
  }))

  const subtotal  = calcSubtotal(computedItems)
  const vatAmount = mushakEnabled ? calcVat(subtotal, vatRate) : '0.00'
  const total     = calcTotal(subtotal, vatAmount)

  // A new due date can put an overdue invoice back on time.
  const status =
    existing.status === 'overdue' && !isPastDue(dueDate) ? 'sent' : existing.status

  // One transaction, so a failure cannot leave the invoice without line items.
  const [[updated]] = await db.batch([
    db
      .update(invoices)
      .set({
        clientId:      client!.id,
        status,
        currency,
        issueDate:     new Date(issueDate),
        dueDate:       new Date(dueDate),
        subtotal,
        vatRate:       mushakEnabled ? vatRate : '0.00',
        vatAmount,
        total,
        mushakEnabled,
        notes:         notes || null,
        updatedAt:     new Date(),
      })
      .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
      .returning(),
    db.delete(lineItems).where(eq(lineItems.invoiceId, id)),
    db.insert(lineItems).values(
      computedItems.map((item, idx) => ({
        id:          createId(),
        invoiceId:   id,
        description: item.description,
        quantity:    item.quantity,
        unitPrice:   item.unitPrice,
        amount:      item.amount,
        sortOrder:   idx,
      })),
    ),
  ])

  if (!updated) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  return Response.json({ success: true, invoiceId: id, invoice: updated })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (isDemoUser(session.user)) {
    return Response.json(
      {
        error:   'DEMO_READ_ONLY',
        message: 'Demo account cannot modify invoices.',
      },
      { status: 403 },
    )
  }

  const { id }   = await params
  const body = await req.json().catch(() => null)

  // Only draft → sent happens here. Paying goes through /pay, which records
  // paidAt, and overdue is worked out from the due date.
  if (body?.status !== 'sent') {
    return Response.json(
      { error: 'INVALID_STATUS', message: 'An invoice can only be marked as sent here.' },
      { status: 400 },
    )
  }

  const [updated] = await db
    .update(invoices)
    .set({ status: 'sent', updatedAt: new Date() })
    .where(
      and(
        eq(invoices.id, id),
        eq(invoices.userId, session.user.id),
        eq(invoices.status, 'draft'),
      ),
    )
    .returning()

  if (!updated) {
    const existing = await db.query.invoices.findFirst({
      where: and(eq(invoices.id, id), eq(invoices.userId, session.user.id)),
    })
    return existing
      ? Response.json(
          { error: 'NOT_DRAFT', message: 'Only draft invoices can be marked as sent.' },
          { status: 409 },
        )
      : Response.json({ error: 'Not found' }, { status: 404 })
  }

  return Response.json({ success: true, invoice: updated })
}
