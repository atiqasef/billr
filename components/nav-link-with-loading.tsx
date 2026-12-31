'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  href:          string
  className?:    string
  style?:        React.CSSProperties
  spinnerSize?:  string
  children:      React.ReactNode
  'aria-label'?: string
}

export function NavLinkWithLoading({
  href,
  className,
  style,
  spinnerSize = 'h-4 w-4',
  children,
  'aria-label': ariaLabel,
}: Props) {
  const router  = useRouter()
  const [loading, setLoading] = useState(false)

  function handleClick() {
    if (loading) return
    setLoading(true)
    router.push(href)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-label={ariaLabel}
      className={cn('relative', className)}
      style={style}
    >
      {/* Keep children in DOM to prevent layout shift; just hide them */}
      <span
        className={cn(
          'inline-flex items-center justify-center gap-1.5',
          loading && 'invisible',
        )}
      >
        {children}
      </span>
      {loading && (
        <Loader2
          className={cn(spinnerSize, 'animate-spin absolute inset-0 m-auto')}
        />
      )}
    </button>
  )
}
