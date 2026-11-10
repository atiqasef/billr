export default function SettingsLoading() {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-xl px-4 py-3.5 flex items-center gap-3">
          <div className="h-5 w-5 rounded bg-stone-200 animate-pulse" />
          <div className="h-4 w-20 rounded bg-stone-200 animate-pulse" />
        </div>
      </div>

      <main className="mx-auto max-w-xl w-full px-4 py-8 space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-36 rounded bg-stone-200 animate-pulse" />
          <div className="h-4 w-64 rounded bg-stone-100 animate-pulse" />
        </div>
        <div className="h-64 rounded-2xl border border-stone-200 bg-white animate-pulse" />
        <div className="h-56 rounded-2xl border border-stone-200 bg-white animate-pulse" />
        <div className="h-11 rounded-lg bg-stone-200 animate-pulse" />
      </main>
    </div>
  )
}
