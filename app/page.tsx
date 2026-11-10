import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import Link from 'next/link'

const displayFont = { fontFamily: 'var(--font-display)' }

const FEATURES = [
  {
    title: 'Text-to-form fill (demo)',
    body:  'Paste a short sentence like "Invoice John $500 for web design" and a rule-based demo parser fills the form. Not a live AI model.',
  },
  {
    title: 'Mushak-6.3 VAT',
    body:  'Toggle VAT and a Mushak-6.3 challan is appended to your PDF.',
  },
  {
    title: 'Payoneer · Wise · bKash',
    body:  'Your payment methods are printed on every invoice so clients know how to pay.',
  },
]

export default async function LandingPage() {
  const session = await getSession()
  if (session) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">

      {/* ── Subtle grid texture ── */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.025]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,0,0,0.8) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.8) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* ── Nav ── */}
      <header className="relative z-10 border-b border-stone-200 bg-white/80
                         backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center
                        justify-between">
          <span
            className="text-stone-900 text-xl font-semibold tracking-tight"
            style={displayFont}
          >
            Billr
          </span>
          <Link
            href="/login"
            className="text-sm text-stone-500 hover:text-stone-900
                       transition-colors font-medium"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* ── Hero ── */}
      <main className="relative z-10 flex flex-1 flex-col items-center
                       justify-center px-6 py-24 text-center">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border
                        border-stone-200 bg-white px-4 py-1.5 mb-10 shadow-sm">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-xs text-stone-500 font-medium tracking-wide">
            Free for 5 invoices/month · No card needed
          </span>
        </div>

        {/* Headline */}
        <h1
          className="max-w-2xl text-5xl sm:text-6xl text-stone-900
                     leading-[1.1] tracking-tight mb-6"
          style={displayFont}
        >
          Invoice global clients<br />
          in 60 seconds.{' '}
          <span className="italic text-stone-400">Mushak-6.3 built in.</span>
        </h1>

        {/* Subheadline */}
        <p className="max-w-md text-lg text-stone-500 leading-relaxed mb-10">
          Built for Bangladeshi freelancers — not US businesses.
        </p>

        {/* CTA */}
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900
                     hover:bg-stone-800 text-white font-medium text-base
                     px-7 py-3.5 transition-colors shadow-sm
                     active:scale-95 duration-100"
        >
          Start free
          <span aria-hidden>→</span>
        </Link>

        {/* Feature bullets */}
        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6
                        max-w-3xl w-full text-left">
          {FEATURES.map(({ title, body }) => (
            <div
              key={title}
              className="rounded-2xl border border-stone-200 bg-white
                         px-6 py-5 shadow-sm"
            >
              <p
                className="text-stone-900 font-semibold text-sm mb-2"
                style={displayFont}
              >
                {title}
              </p>
              <p className="text-stone-500 text-sm leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-stone-200 py-6">
        <p className="text-center text-xs text-stone-400">
          &copy; {new Date().getFullYear()} Billr. Made for Bangladeshi freelancers.
        </p>
      </footer>

    </div>
  )
}
