import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '../lib/db/schema'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const sql = neon(process.env.DATABASE_URL!)
const db = drizzle(sql, { schema })

async function seed() {
  console.log('Seeding database...')

  // 1. User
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

  // 2. Client
  await db.insert(schema.clients).values({
    id:     'client_test_001',
    userId: 'user_test_001',
    name:   'John Smith',
    email:  'john@example.com',
  }).onConflictDoNothing()

  // 3. Invoice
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

  // 4. Line items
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

  console.log('✓ Seed complete — visit /invoice/inv_test_001/view')
}

seed().catch(console.error)