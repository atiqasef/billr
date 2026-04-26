'use client'

import { useState } from 'react'
import { Loader2, CheckCircle2, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

type Props = {
  invoiceId:     string
  clientName:    string
  total:         string
  currency:      string
  onPaid:        () => void
}

const SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', BDT: '৳',
}

export function MarkPaidButton({
  invoiceId, clientName, total, currency, onPaid,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const sym = SYMBOLS[currency] ?? '$'

  async function handleMarkPaid() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/pay`, {
        method: 'POST',
      })
      if (!res.ok) {
        const json = await res.json()
        setError(json.error ?? 'Something went wrong.')
        return
      }
      onPaid()
    } catch {
      setError('Network error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700
                       text-white h-11 gap-2 font-medium"
          >
            {loading
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Updating...</>
              : <><DollarSign className="h-4 w-4" /> Mark as Paid</>
            }
          </Button>
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm payment received</AlertDialogTitle>
            <AlertDialogDescription>
              Mark this invoice as paid? A payment confirmation email
              will be sent to{' '}
              <span className="font-semibold text-stone-900">
                {clientName}
              </span>{' '}
              for{' '}
              <span className="font-semibold text-stone-900">
                {sym}{parseFloat(total).toFixed(2)}
              </span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkPaid}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Yes, mark paid
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {error && (
        <p className="text-xs text-red-500 text-center">{error}</p>
      )}
    </div>
  )
}