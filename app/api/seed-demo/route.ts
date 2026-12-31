import { db } from '@/lib/db'
import { authUsers, accounts, users } from '@/lib/db/schema'
import { hashPassword } from 'better-auth/crypto'
import { resetDemoData } from '@/lib/demo-data'
import { eq } from 'drizzle-orm'

const DEMO_USER_ID = 'user_demo_001'


export async function POST(req: Request) {
  // ── Secret guard ──────────────────────────────────────────────
  const secret = req.headers.get('x-seed-secret')
  if (!process.env.SEED_SECRET || secret !== process.env.SEED_SECRET) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    // ── Idempotency check ──────────────────────────────────────
    const existing = await db.query.authUsers.findFirst({
      where: eq(authUsers.email, 'demo@billr.app'),
    })
    if (existing) {
      return Response.json({ success: true, exists: true })
    }

    // ── Auth user ────────────────────────────────────────────
    await db.insert(authUsers).values({
      id:            DEMO_USER_ID,
      email:         'demo@billr.app',
      name:          'Demo User',
      emailVerified: true,
    })

    // ── Credential account (scrypt hash via better-auth/crypto) ──
    const hashed = await hashPassword('demo123456')
    await db.insert(accounts).values({
      id:         'acc_demo_001',
      accountId:  DEMO_USER_ID,
      providerId: 'credential',
      userId:     DEMO_USER_ID,
      password:   hashed,
    })

    // ── App profile ──────────────────────────────────────────
    await db.insert(users).values({
      id:            DEMO_USER_ID,
      email:         'demo@billr.app',
      name:          'Demo User',
      businessName:  'Demo Freelancer',
      mushakEnabled: false,
      vatRate:       '0.00',
    })

    await resetDemoData(DEMO_USER_ID)

    return Response.json({ success: true })
  } catch (err) {
    console.error('[seed-demo] error:', err)
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
