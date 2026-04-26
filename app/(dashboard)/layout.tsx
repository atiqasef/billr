import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { ensureUserProfile } from '@/lib/ensure-user-profile'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session) redirect('/login')

  // Ensure app user profile exists (idempotent)
  await ensureUserProfile(
    session.user.id,
    session.user.name,
    session.user.email
  )

  return <>{children}</>
}