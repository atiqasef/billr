import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'

export default async function LoginLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  // Already logged in — go to dashboard
  if (session) redirect('/dashboard')

  return <>{children}</>
}