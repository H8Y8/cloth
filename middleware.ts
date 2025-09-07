import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  // Get pathname
  const { pathname } = request.nextUrl

  // Only apply middleware to API routes
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Skip middleware for health check
  if (pathname === '/api/health') {
    return NextResponse.next()
  }

  // Clone the request headers
  const requestHeaders = new Headers(request.headers)

  // Add request ID for tracing
  const requestId = crypto.randomUUID()
  requestHeaders.set('x-request-id', requestId)

  // Add forwarded IP for rate limiting
  const forwardedFor = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const ip = forwardedFor?.split(',')[0].trim() || realIp || request.ip || '127.0.0.1'
  requestHeaders.set('x-forwarded-for', ip)

  // Add timestamp
  requestHeaders.set('x-request-timestamp', Date.now().toString())

  // Create response with security headers
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })

  // Add CORS headers for API routes
  response.headers.set('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Device-ID, X-Requested-With')
  response.headers.set('Access-Control-Max-Age', '86400') // 24 hours

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  // Add request ID to response for debugging
  response.headers.set('x-request-id', requestId)

  // Add rate limiting headers
  const rateLimitRemaining = request.headers.get('x-ratelimit-remaining')
  const rateLimitReset = request.headers.get('x-ratelimit-reset')
  
  if (rateLimitRemaining) {
    response.headers.set('x-ratelimit-remaining', rateLimitRemaining)
  }
  
  if (rateLimitReset) {
    response.headers.set('x-ratelimit-reset', rateLimitReset)
  }

  return response
}

export const config = {
  matcher: [
    '/api/:path*',
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}