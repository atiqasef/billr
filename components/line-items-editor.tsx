'use client'

import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'
import { useEffect } from 'react'
import { Trash2, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { createId } from '@paralleldrive/cuid2'
import { calcLineAmount, calcSubtotal, calcVat, calcTotal } from '@/lib/invoice-calc'
import { CURRENCY_SYMBOLS } from '@/lib/types/invoice'
import type { InvoiceFormValues } from '@/lib/types/invoice'

export function LineItemsEditor() {
  const { control, register, setValue,
          formState: { errors } } = useFormContext<InvoiceFormValues>()

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lineItems',
  })

  const lineItems    = useWatch({ control, name: 'lineItems' })
  const currency     = useWatch({ control, name: 'currency' })
  const mushakEnabled = useWatch({ control, name: 'mushakEnabled' })
  const vatRate      = useWatch({ control, name: 'vatRate' })
  const sym          = CURRENCY_SYMBOLS[currency] ?? '$'

  const lineItemKey =
    lineItems?.map(i => `${i.quantity}:${i.unitPrice}`).join('|') ?? ''

  // Recompute amounts whenever quantity or unitPrice changes
  useEffect(() => {
    lineItems?.forEach((item, idx) => {
      const computed = calcLineAmount(item.quantity, item.unitPrice)
      if (computed !== item.amount) {
        setValue(`lineItems.${idx}.amount`, computed, { shouldDirty: false })
      }
    })
  }, [lineItemKey, lineItems, setValue])

  const subtotal  = calcSubtotal(lineItems ?? [])
  const vatAmount = mushakEnabled ? calcVat(subtotal, vatRate) : '0.00'
  const total     = calcTotal(subtotal, vatAmount)

  return (
    <div className="space-y-3">

      {/* Table header — hidden on mobile */}
      <div className="hidden sm:grid grid-cols-[1fr_80px_110px_100px_36px]
                      gap-2 px-1">
        {['Description', 'Qty', `Rate (${sym})`, 'Amount', ''].map(h => (
          <span key={h} className="text-xs font-medium text-stone-400
                                   uppercase tracking-widest">
            {h}
          </span>
        ))}
      </div>

      {/* Line item rows */}
      {fields.map((field, idx) => (
        <div
          key={field.id}
          className="grid grid-cols-1 sm:grid-cols-[1fr_80px_110px_100px_36px]
                     gap-2 p-3 sm:p-0 rounded-xl sm:rounded-none
                     bg-stone-50 sm:bg-transparent
                     border sm:border-0 border-stone-200"
        >
          {/* Description */}
          <div>
            <label
              htmlFor={`line-desc-${idx}`}
              className="text-xs text-stone-400 mb-1 block sm:sr-only"
            >
              Description
            </label>
            <Input
              id={`line-desc-${idx}`}
              placeholder="e.g. Logo design, revision 2"
              className={`h-10 bg-white border-stone-200 text-stone-900
                          placeholder:text-stone-400 text-sm
                          ${errors.lineItems?.[idx]?.description
                            ? 'border-red-400' : ''}`}
              {...register(`lineItems.${idx}.description`)}
            />
            {errors.lineItems?.[idx]?.description && (
              <p className="text-xs text-red-500 mt-0.5">
                {errors.lineItems[idx]?.description?.message}
              </p>
            )}
          </div>

          {/* Quantity */}
          <div>
            <label
              htmlFor={`line-qty-${idx}`}
              className="text-xs text-stone-400 mb-1 block sm:sr-only"
            >
              Qty
            </label>
            <Input
              id={`line-qty-${idx}`}
              type="number"
              min="0"
              step="0.5"
              placeholder="1"
              className="h-10 bg-white border-stone-200 text-stone-900
                         text-sm text-center tabular-nums"
              {...register(`lineItems.${idx}.quantity`)}
            />
          </div>

          {/* Unit price */}
          <div>
            <label
              htmlFor={`line-rate-${idx}`}
              className="text-xs text-stone-400 mb-1 block sm:sr-only"
            >
              Rate ({sym})
            </label>
            <Input
              id={`line-rate-${idx}`}
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              className={`h-10 bg-white border-stone-200 text-stone-900
                          text-sm tabular-nums
                          ${errors.lineItems?.[idx]?.unitPrice
                            ? 'border-red-400' : ''}`}
              {...register(`lineItems.${idx}.unitPrice`)}
            />
          </div>

          {/* Amount — read only */}
          <div>
            <label className="sm:hidden text-xs text-stone-400 mb-1 block">
              Amount
            </label>
            <div className="h-10 flex items-center justify-end px-3
                            bg-stone-100 rounded-md border border-stone-200
                            text-sm font-medium text-stone-900 tabular-nums">
              {sym}{parseFloat(
                calcLineAmount(
                  lineItems?.[idx]?.quantity ?? '1',
                  lineItems?.[idx]?.unitPrice ?? '0'
                )
              ).toFixed(2)}
            </div>
          </div>

          {/* Remove */}
          <div className="flex items-center justify-end sm:justify-center">
            <button
              type="button"
              onClick={() => fields.length > 1 && remove(idx)}
              disabled={fields.length === 1}
              className="h-10 w-10 flex items-center justify-center rounded-md
                         text-stone-400 hover:text-red-500 hover:bg-red-50
                         disabled:opacity-30 disabled:cursor-not-allowed
                         transition-colors active:scale-95 duration-100
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-stone-900"
              aria-label="Remove line item"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}

      {/* Add line item */}
      <button
        type="button"
        onClick={() => append({
          id:          createId(),
          description: '',
          quantity:    '1',
          unitPrice:   '',
          amount:      '0.00',
        })}
        className="flex items-center gap-2 text-sm text-stone-500
                   hover:text-stone-800 transition-colors py-1 px-2
                   rounded-md hover:bg-stone-100 active:scale-95 duration-100"
      >
        <Plus className="h-4 w-4" />
        Add line item
      </button>

      {/* Totals summary */}
      <div className="mt-4 pt-4 border-t border-stone-200 flex justify-end">
        <div className="w-full max-w-xs space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-stone-500">Subtotal</span>
            <span className="font-medium text-stone-900 tabular-nums">
              {sym}{parseFloat(subtotal).toFixed(2)}
            </span>
          </div>

          {mushakEnabled && (
            <div className="flex justify-between text-sm">
              <span className="text-stone-500">
                VAT @ {vatRate}%
              </span>
              <span className="font-medium text-stone-900 tabular-nums">
                {sym}{parseFloat(vatAmount).toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t
                          border-stone-200">
            <span className="font-semibold text-stone-900">Total</span>
            <span className="text-xl font-bold text-stone-900 tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}>
              {sym}{parseFloat(total).toFixed(2)}
            </span>
          </div>
        </div>
      </div>

    </div>
  )
}