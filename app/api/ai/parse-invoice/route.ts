import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { mockParseInvoice } from '@/lib/ai/parse-invoice'
import { rateLimit } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const limited = rateLimit(session.user.id, 20, 3600)
  if (limited) {
    return Response.json(
      { error: 'Too many requests — try again later.' },
      { status: 429 }
    )
  }

  const body = await req.json().catch(() => ({}))
  const { prompt } = body

  if (!prompt || typeof prompt !== 'string') {
    return Response.json({ error: 'prompt required' }, { status: 400 })
  }

  // Mock mode — replace with real AI when billing enabled
  const parsed = mockParseInvoice(prompt)
  return Response.json({ success: true, data: parsed })
}