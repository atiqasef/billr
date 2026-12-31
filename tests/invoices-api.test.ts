import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { eq } from 'drizzle-orm'
import { clients, invoices, lineItems, users } from '@/lib/db/schema'

const DAY = 86_400_000
const ME = { id: 'u1', email: 'me@example.com', name: 'Me' }
const DEMO = { id: 'user_demo_001', email: 'demo@billr.app', name: 'Demo' }

const mocks = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; name: string },
  send: vi.fn(),
  after: [] as Promise<unknown>[],
}))

vi.mock('@/lib/db', async () => (await import('./test-db')).createTestDb())
vi.mock('@/lib/session', () => ({
  getSession: async () => (mocks.user ? { user: mocks.user } : null),
}))
vi.mock('@/lib/email/resend', () => ({
  resend: { emails: { send: mocks.send } },
  FROM_EMAIL: 'test@example.com',
  isResendConfigured: () => true,
  mapResendSendError: () => 'failed',
}))
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<unknown>) => { mocks.after.push(task()) },
}))

const { db } = await import('@/lib/db')
const { POST: create } = await import('@/app/api/invoices/route')
const { DELETE: remove, PATCH: patch, PUT: update } = await import('@/app/api/invoices/[id]/route')
const { POST: pay } = await import('@/app/api/invoices/[id]/pay/route')
const { POST: send } = await import('@/app/api/invoices/[id]/send/route')
const { refreshDemoDataIfStale } = await import('@/lib/demo-data')

const iso = (days: number) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10)

function form(overrides = {}) {
  return {
    clientName: 'Client', clientEmail: 'client@example.com', currency: 'USD',
    issueDate: iso(0), dueDate: iso(14), mushakEnabled: true, vatRate: '15.00',
    lineItems: [
      { id: 'a', description: 'Design', quantity: '2', unitPrice: '50', amount: '999999' },
      { id: 'b', description: 'Build', quantity: '1', unitPrice: '100', amount: '0' },
    ],
    ...overrides,
  }
}

const request = (body?: unknown) =>
  new NextRequest('http://localhost/api', {
    method: 'POST', body: body === undefined ? undefined : JSON.stringify(body),
  })
const params = (id: string) => ({ params: Promise.resolve({ id }) })
const find = (id: string) => db.query.invoices.findFirst({ where: eq(invoices.id, id) })

async function createInvoice(overrides = {}) {
  const res = await create(request(form(overrides)))
  expect(res.status).toBe(200)
  return res.json() as Promise<{ invoiceId: string; invoiceNumber: string }>
}

beforeAll(async () => {
  await db.insert(users).values([
    { ...ME, plan: 'pro' },
    { ...DEMO, plan: 'free' },
    { id: 'u2', email: 'other@example.com', name: 'Other', plan: 'free' },
  ])
}, 30_000)

beforeEach(async () => {
  await db.delete(invoices)
  await db.delete(clients)
  mocks.user = ME
  mocks.after = []
  mocks.send.mockReset().mockResolvedValue({ error: null })
})

describe('creating', () => {
  it('works out amounts on the server and saves every line', async () => {
    const { invoiceId, invoiceNumber } = await createInvoice()
    const invoice = await find(invoiceId)
    const items = await db.select().from(lineItems).where(eq(lineItems.invoiceId, invoiceId))

    expect(invoiceNumber).toBe('INV-0001')
    expect(invoice).toMatchObject({
      subtotal: '200.00', vatAmount: '30.00', total: '230.00', status: 'draft',
    })
    expect(items.map(i => i.amount).sort()).toEqual(['100.00', '100.00'])
  })

  it('does not reuse a number after an invoice is deleted', async () => {
    const first = await createInvoice()
    await createInvoice()
    expect((await remove(request(), params(first.invoiceId))).status).toBe(200)
    expect((await createInvoice()).invoiceNumber).toBe('INV-0003')
  })

  it('ignores other number formats and goes past 9999', async () => {
    const { invoiceId } = await createInvoice()
    await db.update(invoices).set({ invoiceNumber: 'INV-2026-003' }).where(eq(invoices.id, invoiceId))
    const next = await createInvoice()
    expect(next.invoiceNumber).toBe('INV-0001')

    await db.update(invoices).set({ invoiceNumber: 'INV-9999' }).where(eq(invoices.id, next.invoiceId))
    expect((await createInvoice()).invoiceNumber).toBe('INV-10000')
  })

  it('stops the free plan at five and leaves no stray line items', async () => {
    mocks.user = { id: 'u2', email: 'other@example.com', name: 'Other' }
    for (let i = 0; i < 5; i++) await createInvoice()
    const res = await create(request(form()))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ error: 'FREE_TIER_LIMIT', used: 5 })
    expect(await db.select().from(lineItems)).toHaveLength(10)
  })
})

describe('editing', () => {
  it('replaces the lines and puts an overdue invoice back on time', async () => {
    const { invoiceId } = await createInvoice()
    await db.update(invoices).set({ status: 'overdue' }).where(eq(invoices.id, invoiceId))
    const res = await update(
      request(form({ lineItems: [{ id: 'c', description: 'New', quantity: '1', unitPrice: '10', amount: '' }] })),
      params(invoiceId),
    )
    expect(res.status).toBe(200)
    expect(await find(invoiceId)).toMatchObject({ status: 'sent', subtotal: '10.00', total: '11.50' })
    expect(await db.select().from(lineItems)).toHaveLength(1)
  })
})

describe('status changes', () => {
  it('marks a draft as sent, once', async () => {
    const { invoiceId } = await createInvoice()
    expect((await patch(request({ status: 'sent' }), params(invoiceId))).status).toBe(200)
    expect((await patch(request({ status: 'sent' }), params(invoiceId))).status).toBe(409)
  })

  it('cannot set paid without going through /pay', async () => {
    const { invoiceId } = await createInvoice()
    expect((await patch(request({ status: 'paid' }), params(invoiceId))).status).toBe(400)
    expect((await find(invoiceId))?.status).toBe('draft')
  })

  it('pays once: one paidAt, one email', async () => {
    const { invoiceId } = await createInvoice()
    expect((await pay(request(), params(invoiceId))).status).toBe(200)
    const paidAt = (await find(invoiceId))?.paidAt
    expect((await pay(request(), params(invoiceId))).status).toBe(200)
    await Promise.all(mocks.after)

    expect((await find(invoiceId))?.paidAt).toEqual(paidAt)
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })

  it('will not send a paid invoice or touch someone else\'s', async () => {
    const { invoiceId } = await createInvoice()
    await db.update(invoices).set({ status: 'paid' }).where(eq(invoices.id, invoiceId))
    expect((await send(request({}), params(invoiceId))).status).toBe(409)
    expect((await find(invoiceId))?.status).toBe('paid')

    mocks.user = { id: 'u2', email: 'other@example.com', name: 'Other' }
    expect((await pay(request(), params(invoiceId))).status).toBe(404)
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('sends drafts and keeps overdue ones overdue', async () => {
    const { invoiceId } = await createInvoice()
    await send(request({}), params(invoiceId))
    expect((await find(invoiceId))?.status).toBe('sent')

    await db.update(invoices).set({ status: 'overdue' }).where(eq(invoices.id, invoiceId))
    await send(request({}), params(invoiceId))
    expect((await find(invoiceId))?.status).toBe('overdue')
  })
})

describe('demo account', () => {
  it('cannot write anything or send email', async () => {
    mocks.user = DEMO
    await refreshDemoDataIfStale(DEMO.id)
    const before = await db.select().from(invoices)
    const id = 'inv_demo_005'

    const responses = [
      await create(request(form())),
      await update(request(form()), params(id)),
      await patch(request({ status: 'sent' }), params(id)),
      await pay(request(), params(id)),
      await send(request({}), params(id)),
      await remove(request(), params(id)),
    ]
    expect(responses.map(r => r.status)).toEqual([403, 403, 403, 403, 403, 403])
    for (const res of responses) expect((await res.json()).message).toMatch(/demo/i)
    expect(await db.select().from(invoices)).toEqual(before)
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('refreshes only its own records, and only when they are old', async () => {
    const mine = await createInvoice()
    await refreshDemoDataIfStale(DEMO.id)
    await db.update(invoices).set({ notes: 'kept' }).where(eq(invoices.id, 'inv_demo_001'))

    await refreshDemoDataIfStale(DEMO.id)
    expect((await find('inv_demo_001'))?.notes).toBe('kept')

    await refreshDemoDataIfStale(DEMO.id, new Date(Date.now() + 40 * DAY))
    expect((await find('inv_demo_001'))?.notes).not.toBe('kept')
    expect(await find(mine.invoiceId)).toBeDefined()
    expect(await db.select().from(invoices)).toHaveLength(9)
  })
})
