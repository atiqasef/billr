import Link from 'next/link'
import { ArrowRight, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function UpgradeWall({ used = 5 }: { used?: number }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]
                    text-center px-6">
      <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200
                      flex items-center justify-center mb-5">
        <Zap className="h-6 w-6 text-amber-500" />
      </div>

      <h2 className="text-2xl font-semibold text-stone-900 mb-2"
          style={{ fontFamily: 'var(--font-display)' }}>
        Free tier limit reached
      </h2>

      <p className="text-stone-500 text-sm max-w-sm mb-1">
        You&apos;ve created {used} invoices this month — the free tier limit.
      </p>
      <p className="text-stone-400 text-sm max-w-sm mb-8">
        Upgrade to Pro for unlimited invoices at{' '}
        <span className="font-semibold text-stone-700">$3/month</span>.
      </p>

      <Button
        asChild
        className="bg-stone-900 hover:bg-stone-800 text-white
                   gap-2 px-6 h-11"
      >
        <Link href="/upgrade">
          Upgrade to Pro
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>

      <Link
        href="/dashboard"
        className="mt-4 text-sm text-stone-400 hover:text-stone-600
                   transition-colors underline underline-offset-2
                   active:scale-95 duration-100"
      >
        Back to dashboard
      </Link>
    </div>
  )
}