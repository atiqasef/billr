// Not connected: Billr runs in demo mode with mockParseInvoice only.
// No OPENAI_API_KEY is required at runtime; keep this helper for a
// future wired parser without adding cost or a paid API today.
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
})

export type ParsedInvoice = {
  clientName:    string | null
  clientEmail:   string | null
  currency:      'USD' | 'EUR' | 'GBP' | 'BDT'
  dueInDays:     number
  lineItems: {
    description: string
    quantity:    number
    unitPrice:   string
  }[]
  mushakEnabled: boolean
  notes:         string | null
}

const SYSTEM_PROMPT = `
You are an invoice parser for a freelance invoicing tool used by
Bangladeshi freelancers billing global clients.

Your job: extract structured invoice data from a natural language
description. Always return valid JSON matching the schema exactly.

Rules:
- currency: default USD unless user specifies EUR, GBP, or BDT
- dueInDays: default 14 if not mentioned
- quantity: default 1 if not mentioned
- unitPrice: always a string like "500.00", never a number
- mushakEnabled: true only if user mentions VAT, tax, or Mushak
- clientEmail: null if not provided
- If a field cannot be determined, use null for strings,
  1 for quantity, 14 for dueInDays
- Understand both English and Bengali input

Return ONLY this JSON, no explanation, no markdown:
{
  "clientName":    string | null,
  "clientEmail":   string | null,
  "currency":      "USD" | "EUR" | "GBP" | "BDT",
  "dueInDays":     number,
  "lineItems": [
    {
      "description": string,
      "quantity":    number,
      "unitPrice":   string
    }
  ],
  "mushakEnabled": boolean,
  "notes":         string | null
}
`

export async function parseInvoicePrompt(
  userPrompt: string
): Promise<ParsedInvoice> {
  const sanitized = userPrompt.slice(0, 500).trim()
  if (!sanitized) throw new Error('Empty prompt')

  console.log('[AI parse] sending prompt:', sanitized)

  const response = await openai.chat.completions.create({
    model:       'gpt-4o-mini',
    temperature: 0.1,
    max_tokens:  1024,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: `Parse this invoice request: "${sanitized}"` },
    ],
    response_format: { type: 'json_object' },
  })

  const raw = response.choices[0]?.message?.content ?? ''
  console.log('[AI parse] raw response:', raw)

  let parsed: ParsedInvoice
  try {
    parsed = JSON.parse(raw) as ParsedInvoice
  } catch {
    throw new Error(`OpenAI returned unparseable JSON: ${raw}`)
  }

  if (!parsed.lineItems || parsed.lineItems.length === 0) {
    throw new Error('No line items extracted')
  }

  return parsed
}

export const MOCK_PARSE_HINT =
  'Example: Invoice John $500 for web design, due in 14 days'

const AMOUNT_RE =
  /(?:\$|£|€|৳|usd|eur|gbp|bdt)\s*([\d,]+(?:\.\d{1,2})?)|([\d,]+(?:\.\d{1,2})?)\s*(?:usd|eur|gbp|bdt|dollars?)/i

/** Demo rule-based parser. Throws on empty or unreadable input. */
export function mockParseInvoice(prompt: string): ParsedInvoice {
  const text = (prompt ?? '').trim()
  if (!text) {
    throw new Error(
      `Couldn't read that, try the example format. ${MOCK_PARSE_HINT}`,
    )
  }

  const lower = text.toLowerCase()
  const amountMatch = text.match(AMOUNT_RE)
  const hasInvoiceWord =
    /\b(invoice|bill|charge|pay)\b/i.test(text) ||
    /\bfor\b/i.test(text)

  if (!amountMatch || !hasInvoiceWord) {
    throw new Error(
      `Couldn't read that, try the example format. ${MOCK_PARSE_HINT}`,
    )
  }

  const rawAmount = (amountMatch[1] || amountMatch[2] || '500').replace(/,/g, '')
  const unitPrice = Number.parseFloat(rawAmount)
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error(
      `Couldn't read that, try the example format. ${MOCK_PARSE_HINT}`,
    )
  }

  let currency: ParsedInvoice['currency'] = 'USD'
  if (/£|\bgbp\b/i.test(text)) currency = 'GBP'
  else if (/€|\beur\b/i.test(text)) currency = 'EUR'
  else if (/৳|\bbdt\b/i.test(text)) currency = 'BDT'

  const dueMatch = lower.match(/due in\s+(\d+)\s*days?/)
  const dueInDays = dueMatch ? Number(dueMatch[1]) : 14

  const nameMatch = text.match(
    /\b(?:invoice|bill)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/,
  )

  return {
    clientName:  nameMatch?.[1] ?? 'John Smith',
    clientEmail: 'john@example.com',
    currency,
    dueInDays: Number.isFinite(dueInDays) && dueInDays > 0 ? dueInDays : 14,
    lineItems: [{
      description: lower.includes('logo')
        ? 'Logo Design'
        : lower.includes('web')
        ? 'Web Development'
        : lower.includes('copy')
        ? 'Copywriting'
        : 'Freelance Services',
      quantity:  1,
      unitPrice: unitPrice.toFixed(2),
    }],
    mushakEnabled: /\b(vat|tax|mushak)\b/i.test(text),
    notes: null,
  }
}
