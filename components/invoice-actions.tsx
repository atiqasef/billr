'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DownloadButton } from '@/components/download-button'
import { DeleteInvoiceButton } from '@/components/delete-invoice-button'
import {
  Send, CheckCircle, Link2, Loader2, Check, AlertCircle, Pencil,
} from 'lucide-react'

type Props = {
  invoiceId:     string
  invoiceNumber: string
  status:        string
}

export function InvoiceActions({ invoiceId, invoiceNumber, status }: Props) {
  const router = useRouter()
  const [sending,   setSending]   = useState(false)
  const [paying,    setPaying]    = useState(false)
  const [copied,    setCopied]    = useState(false)
  const [sendError, setSendError] = useState('')
  const [payError,  setPayError]  = useState('')

  async function handleSend() {
    setSending(true)
    setSendError('')
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/send`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ message: '' }),
      })
      if (!res.ok) {
        const json = await res.json()
        setSendError(json.error ?? 'Failed to send email.')
        return
      }
      router.refresh()
    } catch {
      setSendError('Network error. Please try again.')
    } finally {
      setSending(false)
    }
  }

  async function handleMarkPaid() {
    setPaying(true)
    setPayError('')
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/pay`, { method: 'POST' })
      if (!res.ok) {
        const json = await res.json()
        setPayError(json.error ?? 'Failed to mark as paid.')
        return
      }
      router.refresh()
    } catch {
      setPayError('Network error. Please try again.')
    } finally {
      setPaying(false)
    }
  }

  async function handleCopyLink() {
    const url = `${window.location.origin}/invoice/${invoiceId}/view`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const isPaid = status === 'paid'
  const canEdit = status === 'draft' || status === 'sent' || status === 'overdue'

  return (
    <div className="bg-white rounded-2xl border border-stone-200 px-6 py-5 space-y-4">
      <p className="text-xs font-medium text-stone-400 uppercase tracking-widest">
        Actions
      </p>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={handleSend}
          disabled={sending || isPaid}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          {sending
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <Send className="h-3.5 w-3.5" />}
          {sending ? 'Sending…' : 'Send Email'}
        </Button>

        {!isPaid && (
          <Button
            onClick={handleMarkPaid}
            disabled={paying}
            size="sm"
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {paying
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <CheckCircle className="h-3.5 w-3.5" />}
            {paying ? 'Updating…' : 'Mark as Paid'}
          </Button>
        )}

        {canEdit && (
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link href={`/invoice/new?edit=${invoiceId}`}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Link>
          </Button>
        )}

        <Button
          onClick={handleCopyLink}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          {copied
            ? <Check className="h-3.5 w-3.5 text-emerald-600" />
            : <Link2 className="h-3.5 w-3.5" />}
          {copied ? 'Copied!' : 'Copy Link'}
        </Button>

        <DownloadButton invoiceId={invoiceId} invoiceNumber={invoiceNumber} />
      </div>

      {!isPaid && (
        <div className="pt-2 border-t border-stone-100">
          <DeleteInvoiceButton
            invoiceId={invoiceId}
            invoiceNumber={invoiceNumber}
          />
        </div>
      )}

      {(sendError || payError) && (
        <p className="flex items-center gap-1.5 text-xs text-red-500">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          {sendError || payError}
        </p>
      )}
    </div>
  )
}
