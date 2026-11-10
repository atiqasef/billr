export default function InvoiceDetailLoading() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="sticky top-0 z-10 border-b border-stone-200 bg-white/95">
        <div className="mx-auto max-w-2xl px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 rounded bg-stone-200 animate-pulse" />
            <div className="h-4 w-24 rounded bg-stone-200 animate-pulse" />
          </div>
          <div className="h-6 w-16 rounded-full bg-stone-200 animate-pulse" />
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4 py-8 space-y-4">
        <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
          <div className="px-6 pt-6 pb-5 border-b border-stone-100 space-y-3">
            <div className="h-3 w-16 rounded bg-stone-100 animate-pulse" />
            <div className="h-7 w-40 rounded bg-stone-200 animate-pulse" />
            <div className="h-4 w-48 rounded bg-stone-100 animate-pulse" />
          </div>
          <div className="px-6 py-5 space-y-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-10 rounded bg-stone-50 animate-pulse" />
            ))}
          </div>
        </div>
        <div className="h-28 rounded-2xl border border-stone-200 bg-white animate-pulse" />
      </main>
    </div>
  )
}
