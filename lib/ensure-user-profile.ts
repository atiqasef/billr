import { db } from './db'
import { users } from './db/schema'
import { eq } from 'drizzle-orm'

export async function ensureUserProfile(
  authUserId: string,
  name:        string,
  email:       string,
): Promise<void> {
  const existing = await db.query.users.findFirst({
    where: eq(users.id, authUserId),
  })

  if (existing) return  // Profile already exists

  await db.insert(users).values({
    id:    authUserId,
    name,
    email,
    // Payment fields are null until user fills them in
    // These are captured on first dashboard visit inline
    mushakEnabled: true,  // Default ON for BD users
    vatRate:       '15.00',
  })
}