import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { Database } from '@/types/database'

export async function middleware(request: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient<Database>({ req: request, res })

  // Refresh session if expired - required for Server Components
  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Protected routes that require authentication
  const protectedRoutes = ['/dashboard', '/api/protected']
  const isProtectedRoute = protectedRoutes.some(route =>
    request.nextUrl.pathname.startsWith(route)
  )

  // Admin routes that require higher permissions
  const adminRoutes = ['/dashboard/admin', '/api/admin']
  const isAdminRoute = adminRoutes.some(route =>
    request.nextUrl.pathname.startsWith(route)
  )

  // Member routes
  const memberRoutes = ['/dashboard/member']
  const isMemberRoute = memberRoutes.some(route =>
    request.nextUrl.pathname.startsWith(route)
  )

  if (!session && isProtectedRoute) {
    // Redirect to login page if accessing protected route without session
    const loginUrl = new URL('/sign-in', request.url)
    loginUrl.searchParams.set('redirectTo', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  // For authenticated users, check their role for admin routes
  if (session && isAdminRoute) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile || profile.role === 'MEMBER') {
      // Redirect members to their dashboard if they try to access admin routes
      return NextResponse.redirect(new URL('/dashboard/member', request.url))
    }
  }

  // Redirect admin users trying to access member routes
  if (session && isMemberRoute) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (profile && profile.role !== 'MEMBER') {
      return NextResponse.redirect(new URL('/dashboard/admin', request.url))
    }
  }

  // Handle API routes with authentication
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // Add user info to request headers for API routes
    if (session) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (profile) {
        res.headers.set('x-user-id', profile.id)
        res.headers.set('x-user-role', profile.role)
        res.headers.set('x-user-email', profile.email)
      }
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
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}