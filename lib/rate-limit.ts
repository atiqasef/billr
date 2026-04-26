// In-memory rate limiting — resets on cold start
// Acceptable at 0–50 users

const attempts = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(
  key:            string,
  maxRequests:    number,
  windowSeconds:  number
): boolean {  // returns true if LIMITED
  const now   = Date.now()
  const entry = attempts.get(key)

  if (!entry || now > entry.resetAt) {
    attempts.set(key, {
      count:   1,
      resetAt: now + windowSeconds * 1000,
    })
    return false  // not limited
  }

  if (entry.count >= maxRequests) return true  // limited

  entry.count++
  return false  // not limited
}