'use client'

import { useState } from 'react'
import { Link2, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = { invoiceId: string }

export function CopyLinkButton({ invoiceId }: Props) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const url = `${window.location.origin}/invoice/${invoiceId}/view`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button
      onClick={handleCopy}
      variant="outline"
      className={`w-full h-10 gap-2 transition-all duration-200
                  ${copied
                    ? 'border-emerald-300 text-emerald-700 bg-emerald-50'
                    : 'border-stone-200 text-stone-700'
                  }`}
    >
      {copied
        ? <><Check className="h-4 w-4" /> Link copied!</>
        : <><Link2 className="h-4 w-4" /> Copy shareable link</>
      }
    </Button>
  )
}