import Link from 'next/link'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import { Check, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

const displayFont = { fontFamily: 'var(--font-display)' }

export default async function UpgradePage() {
    const session = await getSession()
    if (!session) redirect('/login')

    return (
        <div className="min-h-screen bg-stone-50 flex flex-col">

            {/* Top bar */}
            <div className="border-b border-stone-200 bg-white">
                <div className="mx-auto max-w-xl px-4 py-3.5 flex items-center gap-3">
                    <Link href="/dashboard"
                        className="text-stone-400 hover:text-stone-700 transition-colors">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <span className="text-sm font-medium text-stone-700">Upgrade</span>
                </div>
            </div>

            <main className="flex-1 flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-sm">

                    <div className="text-center mb-8">
                        <h1 className="text-3xl text-stone-900 mb-2" style={displayFont}>
                            Billr Pro
                        </h1>
                        <div className="flex items-baseline justify-center gap-1">
                            <span className="text-4xl font-bold text-stone-900"
                                style={displayFont}>
                                $3
                            </span>
                            <span className="text-stone-500">/month</span>
                        </div>
                        <p className="text-sm text-stone-500 mt-1">
                            Cancel anytime
                        </p>
                    </div>

                    {/* Features */}
                    <div className="bg-white rounded-2xl border border-stone-200
                          p-5 mb-6 space-y-3">
                        {[
                            'Unlimited invoices',
                            'Mushak-6.3 VAT challan',
                            'Payoneer + Wise + bKash on every invoice',
                            'Text-to-form fill (demo parser)',
                            'Email delivery via Resend',
                            'Shareable invoice links',
                            'PDF download',
                        ].map(f => (
                            <div key={f} className="flex items-center gap-3">
                                <div className="w-5 h-5 rounded-full bg-emerald-100
                                flex items-center justify-center flex-shrink-0">
                                    <Check className="h-3 w-3 text-emerald-600" />
                                </div>
                                <span className="text-sm text-stone-700">{f}</span>
                            </div>
                        ))}
                    </div>

                    {/* Manual payment instructions */}
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl
                          p-5 mb-6">
                        <p className="text-sm font-semibold text-amber-900 mb-3">
                            How to upgrade
                        </p>
                        <ol className="space-y-2.5 text-sm text-amber-800">
                            <li className="flex gap-2">
                                <span className="font-bold flex-shrink-0">1.</span>
                                <span className="min-w-0 break-words">
                                    Send <strong className="font-semibold">$3 USD</strong> to
                                    Payoneer:{' '}
                                    <span className="font-mono font-semibold">atiqasef19@gmail.com</span>
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span className="font-bold flex-shrink-0">2.</span>
                                <span className="min-w-0 break-words">
                                    Use reference:{' '}
                                    <span className="font-mono font-semibold">
                                        BILLR-PRO-{session.user.email}
                                    </span>
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span className="font-bold flex-shrink-0">3.</span>
                                <span className="min-w-0 break-words">
                                    Email{' '}
                                    <strong className="font-semibold">atiqasef19@gmail.com</strong>{' '}
                                    with your payment screenshot. Activated within 24 hours.
                                </span>
                            </li>
                        </ol>
                    </div>

                    <Button
                        asChild
                        variant="outline"
                        className="w-full h-11 border-stone-300"
                    >
                        <Link href="/dashboard">
                            Back to dashboard
                        </Link>
                    </Button>

                </div>
            </main>
        </div>
    )
}