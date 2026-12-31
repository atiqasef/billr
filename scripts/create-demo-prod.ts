/**
 * Creates the demo account (demo@billr.app / demo123456) directly in the
 * production Neon database using the DATABASE_URL from .env.local.
 *
 * Run with:  npx tsx scripts/create-demo-prod.ts
 *
 * NOTE: Password is hashed with scrypt via better-auth/crypto — NOT bcrypt.
 * better-auth's verifyPassword() expects the format "salt:key" (hex), which
 * is what scrypt produces. A bcrypt hash ($2b$...) would cause
 * "Invalid password hash" at sign-in time and break the demo login.
 * better-auth/crypto is already installed; no new dependency is needed.
 */

import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '../lib/db/schema'
import { hashPassword } from 'better-auth/crypto'
import { eq } from 'drizzle-orm'

const sql = neon(process.env.DATABASE_URL!)
const db  = drizzle(sql, { schema })

// Fixed IDs make the script idempotent across multiple runs
const USER_ID = 'user_demo_001'

async function main() {
  // ── 1. Check if demo user already exists ──────────────────────
  const existing = await db.query.authUsers.findFirst({
    where: eq(schema.authUsers.email, 'demo@billr.app'),
  })

  if (existing) {
    console.log('Demo user already exists — nothing to do.')
    console.log('  auth_users.id:', existing.id)
    process.exit(0)
  }

  console.log('Creating demo user...')

  // ── 2. auth_users (Better Auth's own table) ────────────────────
  await db.insert(schema.authUsers).values({
    id:            USER_ID,
    email:         'demo@billr.app',
    name:          'Demo User',
    emailVerified: true,
  })
  console.log('  ✓ auth_users')

  // ── 3. accounts (credential entry with scrypt hash) ────────────
  //
  // better-auth sign-up stores: accountId = createdUser.id, NOT the email.
  // better-auth sign-in lookup: finds user by email → loads accounts by
  //   userId → finds account where providerId === "credential" → verifies
  //   password with verifyPassword(account.password, input).
  //
  // Hash format (from @better-auth/utils/password.node.mjs):
  //   salt = randomBytes(16).toString("hex")   → 32-char hex
  //   key  = scrypt(password, salt, 64, ...)   → 128-char hex
  //   stored as: "${salt}:${key}"
  //
  const hashed = await hashPassword('demo123456')
  await db.insert(schema.accounts).values({
    id:         'acc_demo_001',
    accountId:  USER_ID,           // matches what better-auth sign-up sets
    providerId: 'credential',
    userId:     USER_ID,
    password:   hashed,
  })
  console.log('  ✓ accounts  (hash prefix:', hashed.slice(0, 20) + '...)')

  // ── 4. users (app profile table) ──────────────────────────────
  await db.insert(schema.users).values({
    id:            USER_ID,
    email:         'demo@billr.app',
    name:          'Demo User',
    businessName:  'Demo Freelancer',
    mushakEnabled: true,
    vatRate:       '15.00',
  })
  console.log('  ✓ users (profile)')

  // ── 5. Clients, invoices and line items ────────────────────────
  // Imported here because lib/db reads DATABASE_URL on load.
  const { resetDemoData } = await import('../lib/demo-data')
  await resetDemoData(USER_ID)
  console.log('  ✓ sample clients and invoices')
  console.log('')
  console.log('Done! Demo account ready:')
  console.log('  Email:    demo@billr.app')
  console.log('  Password: demo123456')
}

main().catch(err => {
  console.error('Failed:', err)
  process.exit(1)
})
