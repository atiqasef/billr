'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  settingsFormSchema,
  type SettingsFormSchema,
} from '@/lib/validations'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  ArrowLeft, Loader2, AlertCircle, CheckCircle2, Lock,
} from 'lucide-react'

const displayFont = { fontFamily: 'var(--font-display)' }

const EMPTY: SettingsFormSchema = {
  name:          '',
  businessName:  '',
  address:       '',
  taxBin:        '',
  payoneerEmail: '',
  wiseHandle:    '',
  bkashNumber:   '',
}

export default function SettingsPage() {
  const [loading,   setLoading]   = useState(true)
  const [saving,    setSaving]    = useState(false)
  const [readOnly,  setReadOnly]  = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saved,     setSaved]     = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsFormSchema>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: EMPTY,
  })

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const res  = await fetch('/api/settings')
        const json = await res.json()
        if (!res.ok) {
          if (!cancelled) {
            setLoadError(json.error ?? 'Failed to load settings.')
          }
          return
        }
        if (!cancelled) {
          setReadOnly(Boolean(json.readOnly))
          reset({
            name:          json.settings.name ?? '',
            businessName:  json.settings.businessName ?? '',
            address:       json.settings.address ?? '',
            taxBin:        json.settings.taxBin ?? '',
            payoneerEmail: json.settings.payoneerEmail ?? '',
            wiseHandle:    json.settings.wiseHandle ?? '',
            bkashNumber:   json.settings.bkashNumber ?? '',
          })
        }
      } catch {
        if (!cancelled) setLoadError('Network error — check your connection.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [reset])

  async function onSubmit(data: SettingsFormSchema) {
    if (readOnly) return
    setSaving(true)
    setSaveError('')
    setSaved(false)
    try {
      const res  = await fetch('/api/settings', {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      })
      const json = await res.json()
      if (res.status === 403 && json.error === 'DEMO_READ_ONLY') {
        setSaveError(json.message ?? 'Demo account settings are read-only.')
        setReadOnly(true)
        return
      }
      if (!res.ok) {
        const firstIssue = json.issues?.[0]?.message
        setSaveError(firstIssue ?? json.message ?? 'Failed to save settings.')
        return
      }
      reset({
        name:          json.settings.name ?? '',
        businessName:  json.settings.businessName ?? '',
        address:       json.settings.address ?? '',
        taxBin:        json.settings.taxBin ?? '',
        payoneerEmail: json.settings.payoneerEmail ?? '',
        wiseHandle:    json.settings.wiseHandle ?? '',
        bkashNumber:   json.settings.bkashNumber ?? '',
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setSaveError('Network error — check your connection.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">

      <div className="border-b border-stone-200 bg-white sticky top-0 z-10">
        <div className="mx-auto max-w-xl px-4 py-3.5 flex items-center gap-3">
          <Link
            href="/dashboard"
            className="text-stone-400 hover:text-stone-700 transition-colors"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <span className="text-sm font-medium text-stone-700">Settings</span>
        </div>
      </div>

      <main className="mx-auto max-w-xl w-full px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl text-stone-900" style={displayFont}>
            Settings
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Profile and payment details printed on your invoices.
          </p>
        </div>

        {readOnly && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200
                          bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <Lock className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <p>
              Demo account settings are read-only. Sign up for a free account
              to save your own profile and payment methods.
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-stone-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Loading settings…</span>
          </div>
        ) : loadError ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-red-200
                          bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {loadError}
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8" noValidate>

            {/* Profile */}
            <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-stone-900">Profile</h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Shown as the sender on invoices and emails.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm text-stone-700">
                  Name <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="name"
                  disabled={readOnly}
                  className={`h-11 bg-stone-50 border-stone-200 ${
                    errors.name ? 'border-red-400' : ''
                  }`}
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="businessName" className="text-sm text-stone-700">
                  Business name
                </Label>
                <Input
                  id="businessName"
                  disabled={readOnly}
                  placeholder="Optional"
                  className="h-11 bg-stone-50 border-stone-200"
                  {...register('businessName')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address" className="text-sm text-stone-700">
                  Address
                </Label>
                <Textarea
                  id="address"
                  disabled={readOnly}
                  placeholder="Optional street / city / country"
                  className="bg-stone-50 border-stone-200 min-h-[80px] resize-none text-sm"
                  {...register('address')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="taxBin" className="text-sm text-stone-700">
                  Tax / BIN number
                </Label>
                <Input
                  id="taxBin"
                  disabled={readOnly}
                  placeholder="Optional"
                  className="h-11 bg-stone-50 border-stone-200"
                  {...register('taxBin')}
                />
              </div>
            </section>

            {/* Payment methods */}
            <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Payment methods
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Printed on the public invoice when filled in.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="payoneerEmail" className="text-sm text-stone-700">
                  Payoneer
                </Label>
                <Input
                  id="payoneerEmail"
                  disabled={readOnly}
                  placeholder="you@payoneer.com"
                  className="h-11 bg-stone-50 border-stone-200 font-mono text-sm"
                  {...register('payoneerEmail')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wiseHandle" className="text-sm text-stone-700">
                  Wise
                </Label>
                <Input
                  id="wiseHandle"
                  disabled={readOnly}
                  placeholder="@yourhandle or email"
                  className="h-11 bg-stone-50 border-stone-200 font-mono text-sm"
                  {...register('wiseHandle')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bkashNumber" className="text-sm text-stone-700">
                  bKash
                </Label>
                <Input
                  id="bkashNumber"
                  disabled={readOnly}
                  placeholder="01XXXXXXXXX"
                  className="h-11 bg-stone-50 border-stone-200 font-mono text-sm"
                  {...register('bkashNumber')}
                />
              </div>
            </section>

            {saveError && (
              <div className="flex items-center gap-2.5 rounded-xl border border-red-200
                              bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                {saveError}
              </div>
            )}

            {saved && (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200
                              bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                Settings saved
              </div>
            )}

            <Button
              type="submit"
              disabled={saving || readOnly}
              className="w-full h-11 bg-stone-900 hover:bg-stone-800 text-white
                         font-medium disabled:opacity-60"
            >
              {saving
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</>
                : readOnly
                  ? 'Read-only demo account'
                  : 'Save settings'
              }
            </Button>
          </form>
        )}
      </main>
    </div>
  )
}
