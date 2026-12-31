import { describe, expect, it, vi } from 'vitest'
import { calcLineAmount, calcSubtotal, calcTotal, calcVat } from '@/lib/invoice-calc'
import { displayStatus, hasPaymentDetails, isPastDue, isUnpaid } from '@/lib/invoice-rules'
import { mockParseInvoice } from '@/lib/ai/parse-invoice'
import { buildDemoData } from '@/lib/demo-data'

vi.mock('@/lib/db', () => ({ db: {} }))

describe('money', () => {
  it('adds lines and VAT', () => {
    const subtotal = calcSubtotal([
      { amount: calcLineAmount('3', '19.99') },
      { amount: calcLineAmount('1.5', '40') },
    ])
    expect(subtotal).toBe('119.97')
    expect(calcVat(subtotal, '15.00')).toBe('18.00')
    expect(calcTotal(subtotal, '18.00')).toBe('137.97')
  })
})

describe('due dates', () => {
  const due = '2026-05-12T00:00:00.000Z'

  it.each([
    ['the day before', '2026-05-11T23:59:59Z', false],
    ['the start of the due date', '2026-05-12T00:00:01Z', false],
    ['the end of the due date', '2026-05-12T23:59:59Z', false],
    ['the day after', '2026-05-13T00:00:00Z', true],
  ])('%s', (_label, now, expected) => {
    expect(isPastDue(due, new Date(now))).toBe(expected)
  })

  it('only sent invoices turn overdue', () => {
    const later = new Date('2026-06-01')
    expect(displayStatus('sent', due, later)).toBe('overdue')
    expect(displayStatus('draft', due, later)).toBe('draft')
    expect(displayStatus('paid', due, later)).toBe('paid')
  })
})

it('counts sent and overdue as unpaid', () => {
  expect(['draft', 'sent', 'paid', 'overdue'].filter(isUnpaid)).toEqual(['sent', 'overdue'])
})

it('needs at least one payment method to show How to Pay', () => {
  const none = { payoneerEmail: null, wiseHandle: '', bkashNumber: null }
  expect(hasPaymentDetails(none)).toBe(false)
  expect(hasPaymentDetails({ ...none, bkashNumber: '017' })).toBe(true)
})

describe('demo data', () => {
  const now = new Date('2027-01-01T03:00:00Z')
  const data = buildDemoData('demo', now)

  it('has totals that match its line items', () => {
    for (const inv of data.invoices) {
      const items = data.lineItems.filter(item => item.invoiceId === inv.id)
      const subtotal = calcSubtotal(items)
      expect(inv.subtotal).toBe(subtotal)
      expect(inv.total).toBe(calcTotal(subtotal, calcVat(subtotal, inv.vatRate!)))
    }
  })

  it('stays under the free-plan limit and keeps its order', () => {
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
    const created = data.invoices.map(inv => inv.createdAt!.getTime())
    expect(created.filter(t => t >= first.getTime()).length).toBeLessThan(5)
    expect(created).toEqual([...created].sort((a, b) => a - b))
  })

  it('has statuses that match its dates, even on the first of the month', () => {
    for (const inv of data.invoices) {
      expect(isPastDue(inv.dueDate as Date, now) && inv.status === 'sent').toBe(false)
      expect(Boolean(inv.paidAt)).toBe(inv.status === 'paid')
    }
    expect(data.invoices.some(inv => inv.paidAt?.getTime() === now.getTime())).toBe(true)
  })
})

describe('text fill', () => {
  it('reads the examples shown in the app', () => {
    expect(mockParseInvoice('Invoice Karim $850 for logo design, due in 14 days')).toMatchObject({
      clientName: 'Karim', clientEmail: null, currency: 'USD', dueInDays: 14,
      lineItems: [{ description: 'Logo design', unitPrice: '850.00' }],
    })
    expect(mockParseInvoice('Bill Sarah £200 for copywriting, add VAT')).toMatchObject({
      clientName: 'Sarah', currency: 'GBP', mushakEnabled: true,
      lineItems: [{ description: 'Copywriting' }],
    })
  })

  it('leaves the client blank instead of guessing', () => {
    expect(mockParseInvoice('charge $90 for hosting').clientName).toBeNull()
  })
})
