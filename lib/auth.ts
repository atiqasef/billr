import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from './db'
import * as schema from './db/schema'

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user:         schema.authUsers,
      session:      schema.sessions,
      account:      schema.accounts,
      verification: schema.verifications,
    },
  }),
  emailAndPassword: {
    enabled:         true,
    requireEmailVerification: false, // Skip in v1 — no email verify flow
  },
  session: {
    expiresIn:   60 * 60 * 24 * 30, // 30 days
    cookieCache: {
      enabled: true,
      maxAge:  60 * 5,               // 5 min client-side cache
    },
  },
  trustedOrigins: [
    process.env.NEXT_PUBLIC_APP_URL!,
    'https://billr-woad.vercel.app',
    'https://billr.vercel.app',
    'http://localhost:3000',
  ],
})

export type Session = typeof auth.$Infer.Session