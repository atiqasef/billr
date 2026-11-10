import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

// neon-http (HTTP) driver — no interactive Drizzle transactions.
// Use `sql` for single-statement atomic writes when needed.
const sql = neon(process.env.DATABASE_URL!)
export const db = drizzle(sql, { schema })
export { sql }
