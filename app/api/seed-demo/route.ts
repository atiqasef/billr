import { db } from '@/lib/db'
import {
  authUsers, accounts, users, clients, invoices, lineItems,
} from '@/lib/db/schema'
import { hashPassword } from 'better-auth/crypto'
import { createId } from '@paralleldrive/cuid2'
import { eq } from 'drizzle-orm'

const DEMO_USER_ID = 'user_demo_001'

const daysAgo   = (n: number) => new Date(Date.now() - n * 86_400_000)
const daysAhead = (n: number) => new Date(Date.now() + n * 86_400_000)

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

    // ── Clients ──────────────────────────────────────────────
    await db.insert(clients).values([
      {
        id:     'client_demo_001',
        userId: DEMO_USER_ID,
        name:   'Acme Corporation',
        email:  'billing@acme.com',
      },
      {
        id:     'client_demo_002',
        userId: DEMO_USER_ID,
        name:   'TechStart Inc',
        email:  'hello@techstart.io',
      },
    ])

    // ── Invoice 1 — paid ────────────────────────────────────
    await db.insert(invoices).values({
      id:            'inv_demo_001',
      userId:        DEMO_USER_ID,
      clientId:      'client_demo_001',
      invoiceNumber: 'INV-2026-001',
      status:        'paid',
      currency:      'USD',
      issueDate:     daysAgo(60),
      dueDate:       daysAgo(46),
      subtotal:      '1800.00',
      vatRate:       '0.00',
      vatAmount:     '0.00',
      total:         '1800.00',
      mushakEnabled: false,
      paidAt:        daysAgo(40),
      notes:         'Thank you for the project!',
    })
    await db.insert(lineItems).values([
      {
        id:          createId(),
        invoiceId:   'inv_demo_001',
        description: 'Website Design & Development',
        quantity:    '1',
        unitPrice:   '1500.00',
        amount:      '1500.00',
        sortOrder:   0,
      },
      {
        id:          createId(),
        invoiceId:   'inv_demo_001',
        description: 'Logo & Brand Identity',
        quantity:    '1',
        unitPrice:   '300.00',
        amount:      '300.00',
        sortOrder:   1,
      },
    ])

    // ── Invoice 2 — sent ─────────────────────────────────────
    await db.insert(invoices).values({
      id:            'inv_demo_002',
      userId:        DEMO_USER_ID,
      clientId:      'client_demo_002',
      invoiceNumber: 'INV-2026-002',
      status:        'sent',
      currency:      'USD',
      issueDate:     daysAgo(14),
      dueDate:       daysAhead(14),
      subtotal:      '2000.00',
      vatRate:       '0.00',
      vatAmount:     '0.00',
      total:         '2000.00',
      mushakEnabled: false,
      notes:         'Payment due within 14 days.',
    })
    await db.insert(lineItems).values([
      {
        id:          createId(),
        invoiceId:   'inv_demo_002',
        description: 'React Frontend Development',
        quantity:    '40',
        unitPrice:   '50.00',
        amount:      '2000.00',
        sortOrder:   0,
      },
    ])

    // ── Invoice 3 — draft ────────────────────────────────────
    await db.insert(invoices).values({
      id:            'inv_demo_003',
      userId:        DEMO_USER_ID,
      clientId:      'client_demo_001',
      invoiceNumber: 'INV-2026-003',
      status:        'draft',
      currency:      'USD',
      issueDate:     daysAgo(3),
      dueDate:       daysAhead(27),
      subtotal:      '800.00',
      vatRate:       '0.00',
      vatAmount:     '0.00',
      total:         '800.00',
      mushakEnabled: false,
      notes:         'Monthly maintenance retainer — May 2026',
    })
    await db.insert(lineItems).values([
      {
        id:          createId(),
        invoiceId:   'inv_demo_003',
        description: 'Monthly Maintenance Retainer',
        quantity:    '1',
        unitPrice:   '800.00',
        amount:      '800.00',
        sortOrder:   0,
      },
    ])

    return Response.json({ success: true })
  } catch (err) {
    console.error('[seed-demo] error:', err)
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
