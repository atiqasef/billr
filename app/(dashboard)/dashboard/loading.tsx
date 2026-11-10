export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="h-6 w-16 rounded bg-stone-200 animate-pulse" />
          <div className="flex gap-3">
            <div className="h-9 w-28 rounded-lg bg-stone-200 animate-pulse" />
            <div className="h-9 w-24 rounded-lg bg-stone-200 animate-pulse" />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded bg-stone-200 animate-pulse" />
          <div className="h-4 w-40 rounded bg-stone-100 animate-pulse" />
        </div>

        <div className="h-14 rounded-xl bg-stone-100 animate-pulse" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="h-24 rounded-2xl border border-stone-200 bg-white animate-pulse"
            />
          ))}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-14 rounded-xl bg-stone-50 animate-pulse" />
          ))}
        </div>
      </main>
    </div>
  )
}
