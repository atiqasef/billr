'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function InvoiceDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[invoice-detail]', error.message)
  }, [error])

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center space-y-4">
        <h1
          className="text-2xl text-stone-900"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Could not load invoice
        </h1>
        <p className="text-sm text-stone-500">
          Something went wrong while opening this invoice.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button
            onClick={reset}
            className="bg-stone-900 hover:bg-stone-800 text-white h-11 px-6"
          >
            Try again
          </Button>
          <Button asChild variant="outline" className="h-11 px-6 border-stone-300">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
