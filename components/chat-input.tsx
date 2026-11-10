'use client'

import { useState } from 'react'
import { Loader2, Sparkles, ArrowRight } from 'lucide-react'
import type { ParsedInvoice } from '@/lib/ai/parse-invoice'

const EXAMPLES = [
  'Invoice Karim $850 for logo design, due in 14 days',
  'Bill Sarah £200 for copywriting, add VAT',
  'Invoice John $500 for web development, due in 30 days',
]

type Props = {
  onParsed: (data: ParsedInvoice) => void
  onError:  (msg: string) => void
}

export function ChatInput({ onParsed, onError }: Props) {
  const [prompt,  setPrompt]  = useState('')
  const [loading, setLoading] = useState(false)

  async function handleGenerate() {
    if (!prompt.trim() || loading) return
    setLoading(true)
    try {
      const res = await fetch('/api/ai/parse-invoice', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ prompt }),
      })
      const json = await res.json()
      if (!res.ok) {
        onError(json.message ?? json.error ?? 'Something went wrong.')
        return
      }
      onParsed(json.data)
      setPrompt('')
    } catch {
      onError('Network error — check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">

      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-stone-900 flex items-center
                        justify-center flex-shrink-0">
          <Sparkles className="h-3.5 w-3.5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-stone-900">
              Describe your invoice
            </p>
            <span className="inline-flex items-center rounded border border-stone-300
                             bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium
                             uppercase tracking-wide text-stone-600">
              Demo
            </span>
          </div>
          <p className="text-xs text-stone-400">
            Rule-based demo parser fills the form from simple text patterns. Not a live AI model.
          </p>
        </div>
      </div>

      <p className="text-xs text-stone-500">
        Example it understands: Invoice John $500 for web design, due in 14 days
      </p>

      {/* Input */}
      <div className="relative">
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder='e.g. "Invoice John $500 for web design, due in 14 days"'
          rows={3}
          className="w-full resize-none rounded-xl border border-stone-200
                     bg-stone-50 px-4 py-3 pr-12 text-sm text-stone-900
                     placeholder:text-stone-400 focus:outline-none
                     focus:ring-2 focus:ring-stone-900 focus:border-transparent
                     transition-all"
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              handleGenerate()
            }
          }}
        />
        {/* Send button inside textarea */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!prompt.trim() || loading}
          aria-label="Fill form from description"
          className="absolute bottom-3 right-3 w-8 h-8 rounded-lg
                     bg-stone-900 hover:bg-stone-700 disabled:bg-stone-200
                     flex items-center justify-center transition-all
                     active:scale-95 duration-100
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-stone-900 focus-visible:ring-offset-2"
        >
          {loading
            ? <Loader2 className="h-3.5 w-3.5 text-white animate-spin" />
            : <ArrowRight className="h-3.5 w-3.5 text-white
                                     disabled:text-stone-400" />
          }
        </button>
      </div>

      {/* Example chips */}
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map(ex => (
          <button
            key={ex}
            onClick={() => setPrompt(ex)}
            className="text-xs text-stone-500 border border-stone-200
                       rounded-full px-3 py-1.5 hover:bg-stone-50
                       hover:border-stone-400 hover:text-stone-700
                       transition-all text-left active:scale-95 duration-100"
          >
            {ex}
          </button>
        ))}
      </div>

      <p className="text-xs text-stone-400 text-center">
        ⌘ Enter to generate · or fill the form manually below
      </p>
    </div>
  )
}