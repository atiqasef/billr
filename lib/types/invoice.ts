export type LineItemRow = {
  id:          string
  description: string
  quantity:    string
  unitPrice:   string
  amount:      string
}

export type InvoiceFormValues = {
  clientName:    string
  clientEmail:   string
  currency:      'USD' | 'EUR' | 'GBP' | 'BDT'
  issueDate:     string
  dueDate:       string
  lineItems:     LineItemRow[]
  mushakEnabled: boolean
  vatRate:       string
  notes:         string
}

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', BDT: '৳',
}

export const DEFAULT_FORM_VALUES: InvoiceFormValues = {
  clientName:    '',
  clientEmail:   '',
  currency:      'USD',
  issueDate:     '',
  dueDate:       '',
  lineItems:     [{
    id:          '',
    description: '',
    quantity:    '1',
    unitPrice:   '',
    amount:      '0.00',
  }],
  mushakEnabled: false,
  vatRate:       '15.00',
  notes:         '',
}