import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices } from '@/lib/db/schema'
import { eq, count } from 'drizzle-orm'

export async function GET() {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await db
    .select({ count: count() })
    .from(invoices)
    .where(eq(invoices.userId, session.user.id))

  const next = (Number(result[0].count) + 1).toString().padStart(4, '0')
  return Response.json({ invoiceNumber: `INV-${next}` })
}