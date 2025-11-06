import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()

  // Skip middleware for static files and non-API routes
  if (
    req.nextUrl.pathname.startsWith('/_next') ||
    req.nextUrl.pathname.startsWith('/api/auth') ||
    !req.nextUrl.pathname.startsWith('/api')
  ) {
    return res
  }

  // Handle Replicache API routes - add auth headers
  if (req.nextUrl.pathname.startsWith('/api/replicache-')) {
    const supabase = createMiddlewareClient({ req, res })

    // This will refresh the session if expired
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (session?.access_token) {
      // Add the auth token to the request headers
      const requestHeaders = new Headers(req.headers)
      requestHeaders.set('authorization', `Bearer ${session.access_token}`)

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      })
    }
  }

  return res
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - /api/auth (auth routes that don't need middleware)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/auth).*)',
  ],
}