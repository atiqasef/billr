import Link from 'next/link'
import { Zap } from 'lucide-react'

type Props = {
  used:  number
  plan:  string
}

export function FreeTierBar({ used, plan }: Props) {
  if (plan === 'pro') return null

  const pct     = Math.min((used / 5) * 100, 100)
  const remaining = Math.max(5 - used, 0)
  const isNearLimit = used >= 4

  return (
    <div className={`rounded-xl border px-4 py-3 flex items-center
                     justify-between gap-4
                     ${isNearLimit
                       ? 'bg-amber-50 border-amber-200'
                       : 'bg-stone-50 border-stone-200'
                     }`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-stone-600">
            Free tier — {used}/5 invoices this month
          </span>
          {isNearLimit && (
            <span className="text-xs text-amber-700 font-medium">
              {remaining === 0 ? 'Limit reached' : `${remaining} left`}
            </span>
          )}
        </div>
        <div className="h-1.5 bg-stone-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500
                        ${isNearLimit ? 'bg-amber-500' : 'bg-stone-400'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <Link
        href="/upgrade"
        className={`flex items-center gap-1.5 text-xs font-medium
                    whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors
                    ${isNearLimit
                      ? 'bg-amber-500 text-white hover:bg-amber-600'
                      : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                    }`}
      >
        <Zap className="h-3 w-3" />
        Upgrade $3/mo
      </Link>
    </div>
  )
}