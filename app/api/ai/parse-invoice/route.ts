import { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { mockParseInvoice, MOCK_PARSE_HINT } from '@/lib/ai/parse-invoice'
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
  const { prompt } = body as { prompt?: unknown }

  if (typeof prompt !== 'string' || !prompt.trim()) {
    return Response.json(
      {
        error:   'PARSE_FAILED',
        message: `Couldn't read that, try the example format. ${MOCK_PARSE_HINT}`,
      },
      { status: 400 },
    )
  }

  // Mock mode — replace with real AI when billing enabled
  try {
    const parsed = mockParseInvoice(prompt)
    return Response.json({ success: true, data: parsed })
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : `Couldn't read that, try the example format. ${MOCK_PARSE_HINT}`
    return Response.json(
      { error: 'PARSE_FAILED', message },
      { status: 400 },
    )
  }
}
