import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '../lib/db/schema'
import { hashPassword } from 'better-auth/crypto'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const sql = neon(process.env.DATABASE_URL!)
const db  = drizzle(sql, { schema })

const daysAgo   = (n: number) => new Date(Date.now() - n * 86_400_000)
const daysAhead = (n: number) => new Date(Date.now() + n * 86_400_000)

async function seed() {
  console.log('Seeding database...')

  // ── Existing test user (unchanged) ───────────────────────────

  await db.insert(schema.users).values({
    id:            'user_test_001',
    email:         'atiq@example.com',
    name:          'Atiq Rahman',
    businessName:  'Atiq Rahman — Web Developer',
    payoneerEmail: 'atiq@payoneer.com',
    wiseHandle:    '@atiqrahman',
    bkashNumber:   '01712345678',
    mushakEnabled: true,
    vatRate:       '15.00',
  }).onConflictDoNothing()

  await db.insert(schema.clients).values({
    id:     'client_test_001',
    userId: 'user_test_001',
    name:   'John Smith',
    email:  'john@example.com',
  }).onConflictDoNothing()

  await db.insert(schema.invoices).values({
    id:            'inv_test_001',
    userId:        'user_test_001',
    clientId:      'client_test_001',
    invoiceNumber: 'INV-0001',
    status:        'sent',
    currency:      'USD',
    issueDate:     new Date('2026-04-01'),
    dueDate:       new Date('2026-04-15'),
    subtotal:      '850.00',
    vatRate:       '15.00',
    vatAmount:     '127.50',
    total:         '977.50',
    mushakEnabled: true,
    notes:         'Thank you for your business!',
  }).onConflictDoNothing()

  await db.insert(schema.lineItems).values([
    {
      id:          'li_test_001',
      invoiceId:   'inv_test_001',
      description: 'Logo Design — Primary + Variants',
      quantity:    '1',
      unitPrice:   '600.00',
      amount:      '600.00',
      sortOrder:   0,
    },
    {
      id:          'li_test_002',
      invoiceId:   'inv_test_001',
      description: 'Brand Guidelines Document',
      quantity:    '1',
      unitPrice:   '250.00',
      amount:      '250.00',
      sortOrder:   1,
    },
  ]).onConflictDoNothing()

  console.log('✓ Test user seeded')

  // ── Demo account ─────────────────────────────────────────────

  const DEMO_USER_ID = 'user_demo_001'
  const DEMO_ACC_ID  = 'acc_demo_001'

  // Auth user (Better Auth's table)
  await db.insert(schema.authUsers).values({
    id:            DEMO_USER_ID,
    email:         'demo@billr.app',
    name:          'Demo User',
    emailVerified: true,
  }).onConflictDoNothing()

  // Credential account with hashed password
  const hashed = await hashPassword('demo123456')
  await db.insert(schema.accounts).values({
    id:         DEMO_ACC_ID,
    accountId:  DEMO_USER_ID,
    providerId: 'credential',
    userId:     DEMO_USER_ID,
    password:   hashed,
  }).onConflictDoNothing()

  // App profile
  await db.insert(schema.users).values({
    id:            DEMO_USER_ID,
    email:         'demo@billr.app',
    name:          'Demo User',
    businessName:  'Demo Freelancer',
    mushakEnabled: false,
    vatRate:       '0.00',
  }).onConflictDoNothing()

  // Clients
  await db.insert(schema.clients).values([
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
  ]).onConflictDoNothing()

  // Invoice 1 — paid
  await db.insert(schema.invoices).values({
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
  }).onConflictDoNothing()

  await db.insert(schema.lineItems).values([
    {
      id:          'li_demo_001',
      invoiceId:   'inv_demo_001',
      description: 'Website Design & Development',
      quantity:    '1',
      unitPrice:   '1500.00',
      amount:      '1500.00',
      sortOrder:   0,
    },
    {
      id:          'li_demo_002',
      invoiceId:   'inv_demo_001',
      description: 'Logo & Brand Identity',
      quantity:    '1',
      unitPrice:   '300.00',
      amount:      '300.00',
      sortOrder:   1,
    },
  ]).onConflictDoNothing()

  // Invoice 2 — sent
  await db.insert(schema.invoices).values({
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
  }).onConflictDoNothing()

  await db.insert(schema.lineItems).values([
    {
      id:          'li_demo_003',
      invoiceId:   'inv_demo_002',
      description: 'React Frontend Development',
      quantity:    '40',
      unitPrice:   '50.00',
      amount:      '2000.00',
      sortOrder:   0,
    },
  ]).onConflictDoNothing()

  // Invoice 3 — overdue
  await db.insert(schema.invoices).values({
    id:            'inv_demo_003',
    userId:        DEMO_USER_ID,
    clientId:      'client_demo_001',
    invoiceNumber: 'INV-2026-003',
    status:        'overdue',
    currency:      'USD',
    issueDate:     daysAgo(45),
    dueDate:       daysAgo(15),
    subtotal:      '800.00',
    vatRate:       '0.00',
    vatAmount:     '0.00',
    total:         '800.00',
    mushakEnabled: false,
    notes:         'Monthly maintenance retainer — March 2026',
  }).onConflictDoNothing()

  await db.insert(schema.lineItems).values([
    {
      id:          'li_demo_004',
      invoiceId:   'inv_demo_003',
      description: 'Monthly Maintenance Retainer',
      quantity:    '1',
      unitPrice:   '800.00',
      amount:      '800.00',
      sortOrder:   0,
    },
  ]).onConflictDoNothing()

  console.log('✓ Demo account seeded (demo@billr.app / demo123456)')
  console.log('✓ Seed complete')
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
