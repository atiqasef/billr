import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublicInvoiceData } from '@/lib/invoice-data'
import { displayStatus, hasPaymentDetails } from '@/lib/invoice-rules'
import { getSession } from '@/lib/session'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadButton } from '@/components/download-button'

type Props = {
  params: Promise<{ id: string }>
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', BDT: '৳',
}

const STATUS_STYLES: Record<string, string> = {
  draft:   'bg-stone-100 text-stone-600 border-stone-200',
  sent:    'bg-blue-50 text-blue-700 border-blue-200',
  paid:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  overdue: 'bg-red-50 text-red-700 border-red-200',
}

function fmt(amount: string, currency: string): string {
  const sym = CURRENCY_SYMBOLS[currency] ?? ''
  return `${sym}${parseFloat(amount).toFixed(2)}`
}

function fmtDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export default async function PublicInvoicePage({ params }: Props) {
  const { id } = await params
  const session = await getSession()
  const data = await getPublicInvoiceData(id, {
    viewerUserId: session?.user.id ?? null,
  })

  if (!data) notFound()

  const { invoice, client, user, items } = data
  const currency = invoice.currency ?? 'USD'
  const status = displayStatus(invoice.status, invoice.dueDate)
  const showPayment = status !== 'paid' && hasPaymentDetails(user)

  return (
    <div className="min-h-screen bg-stone-50">

      {/* Top bar */}
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-2xl px-4 py-4 flex items-center justify-between">
          <span className="text-sm font-medium text-stone-500 tracking-wide">
            BILLR
          </span>
          <DownloadButton invoiceId={invoice.id} invoiceNumber={invoice.invoiceNumber} />
        </div>
      </div>

      {/* Main card */}
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">

          {/* Invoice header */}
          <div className="px-8 pt-8 pb-6 border-b border-stone-100">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                  Invoice from
                </p>
                <h1 className="text-xl font-semibold text-stone-900">
                  {user.businessName || user.name}
                </h1>
                <p className="text-sm text-stone-500 mt-0.5">{user.email}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                  Invoice
                </p>
                <p className="text-2xl font-bold text-stone-900 font-mono">
                  {invoice.invoiceNumber}
                </p>
                <Badge
                  className={`mt-2 text-xs font-medium border ${STATUS_STYLES[status]}`}
                  variant="outline"
                >
                  {status.toUpperCase()}
                </Badge>
              </div>
            </div>
          </div>

          {/* Bill to + dates */}
          <div className="px-8 py-6 grid grid-cols-3 gap-4 border-b border-stone-100 bg-stone-50/50">
            <div>
              <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                Bill to
              </p>
              <p className="text-sm font-semibold text-stone-900">{client.name}</p>
              <p className="text-xs text-stone-500 mt-0.5">{client.email}</p>
            </div>
            <div>
              <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
                Issue date
              </p>
              <p className="text-sm font-semibold text-stone-900">
                {fmtDate(invoice.issueDate!)}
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
          <div className="px-8 py-6">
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
                {items.map((item) => (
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
            <div className="mt-4 border-t border-stone-100 pt-4 flex flex-col items-end gap-1.5">
              <div className="flex justify-between w-52 text-sm">
                <span className="text-stone-500">Subtotal</span>
                <span className="text-stone-800 tabular-nums">
                  {fmt(invoice.subtotal, currency)}
                </span>
              </div>

              {invoice.mushakEnabled && (
                <div className="flex justify-between w-52 text-sm">
                  <span className="text-stone-500">
                    VAT (Mushak-6.3) @ {invoice.vatRate}%
                  </span>
                  <span className="text-stone-800 tabular-nums">
                    {fmt(invoice.vatAmount ?? '0.00', currency)}
                  </span>
                </div>
              )}

              <div className="flex justify-between w-52 bg-stone-900 text-white rounded-lg px-3 py-2.5 mt-1">
                <span className="font-semibold text-sm">{status === 'paid' ? 'Total Paid' : 'Total Due'}</span>
                <span className="font-bold text-sm tabular-nums">
                  {fmt(invoice.total, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment instructions */}
          {showPayment && (
            <>
              <Separator />
              <div className="px-8 py-6">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-4">
                  How to Pay
                </p>
                <div className="space-y-3">
                  {user.payoneerEmail && (
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-stone-500 w-20 flex-shrink-0">
                        Payoneer
                      </span>
                      <span className="text-sm font-semibold text-stone-900 font-mono">
                        {user.payoneerEmail}
                      </span>
                    </div>
                  )}
                  {user.wiseHandle && (
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-stone-500 w-20 flex-shrink-0">
                        Wise
                      </span>
                      <span className="text-sm font-semibold text-stone-900 font-mono">
                        {user.wiseHandle}
                      </span>
                    </div>
                  )}
                  {user.bkashNumber && (
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-stone-500 w-20 flex-shrink-0">
                        bKash
                      </span>
                      <span className="text-sm font-semibold text-stone-900 font-mono">
                        {user.bkashNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Mushak-6.3 block */}
          {invoice.mushakEnabled && (
            <>
              <Separator />
              <div className="px-8 py-6 bg-stone-50/60">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-4">
                  Mushak-6.3 VAT Challan
                </p>
                <div className="grid grid-cols-2 gap-y-2 text-sm">
                  {[
                    ['Taxable Value',  fmt(invoice.subtotal, currency)],
                    ['VAT Rate',       `${invoice.vatRate}%`],
                    ['VAT Amount',     fmt(invoice.vatAmount ?? '0.00', currency)],
                    ['Issue Date',     fmtDate(invoice.issueDate!)],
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
              <div className="px-8 py-5">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-2">
                  Notes
                </p>
                <p className="text-sm text-stone-600 leading-relaxed">
                  {invoice.notes}
                </p>
              </div>
            </>
          )}

          {/* Footer */}
          <div className="px-8 py-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between">
            <p className="text-xs text-stone-400">
              {invoice.invoiceNumber} · {client.name}
            </p>
            <Link
              href="/"
              className="text-xs text-stone-400 hover:text-stone-600 transition-colors"
            >
              Made with Billr
            </Link>
              
          
          </div>

        </div>
      </main>
    </div>
  )
}