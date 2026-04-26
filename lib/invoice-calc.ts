// All money math lives here. Never inline.
// Always operate on strings, return strings.

export function calcLineAmount(quantity: string, unitPrice: string): string {
  const q = parseFloat(quantity) || 0
  const p = parseFloat(unitPrice) || 0
  return (q * p).toFixed(2)
}

export function calcSubtotal(lineItems: { amount: string }[]): string {
  return lineItems
    .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
    .toFixed(2)
}

export function calcVat(subtotal: string, vatRate: string): string {
  const s = parseFloat(subtotal) || 0
  const r = parseFloat(vatRate)  || 0
  return ((s * r) / 100).toFixed(2)
}

export function calcTotal(subtotal: string, vatAmount: string): string {
  return (
    (parseFloat(subtotal)  || 0) +
    (parseFloat(vatAmount) || 0)
  ).toFixed(2)
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0]
}

export function plusDaysISO(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}