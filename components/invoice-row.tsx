'use client'

import Link from 'next/link'
import { StatusBadge } from './status-badge'
import { CURRENCY_SYMBOLS } from '@/lib/types/invoice'
import type { InvoiceWithClient } from '@/lib/dashboard-data'

function fmtDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function InvoiceRow({ invoice }: { invoice: InvoiceWithClient }) {
  const sym = CURRENCY_SYMBOLS[invoice.currency] ?? '$'
  const isOverdue = invoice.status === 'overdue'

  return (
    <Link
      href={`/invoice/${invoice.id}`}
      className="group flex items-center gap-4 px-4 py-3.5
                 hover:bg-stone-50 transition-colors rounded-xl
                 border border-transparent hover:border-stone-200
                 -mx-1 px-1 active:scale-95 duration-100"
    >
      {/* Invoice number + client */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-semibold text-stone-900
                           font-mono tracking-tight">
            {invoice.invoiceNumber}
          </span>
          {/* Mobile-only status badge */}
          <span className="sm:hidden">
            <StatusBadge status={invoice.status} />
          </span>
        </div>
        <p className="text-sm text-stone-500 truncate">
          {invoice.client.name}
        </p>
      </div>

      {/* Due date — hidden on mobile */}
      <div className="hidden sm:block w-28 text-right">
        <p className={`text-sm tabular-nums
                       ${isOverdue ? 'text-red-600 font-medium' : 'text-stone-500'}`}>
          {fmtDate(invoice.dueDate)}
        </p>
        {isOverdue && (
          <p className="text-xs text-red-400">Overdue</p>
        )}
      </div>

      {/* Status — hidden on mobile */}
      <div className="hidden sm:flex w-24 justify-end">
        <StatusBadge status={invoice.status} />
      </div>

      {/* Amount */}
      <div className="w-24 text-right flex-shrink-0">
        <p className="text-sm font-semibold text-stone-900 tabular-nums">
          {sym}{parseFloat(invoice.total).toFixed(2)}
        </p>
        <p className="text-xs text-stone-400">{invoice.currency}</p>
      </div>

      {/* Arrow — visible on hover */}
      <div className="w-4 flex-shrink-0 text-stone-300
                      group-hover:text-stone-500 transition-colors">
        <svg width="8" height="12" viewBox="0 0 8 12" fill="none">
          <path d="M1 1l6 5-6 5" stroke="currentColor"
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </Link>
  )
}