'use client'

import { Suspense, useEffect, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm, FormProvider, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { invoiceFormSchema } from '@/lib/validations'
import type { InvoiceFormValues } from '@/lib/types/invoice'
import { DEFAULT_FORM_VALUES, CURRENCY_SYMBOLS } from '@/lib/types/invoice'
import {
  todayISO, plusDaysISO, calcSubtotal,
  calcVat, calcTotal,
} from '@/lib/invoice-calc'
import { createId } from '@paralleldrive/cuid2'
import { LineItemsEditor } from '@/components/line-items-editor'
import { UpgradeWall } from '@/components/upgrade-wall'
import { ChatInput } from '@/components/chat-input'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Loader2, ArrowLeft, Save, AlertCircle, CheckCircle2,
} from 'lucide-react'
import type { ParsedInvoice } from '@/lib/ai/parse-invoice'

const displayFont = { fontFamily: 'var(--font-display)' }

function Section({
  label, children,
}: {
  label: string; children: React.ReactNode
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-stone-400 uppercase
                         tracking-widest whitespace-nowrap">
          {label}
        </span>
        <div className="flex-1 h-px bg-stone-200" />
      </div>
      {children}
    </div>
  )
}

function Field({
  label, error, required, htmlFor, children,
}: {
  label: string
  error?: string
  required?: boolean
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium text-stone-700">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </Label>
      {children}
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <AlertCircle className="h-3 w-3 flex-shrink-0" />{error}
        </p>
      )}
    </div>
  )
}

function TopBar({ title, backHref }: { title: string; backHref: string }) {
  const router = useRouter()
  const [going, setGoing] = useState(false)

  function handleBack() {
    setGoing(true)
    router.push(backHref)
  }

  return (
    <div className="sticky top-0 z-10 border-b border-stone-200
                    bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-2xl px-4 py-3.5 flex items-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          disabled={going}
          aria-label="Back"
          className="text-stone-400 hover:text-stone-700 transition-colors
                     active:scale-95 duration-100 disabled:opacity-60
                     rounded-md focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-stone-900 focus-visible:ring-offset-2"
        >
          {going
            ? <Loader2 className="h-5 w-5 animate-spin" />
            : <ArrowLeft className="h-5 w-5" />
          }
        </button>
        <span className="text-sm font-medium text-stone-700">{title}</span>
      </div>
    </div>
  )
}

function toDateInput(value: string | Date | null | undefined): string {
  if (!value) return todayISO()
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return todayISO()
  return d.toISOString().split('T')[0]
}

function NewInvoicePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editId = searchParams.get('edit')
  const isEdit = Boolean(editId)

  const [submitError,  setSubmitError]  = useState('')
  const [aiError,      setAiError]      = useState('')
  const [aiSuccess,    setAiSuccess]    = useState(false)
  const [saving,       setSaving]       = useState(false)
  const [loadingEdit,  setLoadingEdit]  = useState(isEdit)
  const [loadError,    setLoadError]    = useState('')
  const [upgradeData,  setUpgradeData]  = useState <
    { show: boolean; used: number } | null
  >(null)

  const methods = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema) as Resolver<InvoiceFormValues>,
    defaultValues: {
      ...DEFAULT_FORM_VALUES,
      issueDate: todayISO(),
      dueDate:   plusDaysISO(14),
      lineItems: [{
        id:          createId(),
        description: '',
        quantity:    '1',
        unitPrice:   '',
        amount:      '0.00',
      }],
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = methods

  useEffect(() => {
    if (!editId) {
      setLoadingEdit(false)
      return
    }

    let cancelled = false
    async function load() {
      setLoadingEdit(true)
      setLoadError('')
      try {
        const res  = await fetch(`/api/invoices/${editId}`)
        const json = await res.json()
        if (!res.ok) {
          if (!cancelled) {
            setLoadError(json.message ?? json.error ?? 'Could not load invoice.')
          }
          return
        }
        if (json.invoice?.status === 'paid') {
          if (!cancelled) {
            setLoadError('Paid invoices cannot be edited.')
          }
          return
        }
        if (!cancelled) {
          reset({
            clientName:    json.client?.name ?? '',
            clientEmail:   json.client?.email ?? '',
            currency:      json.invoice?.currency ?? 'USD',
            issueDate:     toDateInput(json.invoice?.issueDate),
            dueDate:       toDateInput(json.invoice?.dueDate),
            mushakEnabled: Boolean(json.invoice?.mushakEnabled),
            vatRate:       json.invoice?.vatRate ?? '15.00',
            notes:         json.invoice?.notes ?? '',
            lineItems:     (json.items ?? []).map((item: {
              id: string
              description: string
              quantity: string
              unitPrice: string
              amount: string
            }) => ({
              id:          item.id || createId(),
              description: item.description,
              quantity:    String(item.quantity),
              unitPrice:   String(item.unitPrice),
              amount:      String(item.amount),
            })),
          })
        }
      } catch {
        if (!cancelled) setLoadError('Network error — check your connection.')
      } finally {
        if (!cancelled) setLoadingEdit(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [editId, reset])

  const currency      = watch('currency')
  const mushakEnabled = watch('mushakEnabled')
  const vatRate       = watch('vatRate')
  const lineItems     = watch('lineItems')
  const sym           = CURRENCY_SYMBOLS[currency] ?? '$'
  const subtotal      = calcSubtotal(lineItems ?? [])
  const vatAmount     = mushakEnabled ? calcVat(subtotal, vatRate) : '0.00'
  const total         = calcTotal(subtotal, vatAmount)

  // AI parsed result → populate form
  const handleAIParsed = useCallback((data: ParsedInvoice) => {
    setAiError('')

    if (data.clientName)  setValue('clientName',  data.clientName)
    if (data.clientEmail) setValue('clientEmail', data.clientEmail)
    if (data.currency)    setValue('currency',    data.currency)
    if (data.notes)       setValue('notes',       data.notes)

    setValue('mushakEnabled', data.mushakEnabled)

    // Due date from dueInDays
    setValue('dueDate', plusDaysISO(data.dueInDays ?? 14))

    // Line items
    if (data.lineItems && data.lineItems.length > 0) {
      const mapped = data.lineItems.map((item) => ({
        id:          createId(),
        description: item.description,
        quantity:    String(item.quantity),
        unitPrice:   item.unitPrice,
        amount:      (
          parseFloat(item.unitPrice) * item.quantity
        ).toFixed(2),
      }))
      setValue('lineItems', mapped)
    }

    // Success flash
    setAiSuccess(true)
    setTimeout(() => setAiSuccess(false), 3000)

    // Scroll to form
    document.getElementById('invoice-form')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  }, [setValue])

  async function onSubmit(data: InvoiceFormValues) {
    setSubmitError('')
    setSaving(true)
    try {
      const res = await fetch(
        isEdit ? `/api/invoices/${editId}` : '/api/invoices',
        {
          method:  isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(data),
        },
      )
      const json = await res.json()

      if (res.status === 403 && json.error === 'FREE_TIER_LIMIT') {
        setUpgradeData({ show: true, used: json.used })
        setSaving(false)
        return
      }
      if (res.status === 403 && json.error === 'DEMO_READ_ONLY') {
        setSubmitError(json.message ?? 'Demo account cannot save invoices.')
        setSaving(false)
        return
      }
      if (res.status === 409) {
        setSubmitError(json.message ?? 'This invoice cannot be edited.')
        setSaving(false)
        return
      }
      if (!res.ok) {
        const firstIssue = json.issues?.[0]?.message
        setSubmitError(firstIssue ?? json.message ?? json.error ?? 'Failed to save invoice.')
        setSaving(false)
        return
      }
      router.push(`/invoice/${json.invoiceId ?? editId}`)
      // saving stays true — spinner persists through redirect
    } catch {
      setSubmitError('Network error — check your connection.')
      setSaving(false)
    }
  }

  const pageTitle = isEdit ? 'Edit Invoice' : 'New Invoice'
  const backHref  = isEdit && editId ? `/invoice/${editId}` : '/dashboard'

  if (upgradeData?.show) {
    return (
      <div className="min-h-screen bg-stone-50">
        <TopBar title={pageTitle} backHref={backHref} />
        <UpgradeWall used={upgradeData.used} />
      </div>
    )
  }

  if (loadingEdit) {
    return (
      <div className="min-h-screen bg-stone-50">
        <TopBar title={pageTitle} backHref={backHref} />
        <div className="flex items-center justify-center py-24 text-stone-400 gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading invoice…</span>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-stone-50">
        <TopBar title={pageTitle} backHref={backHref} />
        <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <p className="text-sm text-red-600">{loadError}</p>
          <Button
            variant="outline"
            onClick={() => router.push(backHref)}
            className="border-stone-300"
          >
            Go back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <TopBar title={pageTitle} backHref={backHref} />

      <main className="mx-auto max-w-2xl px-4 pb-32 pt-8">

        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-3xl text-stone-900" style={displayFont}>
            {pageTitle}
          </h1>
        </div>

        {/* ── AI Chat Input (create only) ───────────────────── */}
        {!isEdit && (
        <div className="mb-8">
          <ChatInput
            onParsed={handleAIParsed}
            onError={msg => setAiError(msg)}
          />

          {/* AI error */}
          {aiError && (
            <div className="mt-3 flex items-center gap-2 text-sm
                            text-red-600 bg-red-50 border border-red-200
                            rounded-lg px-3 py-2.5">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {aiError}
            </div>
          )}

          {/* AI success */}
          {aiSuccess && (
            <div className="mt-3 flex items-center gap-2 text-sm
                            text-emerald-700 bg-emerald-50 border
                            border-emerald-200 rounded-lg px-3 py-2.5
                            animate-in fade-in duration-300">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              Form filled — review and save
            </div>
          )}
        </div>
        )}

        {/* ── Manual Form ───────────────────────────────────── */}
        <FormProvider {...methods}>
          <form
            id="invoice-form"
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-10"
            noValidate
          >

            <Section label="Client">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Client name"
                  htmlFor="clientName"
                  error={errors.clientName?.message}
                  required
                >
                  <Input
                    id="clientName"
                    placeholder="John Smith"
                    className={`h-11 bg-white border-stone-200
                                placeholder:text-stone-400
                                ${errors.clientName ? 'border-red-400' : ''}`}
                    {...register('clientName')}
                  />
                </Field>
                <Field
                  label="Client email"
                  htmlFor="clientEmail"
                  error={errors.clientEmail?.message}
                  required
                >
                  <Input
                    id="clientEmail"
                    type="email"
                    placeholder="john@example.com"
                    className={`h-11 bg-white border-stone-200
                                placeholder:text-stone-400
                                ${errors.clientEmail ? 'border-red-400' : ''}`}
                    {...register('clientEmail')}
                  />
                </Field>
              </div>
            </Section>

            <Section label="Invoice details">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Currency" htmlFor="currency">
                  <Select
                    defaultValue="USD"
                    value={currency}
                    onValueChange={v =>
                      setValue('currency', v as InvoiceFormValues['currency'])
                    }
                  >
                    <SelectTrigger
                      id="currency"
                      className="h-11 bg-white border-stone-200"
                      aria-label="Currency"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(['USD', 'EUR', 'GBP', 'BDT'] as const).map(c => (
                        <SelectItem key={c} value={c}>
                          {CURRENCY_SYMBOLS[c]} {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field
                  label="Issue date"
                  htmlFor="issueDate"
                  error={errors.issueDate?.message}
                  required
                >
                  <Input
                    id="issueDate"
                    type="date"
                    className={`h-11 bg-white border-stone-200
                                ${errors.issueDate ? 'border-red-400' : ''}`}
                    {...register('issueDate')}
                  />
                </Field>

                <Field
                  label="Due date"
                  htmlFor="dueDate"
                  error={errors.dueDate?.message}
                  required
                >
                  <Input
                    id="dueDate"
                    type="date"
                    className={`h-11 bg-white border-stone-200
                                ${errors.dueDate ? 'border-red-400' : ''}`}
                    {...register('dueDate')}
                  />
                  <div className="flex gap-1.5 mt-1.5">
                    {[7, 14, 30].map(days => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setValue('dueDate', plusDaysISO(days))}
                        aria-label={`Set due date to ${days} days from today`}
                        className="text-xs text-stone-400 hover:text-stone-700
                                   border border-stone-200 hover:border-stone-400
                                   rounded px-2 py-0.5 transition-colors
                                   active:scale-95 duration-100
                                   focus-visible:outline-none focus-visible:ring-2
                                   focus-visible:ring-stone-900"
                      >
                        +{days}d
                      </button>
                    ))}
                  </div>
                </Field>
              </div>
            </Section>

            <Section label="Line items">
              <LineItemsEditor />
            </Section>

            <Section label="Tax">
              <div className="flex items-center justify-between p-4
                              rounded-xl border border-stone-200 bg-white">
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    Mushak-6.3 VAT
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Adds 15% VAT challan to invoice
                    (Bangladesh NBR requirement)
                  </p>
                </div>
                <Switch
                  checked={mushakEnabled}
                  onCheckedChange={v => setValue('mushakEnabled', v)}
                  aria-label="Enable Mushak-6.3 VAT"
                  className="data-[state=checked]:bg-stone-900"
                />
              </div>

              {mushakEnabled && (
                <div className="animate-in fade-in slide-in-from-top-1
                                duration-150">
                  <Field label="VAT rate (%)" htmlFor="vatRate">
                    <Input
                      id="vatRate"
                      type="number"
                      step="0.01"
                      className="h-11 bg-white border-stone-200 w-32
                                 tabular-nums"
                      {...register('vatRate')}
                    />
                  </Field>
                </div>
              )}
            </Section>

            <Section label="Notes (optional)">
              <Label htmlFor="notes" className="sr-only">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Payment terms, project details, thank you message..."
                className="bg-white border-stone-200 placeholder:text-stone-400
                           min-h-[80px] resize-none text-sm"
                maxLength={500}
                {...register('notes')}
              />
            </Section>

            {submitError && (
              <div className="flex items-center gap-2.5 rounded-lg bg-red-50
                              border border-red-200 px-4 py-3 text-sm
                              text-red-700">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                {submitError}
              </div>
            )}

          </form>
        </FormProvider>
      </main>

      {/* Sticky footer */}
      <div className="fixed bottom-0 inset-x-0 border-t border-stone-200
                      bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center
                        justify-between gap-4">
          <div>
            <p className="text-xs text-stone-400 uppercase tracking-widest">
              Total due
            </p>
            <p className="text-xl font-bold text-stone-900 tabular-nums"
               style={displayFont}>
              {sym}{parseFloat(total).toFixed(2)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.back()}
              className="text-stone-500 hover:text-stone-900 gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              form="invoice-form"
              disabled={saving}
              className="bg-stone-900 hover:bg-stone-800 text-white
                         h-11 px-6 gap-2 font-medium disabled:opacity-60"
            >
              {saving
                ? <><Loader2 className="h-4 w-4 animate-spin" />Saving...</>
                : <><Save className="h-4 w-4" />{isEdit ? 'Save Changes' : 'Save Invoice'}</>
              }
            </Button>
          </div>
        </div>
      </div>

    </div>
  )
}

export default function NewInvoicePageSuspense() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50 flex items-center justify-center text-stone-400 gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading…</span>
        </div>
      }
    >
      <NewInvoicePage />
    </Suspense>
  )
}