'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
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
  label, error, required, children,
}: {
  label: string; error?: string; required?: boolean; children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-stone-700">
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

function TopBar() {
  const router = useRouter()
  const [going, setGoing] = useState(false)

  function handleBack() {
    setGoing(true)
    router.push('/dashboard')
  }

  return (
    <div className="sticky top-0 z-10 border-b border-stone-200
                    bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-2xl px-4 py-3.5 flex items-center gap-3">
        <button
          onClick={handleBack}
          disabled={going}
          className="text-stone-400 hover:text-stone-700 transition-colors
                     active:scale-95 duration-100 disabled:opacity-60"
        >
          {going
            ? <Loader2 className="h-5 w-5 animate-spin" />
            : <ArrowLeft className="h-5 w-5" />
          }
        </button>
        <span className="text-sm font-medium text-stone-700">New Invoice</span>
      </div>
    </div>
  )
}

export default function NewInvoicePage() {
  const router = useRouter()
  const [submitError,  setSubmitError]  = useState('')
  const [aiError,      setAiError]      = useState('')
  const [aiSuccess,    setAiSuccess]    = useState(false)
  const [saving,       setSaving]       = useState(false)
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
    watch,
    formState: { errors },
  } = methods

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
      const mapped = data.lineItems.map((item, i) => ({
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
      const res = await fetch('/api/invoices', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      })
      const json = await res.json()

      if (res.status === 403 && json.error === 'FREE_TIER_LIMIT') {
        setUpgradeData({ show: true, used: json.used })
        setSaving(false)
        return
      }
      if (!res.ok) {
        setSubmitError(json.error ?? 'Failed to save invoice.')
        setSaving(false)
        return
      }
      router.push(`/invoice/${json.invoiceId}`)
      // saving stays true — spinner persists through redirect
    } catch {
      setSubmitError('Network error — check your connection.')
      setSaving(false)
    }
  }

  if (upgradeData?.show) {
    return (
      <div className="min-h-screen bg-stone-50">
        <TopBar />
        <UpgradeWall used={upgradeData.used} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <TopBar />

      <main className="mx-auto max-w-2xl px-4 pb-32 pt-8">

        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-3xl text-stone-900" style={displayFont}>
            New Invoice
          </h1>
        </div>

        {/* ── AI Chat Input ─────────────────────────────────── */}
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
                  error={errors.clientName?.message}
                  required
                >
                  <Input
                    placeholder="John Smith"
                    className={`h-11 bg-white border-stone-200
                                placeholder:text-stone-400
                                ${errors.clientName ? 'border-red-400' : ''}`}
                    {...register('clientName')}
                  />
                </Field>
                <Field
                  label="Client email"
                  error={errors.clientEmail?.message}
                  required
                >
                  <Input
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
                <Field label="Currency">
                  <Select
                    defaultValue="USD"
                    value={currency}
                    onValueChange={v =>
                      setValue('currency', v as InvoiceFormValues['currency'])
                    }
                  >
                    <SelectTrigger className="h-11 bg-white border-stone-200">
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
                  error={errors.issueDate?.message}
                  required
                >
                  <Input
                    type="date"
                    className={`h-11 bg-white border-stone-200
                                ${errors.issueDate ? 'border-red-400' : ''}`}
                    {...register('issueDate')}
                  />
                </Field>

                <Field
                  label="Due date"
                  error={errors.dueDate?.message}
                  required
                >
                  <Input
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
                        className="text-xs text-stone-400 hover:text-stone-700
                                   border border-stone-200 hover:border-stone-400
                                   rounded px-2 py-0.5 transition-colors
                                   active:scale-95 duration-100"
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
                  className="data-[state=checked]:bg-stone-900"
                />
              </div>

              {mushakEnabled && (
                <div className="animate-in fade-in slide-in-from-top-1
                                duration-150">
                  <Field label="VAT rate (%)">
                    <Input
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
              <Textarea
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
                : <><Save className="h-4 w-4" />Save Invoice</>
              }
            </Button>
          </div>
        </div>
      </div>

    </div>
  )
}