'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SendEmailPanel } from './send-email-panel'
import { MarkPaidButton } from './mark-paid-button'
import { DeleteInvoiceButton } from './delete-invoice-button'
import { CopyLinkButton } from './copy-link-button'
import { DownloadButton } from './download-button'
import { StatusBadge } from './status-badge'
import { Button } from '@/components/ui/button'
import { Mail, ExternalLink, Pencil } from 'lucide-react'
import Link from 'next/link'
import { NavLinkWithLoading } from '@/components/nav-link-with-loading'

type Props = {
  invoiceId:     string
  invoiceNumber: string
  clientName:    string
  clientEmail:   string
  total:         string
  currency:      string
  status:        string
  publicUrl:     string
  canSend:       boolean
  canMarkPaid:   boolean
}

export function DetailActions({
  invoiceId, invoiceNumber, clientName, clientEmail,
  total, currency, status, publicUrl,
  canSend, canMarkPaid,
}: Props) {
  const router        = useRouter()
  const [sendOpen, setSendOpen] = useState(false)

  function handleRefresh() {
    setSendOpen(false)
    router.refresh()
  }

  return (
    <div className="space-y-3 lg:sticky lg:top-20">

      {/* Status card */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4">
        <p className="text-xs text-stone-400 uppercase tracking-widest mb-2">
          Status
        </p>
        <div className="flex items-center justify-between">
          <StatusBadge status={status} />
          {status === 'paid' && (
            <span className="text-xs text-emerald-600 font-medium">
              ✓ Confirmed
            </span>
          )}
        </div>
      </div>

      {/* Primary actions */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4
                      space-y-2.5">
        <p className="text-xs text-stone-400 uppercase tracking-widest mb-3">
          Actions
        </p>

        {/* Send email */}
        {canSend && !sendOpen && (
          <Button
            onClick={() => setSendOpen(true)}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white
                       h-11 gap-2 font-medium"
          >
            <Mail className="h-4 w-4" />
            Send via Email
          </Button>
        )}

        {/* Send panel — inline */}
        {sendOpen && (
          <SendEmailPanel
            invoiceId={invoiceId}
            clientEmail={clientEmail}
            clientName={clientName}
            invoiceNumber={invoiceNumber}
            onSent={handleRefresh}
            onClose={() => setSendOpen(false)}
          />
        )}

        {/* Already sent — resend option */}
        {canSend && !sendOpen && status === 'sent' && (
          <button
            onClick={() => setSendOpen(true)}
            className="w-full text-xs text-stone-400 hover:text-stone-600
                       transition-colors text-center py-0.5
                       active:scale-95 duration-100"
          >
            Resend email
          </button>
        )}

        {/* Mark as paid */}
        {canMarkPaid && (
          <MarkPaidButton
            invoiceId={invoiceId}
            clientName={clientName}
            total={total}
            currency={currency}
            onPaid={handleRefresh}
          />
        )}

        {/* Paid confirmation */}
        {!canMarkPaid && (
          <div className="w-full h-11 rounded-lg bg-emerald-50 border
                          border-emerald-200 flex items-center justify-center
                          gap-2 text-sm font-medium text-emerald-700">
            ✓ Payment received
          </div>
        )}

        <div className="pt-1 border-t border-stone-100 space-y-2">
          <CopyLinkButton invoiceId={invoiceId} />
          <DownloadButton
            invoiceId={invoiceId}
            invoiceNumber={invoiceNumber}
          />
        </div>
      </div>

      {/* Secondary actions */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4
                      space-y-1">
        <Link
          href={publicUrl}
          target="_blank"
          className="flex items-center gap-2 text-sm text-stone-600
                     hover:text-stone-900 px-3 py-2 rounded-lg
                     hover:bg-stone-50 transition-colors w-full
                     active:scale-95 duration-100"
        >
          <ExternalLink className="h-4 w-4 text-stone-400" />
          Preview client view
        </Link>

        <NavLinkWithLoading
          href={`/invoice/new?edit=${invoiceId}`}
          className="flex items-center gap-2 text-sm text-stone-600
                     hover:text-stone-900 px-3 py-2 rounded-lg
                     hover:bg-stone-50 transition-colors w-full
                     active:scale-95 duration-100"
          spinnerSize="h-4 w-4"
        >
          <Pencil className="h-4 w-4 text-stone-400" />
          Edit invoice
        </NavLinkWithLoading>

        <DeleteInvoiceButton
          invoiceId={invoiceId}
          invoiceNumber={invoiceNumber}
        />
      </div>

    </div>
  )
}