import { getSession } from '@/lib/session'
import { db } from '@/lib/db'
import { users, authUsers } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { ensureUserProfile } from '@/lib/ensure-user-profile'
import { settingsFormSchema } from '@/lib/validations'

const DEMO_USER_ID = 'user_demo_001'
const DEMO_EMAIL   = 'demo@billr.app'

function isDemoUser(user: { id: string; email: string }): boolean {
  return user.id === DEMO_USER_ID || user.email === DEMO_EMAIL
}

function emptyToNull(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length > 0 ? trimmed : null
}

export async function GET() {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await ensureUserProfile(
    session.user.id,
    session.user.name,
    session.user.email,
  )

  const profile = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
  })

  if (!profile) {
    return Response.json({ error: 'Profile not found' }, { status: 404 })
  }

  return Response.json({
    settings: {
      name:          profile.name,
      businessName:  profile.businessName ?? '',
      address:       profile.address ?? '',
      taxBin:        profile.taxBin ?? '',
      payoneerEmail: profile.payoneerEmail ?? '',
      wiseHandle:    profile.wiseHandle ?? '',
      bkashNumber:   profile.bkashNumber ?? '',
    },
    readOnly: isDemoUser(session.user),
  })
}

export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (isDemoUser(session.user)) {
    return Response.json(
      {
        error:   'DEMO_READ_ONLY',
        message: 'Demo account settings are read-only.',
      },
      { status: 403 },
    )
  }

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return Response.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid JSON body' },
      { status: 400 },
    )
  }

  const parsed = settingsFormSchema.safeParse(rawBody)
  if (!parsed.success) {
    return Response.json(
      {
        error:   'VALIDATION_ERROR',
        message: 'Invalid settings data',
        issues:  parsed.error.issues.map(i => ({
          path:    i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 },
    )
  }

  await ensureUserProfile(
    session.user.id,
    session.user.name,
    session.user.email,
  )

  const data = parsed.data
  const name = data.name.trim()

  const [updated] = await db
    .update(users)
    .set({
      name,
      businessName:  emptyToNull(data.businessName),
      address:       emptyToNull(data.address),
      taxBin:        emptyToNull(data.taxBin),
      payoneerEmail: emptyToNull(data.payoneerEmail),
      wiseHandle:    emptyToNull(data.wiseHandle),
      bkashNumber:   emptyToNull(data.bkashNumber),
    })
    .where(eq(users.id, session.user.id))
    .returning()

  if (!updated) {
    return Response.json({ error: 'Profile not found' }, { status: 404 })
  }

  // Keep Better Auth display name in sync with profile name
  await db
    .update(authUsers)
    .set({ name, updatedAt: new Date() })
    .where(eq(authUsers.id, session.user.id))

  return Response.json({
    success: true,
    settings: {
      name:          updated.name,
      businessName:  updated.businessName ?? '',
      address:       updated.address ?? '',
      taxBin:        updated.taxBin ?? '',
      payoneerEmail: updated.payoneerEmail ?? '',
      wiseHandle:    updated.wiseHandle ?? '',
      bkashNumber:   updated.bkashNumber ?? '',
    },
  })
}
