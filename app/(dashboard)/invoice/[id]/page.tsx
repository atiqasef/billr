import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { invoices, clients, lineItems } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { displayStatus } from '@/lib/invoice-rules'
import { StatusBadge } from '@/components/status-badge'
import { InvoiceActions } from '@/components/invoice-actions'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft } from 'lucide-react'

type Props = {
  params: Promise<{ id: string }>
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', BDT: '৳',
}

function fmt(amount: string | null, currency: string): string {
  const sym = CURRENCY_SYMBOLS[currency] ?? ''
  return `${sym}${parseFloat(amount ?? '0').toFixed(2)}`
}

function fmtDate(date: Date | string | null): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

const displayFont = { fontFamily: 'var(--font-display)' }

export default async function InvoiceDetailPage({ params }: Props) {
  const session = await getSession()
  if (!session) notFound()

  const { id } = await params

  const invoice = await db.query.invoices.findFirst({
    where: and(
      eq(invoices.id, id),
      eq(invoices.userId, session.user.id)
    ),
  })

  if (!invoice) notFound()

  const [client, items] = await Promise.all([
    db.query.clients.findFirst({ where: eq(clients.id, invoice.clientId) }),
    db.query.lineItems.findMany({
      where:   eq(lineItems.invoiceId, id),
      orderBy: (li, { asc }) => [asc(li.sortOrder)],
    }),
  ])

  if (!client) notFound()
  const currency   = invoice.currency ?? 'USD'
  const status     = displayStatus(invoice.status, invoice.dueDate)

  return (
    <div className="min-h-screen bg-stone-50">

      {/* Top bar */}
      <div className="sticky top-0 z-10 border-b border-stone-200
                      bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-2xl px-4 py-3.5 flex items-center
                        justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-stone-400 hover:text-stone-700 transition-colors active:scale-95 duration-100"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className="text-sm font-medium text-stone-700 font-mono">
              {invoice.invoiceNumber}
            </span>
          </div>
          <StatusBadge status={status} />
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4 py-8 space-y-4">

        {/* Invoice card */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">

          {/* Client + total */}
          <div className="px-6 pt-6 pb-5 border-b border-stone-100">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                  Bill to
                </p>
                <p className="text-xl font-semibold text-stone-900">{client.name}</p>
                <p className="text-sm text-stone-500 mt-0.5">{client.email}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-2xl font-bold text-stone-900 tabular-nums"
                   style={displayFont}>
                  {fmt(invoice.total, currency)}
                </p>
                <p className="text-xs text-stone-400 mt-0.5">{currency}</p>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="px-6 py-4 grid grid-cols-3 gap-4 bg-stone-50/50
                          border-b border-stone-100">
            <div>
              <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                Invoice #
              </p>
              <p className="text-sm font-semibold text-stone-900 font-mono">
                {invoice.invoiceNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                Issue date
              </p>
              <p className="text-sm font-semibold text-stone-900">
                {fmtDate(invoice.issueDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                Due date
              </p>
              <p className={`text-sm font-semibold ${
                status === 'overdue' ? 'text-red-600' : 'text-stone-900'
              }`}>
                {fmtDate(invoice.dueDate)}
              </p>
            </div>
          </div>

          {/* Line items */}
          <div className="px-6 py-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-stone-400 uppercase tracking-widest">
                  <th className="text-left pb-3 font-medium">Description</th>
                  <th className="text-center pb-3 font-medium w-16">Qty</th>
                  <th className="text-right pb-3 font-medium w-24">Rate</th>
                  <th className="text-right pb-3 font-medium w-28">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map(item => (
                  <tr key={item.id}>
                    <td className="py-3 text-stone-800">{item.description}</td>
                    <td className="py-3 text-center text-stone-600 tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="py-3 text-right text-stone-600 tabular-nums">
                      {fmt(item.unitPrice, currency)}
                    </td>
                    <td className="py-3 text-right font-medium text-stone-900 tabular-nums">
                      {fmt(item.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="mt-4 border-t border-stone-100 pt-4 flex flex-col
                            items-end gap-1.5">
              <div className="flex justify-between w-52 text-sm">
                <span className="text-stone-500">Subtotal</span>
                <span className="text-stone-800 tabular-nums">
                  {fmt(invoice.subtotal, currency)}
                </span>
              </div>
              {invoice.mushakEnabled && (
                <div className="flex justify-between w-52 text-sm">
                  <span className="text-stone-500">VAT @ {invoice.vatRate}%</span>
                  <span className="text-stone-800 tabular-nums">
                    {fmt(invoice.vatAmount ?? '0.00', currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between w-52 bg-stone-900 text-white
                              rounded-lg px-3 py-2.5 mt-1">
                <span className="font-semibold text-sm">{status === 'paid' ? 'Total Paid' : 'Total Due'}</span>
                <span className="font-bold text-sm tabular-nums">
                  {fmt(invoice.total, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Mushak-6.3 challan */}
          {invoice.mushakEnabled && (
            <>
              <Separator />
              <div className="px-6 py-5 bg-stone-50/60">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-4">
                  Mushak-6.3 VAT Challan
                </p>
                <div className="grid grid-cols-2 gap-y-2 text-sm">
                  {[
                    ['Taxable Value', fmt(invoice.subtotal, currency)],
                    ['VAT Rate',      `${invoice.vatRate}%`],
                    ['VAT Amount',    fmt(invoice.vatAmount ?? '0.00', currency)],
                    ['Issue Date',    fmtDate(invoice.issueDate)],
                  ].map(([label, value]) => (
                    <div key={label} className="contents">
                      <span className="text-stone-500">{label}</span>
                      <span className="font-medium text-stone-900 tabular-nums">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Notes */}
          {invoice.notes && (
            <>
              <Separator />
              <div className="px-6 py-5">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-2">
                  Notes
                </p>
                <p className="text-sm text-stone-600 leading-relaxed">
                  {invoice.notes}
                </p>
              </div>
            </>
          )}

        </div>

        {/* Action buttons */}
        <InvoiceActions
          invoiceId={id}
          invoiceNumber={invoice.invoiceNumber}
          status={status}
        />

      </main>
    </div>
  )
}
