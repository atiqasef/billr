const DEMO_USER_ID = 'user_demo_001'
const DEMO_EMAIL   = 'demo@billr.app'

export function isDemoUser(user: { id: string; email: string }): boolean {
  return user.id === DEMO_USER_ID || user.email === DEMO_EMAIL
}
