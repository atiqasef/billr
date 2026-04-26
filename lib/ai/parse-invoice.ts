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

export function mockParseInvoice(prompt: string): ParsedInvoice {
  return {
    clientName:    'John Smith',
    clientEmail:   'john@example.com',
    currency:      'USD',
    dueInDays:     14,
    lineItems: [{
      description: prompt.includes('logo')
        ? 'Logo Design'
        : prompt.includes('web')
        ? 'Web Development'
        : 'Freelance Services',
      quantity:  1,
      unitPrice: '500.00',
    }],
    mushakEnabled: prompt.toLowerCase().includes('vat'),
    notes: null,
  }
}