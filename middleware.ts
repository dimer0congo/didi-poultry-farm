import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'

const publicPaths = ['/login', '/register', '/api/auth/login', '/api/auth/register']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public paths
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Allow static files
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon')) {
    return NextResponse.next()
  }

  const token = request.cookies.get('auth-token')?.value

  if (!token) {
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  const payload = await verifyToken(token)

  if (!payload) {
    const loginUrl = new URL('/login', request.url)
    const response = NextResponse.redirect(loginUrl)
    response.cookies.delete('auth-token')
    return response
  }

  // Role Based Access Control
  const role = payload.role
  const isApi = pathname.startsWith('/api')

  if (role === 'WORKER') {
    const restrictedForWorker = ['/sales', '/finance', '/settings', '/reports', '/api/sales', '/api/finance', '/api/settings', '/api/reports']
    if (restrictedForWorker.some((p) => pathname.startsWith(p))) {
      if (isApi) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  if (role === 'ACCOUNTANT') {
    const restrictedForAccountant = ['/flocks', '/eggs', '/feed', '/health', '/api/flocks', '/api/eggs', '/api/feed', '/api/health']
    if (restrictedForAccountant.some((p) => pathname.startsWith(p))) {
      if (isApi) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  // Inject user info into headers for server components
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-user-id', payload.userId)
  requestHeaders.set('x-user-role', payload.role)
  requestHeaders.set('x-user-farm', payload.farmId ?? '')
  requestHeaders.set('x-user-name', payload.name)

  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
