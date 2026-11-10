import { NextRequest, NextResponse } from 'next/server'
import { auth } from './lib/auth'

// Matches /invoice/{id} but NOT /invoice/{id}/view or deeper
const PROTECTED_PATHS = [
  /^\/dashboard(\/|$)/,
  /^\/upgrade(\/|$)/,
  /^\/settings(\/|$)/,
  /^\/invoice\/[^/]+$/,
]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_PATHS.some(p => p.test(pathname))

  if (!isProtected) return NextResponse.next()

  const session = await auth.api.getSession({
    headers: request.headers,
  })

  if (!session) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('from', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|invoice/.*/view).*)',
  ],
}