'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, Loader2, AlertCircle } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

type Props = { invoiceId: string; invoiceNumber: string }

export function DeleteInvoiceButton({ invoiceId, invoiceNumber }: Props) {
  const router  = useRouter()
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  async function handleDelete() {
    setLoading(true)
    setError('')
    try {
      const res  = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'DELETE',
      })
      const json = await res.json().catch(() => ({}))
      if (res.ok) {
        router.push('/dashboard')
        router.refresh()
        return
      }
      setError(
        json.message
          ?? (json.error === 'DEMO_READ_ONLY'
            ? 'Demo account cannot delete invoices.'
            : json.error === 'PAID_INVOICE'
              ? 'Paid invoices cannot be deleted.'
              : 'Failed to delete invoice.')
      )
      setLoading(false)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-500 hover:text-red-700 hover:bg-red-50
                       gap-1.5 w-full justify-start px-3"
          >
            <Trash2 className="h-4 w-4" />
            Delete invoice
          </Button>
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {invoiceNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the invoice and all its line items.
              The client will no longer be able to view the shareable link.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {loading
                ? <Loader2 className="h-4 w-4 animate-spin mr-2" />
                : <Trash2 className="h-4 w-4 mr-2" />
              }
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {error && (
        <p className="flex items-center gap-1.5 text-xs text-red-500 px-3">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}
