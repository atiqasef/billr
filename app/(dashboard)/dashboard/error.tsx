'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[dashboard]', error.message)
  }, [error])

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center space-y-4">
        <h1
          className="text-2xl text-stone-900"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Something went wrong
        </h1>
        <p className="text-sm text-stone-500">
          The dashboard could not be loaded. You can try again.
        </p>
        <Button
          onClick={reset}
          className="bg-stone-900 hover:bg-stone-800 text-white h-11 px-6"
        >
          Try again
        </Button>
      </div>
    </div>
  )
}
