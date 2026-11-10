import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { NavLinkWithLoading } from '@/components/nav-link-with-loading'
import { getSession } from '@/lib/session'
import { getDashboardData } from '@/lib/dashboard-data'

export const metadata: Metadata = {
  title: 'Dashboard',
}
import { InvoiceRow } from '@/components/invoice-row'
import { EmptyInvoices } from '@/components/empty-invoices'
import { FreeTierBar } from '@/components/free-tier-bar'
import { SignOutButton } from '@/components/sign-out-button'
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuTrigger, DropdownMenuSeparator,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { Plus, Settings, ChevronDown } from 'lucide-react'

const displayFont = { fontFamily: 'var(--font-display)' }

// ── Filter tabs ───────────────────────────────────────────────

const FILTERS = [
  { key: 'all',     label: 'All' },
  { key: 'unpaid',  label: 'Unpaid' },
  { key: 'paid',    label: 'Paid' },
  { key: 'overdue', label: 'Overdue' },
] as const

type FilterKey = (typeof FILTERS)[number]['key']

// ── Stat card ─────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label:   string
  value:   string
  sub?:    string
  accent?: 'red' | 'green' | 'default'
}) {
  const valueColor =
    accent === 'red'   ? 'text-red-600'     :
    accent === 'green' ? 'text-emerald-600' :
    'text-stone-900'

  return (
    <div className="bg-white rounded-2xl border border-stone-200 px-5 py-4
                    relative overflow-hidden">
      {/* Ledger line texture — only on first card */}
      {accent === 'default' && (
        <div
          className="absolute inset-0 opacity-[0.025] pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(transparent, transparent 23px, #78716C 23px, #78716C 24px)',
            backgroundPositionY: '20px',
          }}
        />
      )}
      <p className="text-xs font-medium text-stone-400 uppercase
                    tracking-widest mb-2">
        {label}
      </p>
      <p className={`text-xl sm:text-2xl font-bold tabular-nums leading-snug break-words ${valueColor}`}
         style={displayFont}>
        {value}
      </p>
      {sub && (
        <p className="text-xs text-stone-400 mt-1">{sub}</p>
      )}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')

  const { invoices, stats, plan } =
    await getDashboardData(session.user.id)

  const params = await searchParams
  const filter = (params.filter ?? 'all') as FilterKey

  // Filter invoices client-side-equivalent using server filtering
  const filtered = invoices.filter(inv => {
    if (filter === 'all')     return true
    if (filter === 'unpaid')  return inv.status === 'sent' || inv.status === 'draft'
    if (filter === 'paid')    return inv.status === 'paid'
    if (filter === 'overdue') return inv.status === 'overdue'
    return true
  })

  const userName = session.user.name.split(' ')[0]   // First name only

  return (
    <div className="min-h-screen bg-stone-50">

      {/* ── Top navigation ─────────────────────────────────── */}
      <header className="sticky top-0 z-10 border-b border-stone-200
                         bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3 flex items-center
                        justify-between">

          {/* Logo */}
          <Link
            href="/dashboard"
            className="text-stone-900 text-xl font-bold"
            style={displayFont}
          >
            Billr
          </Link>

          <div className="flex items-center gap-3">

            {/* + New Invoice — primary CTA, always visible */}
            <NavLinkWithLoading
              href="/invoice/new"
              className="flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800
                         text-white text-sm font-medium rounded-lg px-3.5 py-2
                         transition-colors active:scale-95 duration-100"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Invoice</span>
              <span className="sm:hidden">New</span>
            </NavLinkWithLoading>

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex items-center gap-2 rounded-lg
                                   border border-stone-200 bg-white px-3 py-2
                                   text-sm text-stone-700 hover:bg-stone-50
                                   transition-colors active:scale-95 duration-100
                                   focus-visible:outline-none focus-visible:ring-2
                                   focus-visible:ring-stone-900 focus-visible:ring-offset-2"
                >
                  <div className="w-6 h-6 rounded-full bg-stone-200 flex
                                  items-center justify-center flex-shrink-0">
                    <span className="text-xs font-semibold text-stone-600">
                      {session.user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {session.user.name}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-48">
                <div className="px-3 py-2 border-b border-stone-100">
                  <p className="text-xs font-medium text-stone-900 truncate">
                    {session.user.name}
                  </p>
                  <p className="text-xs text-stone-500 truncate">
                    {session.user.email}
                  </p>
                  <span className="inline-flex items-center mt-1 text-xs
                                   font-medium text-stone-500 bg-stone-100
                                   rounded px-1.5 py-0.5">
                    {plan === 'pro' ? '⚡ Pro' : 'Free plan'}
                  </span>
                </div>

                <DropdownMenuItem asChild>
                  <Link href="/settings"
                        className="flex items-center gap-2 cursor-pointer">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <SignOutButton />
              </DropdownMenuContent>
            </DropdownMenu>

          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">

        {/* ── Greeting ───────────────────────────────────────── */}
        <div>
          <h1 className="text-2xl text-stone-900" style={displayFont}>
            Good {getGreeting()}, {userName}
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            {invoices.length === 0
              ? "Let's create your first invoice."
              : `${invoices.length} invoice${invoices.length !== 1 ? 's' : ''} total`
            }
          </p>
        </div>

        {/* ── Free tier bar ──────────────────────────────────── */}
        <FreeTierBar used={stats.invoicesThisMonth} plan={plan} />

        {/* ── Stat cards ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Outstanding"
            value={stats.outstanding}
            sub="Sent + overdue · per currency"
            accent="default"
          />
          <StatCard
            label="Paid this month"
            value={stats.paidThisMonth}
            accent="green"
          />
          <StatCard
            label="Overdue"
            value={String(stats.overdueCount)}
            sub={stats.overdueCount === 0
              ? 'All clear'
              : `${stats.overdueCount} invoice${stats.overdueCount !== 1 ? 's' : ''} past due`
            }
            accent={stats.overdueCount > 0 ? 'red' : 'default'}
          />
        </div>

        {/* ── Invoice list ───────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-stone-200
                        overflow-hidden">

          {/* List header with filter tabs */}
          <div className="flex items-center justify-between px-4 pt-4 pb-0
                          border-b border-stone-100">

            {/* Filter tabs */}
            <div className="flex gap-0">
              {FILTERS.map(f => (
                <Link
                  key={f.key}
                  href={`/dashboard?filter=${f.key}`}
                  className={`px-3 py-2.5 text-sm font-medium transition-colors
                              border-b-2 -mb-px
                              ${filter === f.key
                                ? 'border-stone-900 text-stone-900'
                                : 'border-transparent text-stone-500 hover:text-stone-700'
                              }`}
                >
                  {f.label}
                  {/* Count badge for overdue */}
                  {f.key === 'overdue' && stats.overdueCount > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center
                                     w-4 h-4 rounded-full bg-red-100 text-red-600
                                     text-[10px] font-bold">
                      {stats.overdueCount}
                    </span>
                  )}
                </Link>
              ))}
            </div>

            {/* Column headers — desktop only */}
            <div className="hidden sm:flex items-center gap-4 pb-2.5
                            text-xs font-medium text-stone-400 uppercase
                            tracking-widest pr-5">
              <span className="w-28 text-right">Due</span>
              <span className="w-24 text-right">Status</span>
              <span className="w-24 text-right">Amount</span>
            </div>
          </div>

          {/* Invoice rows */}
          <div className="p-3">
            {filtered.length === 0 ? (
              invoices.length === 0
                ? <EmptyInvoices />
                : (
                  <div className="py-12 text-center">
                    <p className="text-sm text-stone-400">
                      No {filter === 'all' ? '' : filter} invoices
                    </p>
                  </div>
                )
            ) : (
              <div className="space-y-0.5">
                {filtered.map((invoice, i) => (
                  <div
                    key={invoice.id}
                    className="animate-in fade-in slide-in-from-bottom-1
                               duration-200"
                    style={{ animationDelay: `${i * 30}ms` }}
                  >
                    <InvoiceRow invoice={invoice} />
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* ── Mobile FAB — extra + button at bottom ──────────── */}
        <div className="sm:hidden fixed bottom-6 right-6 z-20">
          <NavLinkWithLoading
            href="/invoice/new"
            className="flex items-center justify-center w-14 h-14
                       bg-stone-900 hover:bg-stone-800 text-white
                       rounded-2xl shadow-lg shadow-stone-900/20
                       transition-all active:scale-95"
            aria-label="New invoice"
            spinnerSize="h-6 w-6"
          >
            <Plus className="h-6 w-6" />
          </NavLinkWithLoading>
        </div>

      </main>
    </div>
  )
}

// ── Utility ───────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}