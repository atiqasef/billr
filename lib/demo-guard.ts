import { isDemoUser } from './is-demo-user'

/** 403 response for the shared demo account, or null for everyone else. */
export function demoReadOnly(
  user: { id: string; email: string },
  message: string,
): Response | null {
  if (!isDemoUser(user)) return null
  return Response.json({ error: 'DEMO_READ_ONLY', message }, { status: 403 })
}
