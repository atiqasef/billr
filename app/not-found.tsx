import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center space-y-4">
        <p className="text-xs font-medium text-stone-400 uppercase tracking-widest">
          404
        </p>
        <h1
          className="text-3xl text-stone-900"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Page not found
        </h1>
        <p className="text-sm text-stone-500">
          That page does not exist or was moved.
        </p>
        <Button
          asChild
          className="bg-stone-900 hover:bg-stone-800 text-white h-11 px-6"
        >
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  )
}
