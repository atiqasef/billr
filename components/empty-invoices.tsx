import Link from 'next/link'
import { FileText, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

const displayFont = { fontFamily: 'var(--font-display)' }

export function EmptyInvoices() {
  return (
    <div className="flex flex-col items-center justify-center py-20
                    text-center px-6">
      {/* Decorative icon stack */}
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-2xl bg-stone-100 border
                        border-stone-200 flex items-center justify-center
                        rotate-6 absolute -top-1 -right-1 opacity-40" />
        <div className="w-16 h-16 rounded-2xl bg-stone-100 border
                        border-stone-200 flex items-center justify-center
                        -rotate-3 absolute -top-0.5 right-0.5 opacity-60" />
        <div className="w-16 h-16 rounded-2xl bg-white border
                        border-stone-200 shadow-sm flex items-center
                        justify-center relative z-10">
          <FileText className="h-7 w-7 text-stone-400" />
        </div>
      </div>

      <h3 className="text-xl text-stone-900 mb-2" style={displayFont}>
        No invoices yet
      </h3>
      <p className="text-sm text-stone-500 max-w-xs mb-7 leading-relaxed">
        Create your first invoice in under 60 seconds.
        Type it in plain English or fill the form.
      </p>

      <Button
        asChild
        className="bg-stone-900 hover:bg-stone-800 text-white gap-2 h-11 px-6"
      >
        <Link href="/invoice/new">
          Create first invoice
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  )
}