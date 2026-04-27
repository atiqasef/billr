'use client'

import { useState } from 'react'
import { Loader2, Send, X, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

type Props = {
  invoiceId:     string
  clientEmail:   string
  clientName:    string
  invoiceNumber: string
  onSent:        () => void
  onClose:       () => void
}

export function SendEmailPanel({
  invoiceId, clientEmail, clientName,
  invoiceNumber, onSent, onClose,
}: Props) {
  const [message,  setMessage]  = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [sent,     setSent]     = useState(false)

  async function handleSend() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/send`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ message }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Email failed — try again.')
        return
      }
      setSent(true)
      setTimeout(() => {
        onSent()   // triggers page refresh in parent
      }, 1800)
    } catch {
      setError('Network error — check your connection.')
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50
                      p-4 flex items-center gap-3 animate-in fade-in
                      duration-300">
        <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-emerald-800">
            Invoice sent to {clientName}
          </p>
          <p className="text-xs text-emerald-600 mt-0.5">{clientEmail}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4
                    space-y-3 animate-in slide-in-from-top-2 duration-200">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-stone-900">
            Send {invoiceNumber}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">
            To: {clientName} · {clientEmail}
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-stone-400 hover:text-stone-700 transition-colors active:scale-95 duration-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Optional message */}
      <Textarea
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Add a personal note (optional)..."
        className="bg-white border-stone-200 text-sm placeholder:text-stone-400
                   min-h-[72px] resize-none"
        maxLength={300}
      />

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      <Button
        onClick={handleSend}
        disabled={loading}
        className="w-full bg-stone-900 hover:bg-stone-800 text-white
                   h-10 gap-2 font-medium"
      >
        {loading
          ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending...</>
          : <><Send className="h-4 w-4" /> Send Invoice</>
        }
      </Button>

    </div>
  )
}