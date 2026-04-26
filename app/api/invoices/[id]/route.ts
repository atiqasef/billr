import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, lineItems } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'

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

  const { id } = await params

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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id }   = await params
  const body     = await req.json()
  const { status } = body

  const allowed = ['draft', 'sent', 'paid', 'overdue']
  if (!allowed.includes(status)) {
    return Response.json({ error: 'Invalid status' }, { status: 400 })
  }

  const [updated] = await db
    .update(invoices)
    .set({ status, updatedAt: new Date() })
    .where(
      and(
        eq(invoices.id, id),
        eq(invoices.userId, session.user.id)
      )
    )
    .returning()

  if (!updated) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  return Response.json({ success: true, invoice: updated })
}