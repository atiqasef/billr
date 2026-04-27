'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

export function PageLoadingBar() {
  const pathname = usePathname()
  const mounted  = useRef(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    // Skip the initial render — only fire on actual navigations
    if (!mounted.current) {
      mounted.current = true
      return
    }
    setTick(t => t + 1)
  }, [pathname])

  // tick === 0 means no navigation has occurred yet
  if (tick === 0) return null

  // key={tick} remounts the div on every navigation, restarting the CSS animation
  return <div key={tick} className="page-loading-bar" />
}
