import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import jwt from 'jsonwebtoken'
import { prisma } from '../database'
import { ERROR_CODES, ERROR_MESSAGES } from '../constants'

// Types for middleware
export interface ApiError {
  code: string
  message: string
  details?: unknown
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: ApiError
  timestamp: string
}

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    id: string
    deviceId: string
    isBlocked: boolean
  }
}

// Error response helper
export function createErrorResponse(
  code: string,
  message?: string,
  status: number = 400,
  details?: unknown
): NextResponse {
  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message: message || ERROR_MESSAGES[code] || 'An error occurred',
      details,
    },
    timestamp: new Date().toISOString(),
  }

  return NextResponse.json(response, { status })
}

// Success response helper
export function createSuccessResponse<T>(
  data: T,
  status: number = 200
): NextResponse {
  const response: ApiResponse<T> = {
    success: true,
    data,
    timestamp: new Date().toISOString(),
  }

  return NextResponse.json(response, { status })
}

// Validation middleware
export function withValidation<T>(schema: z.ZodSchema<T>) {
  return (handler: (req: NextRequest, validatedData: T) => Promise<NextResponse>) => {
    return async (req: NextRequest): Promise<NextResponse> => {
      try {
        let data: unknown

        if (req.method === 'GET') {
          // Parse URL search params for GET requests
          const url = new URL(req.url)
          const params: Record<string, string> = {}
          url.searchParams.forEach((value, key) => {
            params[key] = value
          })
          data = params
        } else {
          // Parse JSON body for other requests
          try {
            data = await req.json()
          } catch {
            return createErrorResponse(
              'INVALID_JSON',
              'Invalid JSON in request body',
              400
            )
          }
        }

        const validationResult = schema.safeParse(data)
        
        if (!validationResult.success) {
          return createErrorResponse(
            'VALIDATION_ERROR',
            'Invalid request data',
            400,
            validationResult.error.errors
          )
        }

        return await handler(req, validationResult.data)
      } catch (error) {
        console.error('Validation middleware error:', error)
        return createErrorResponse(
          ERROR_CODES.SYSTEM_UNAVAILABLE,
          'Internal server error',
          500
        )
      }
    }
  }
}

// Authentication middleware
export function withAuth() {
  return (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return async (req: NextRequest): Promise<NextResponse> => {
      try {
        // Get device ID from header or create anonymous user
        const deviceId = req.headers.get('x-device-id')
        const ipAddress = req.headers.get('x-forwarded-for') || 
                         req.headers.get('x-real-ip') || 
                         '127.0.0.1'

        if (!deviceId) {
          return createErrorResponse(
            'MISSING_DEVICE_ID',
            'Device ID is required',
            401
          )
        }

        // Find or create user
        const user = await prisma.user.upsert({
          where: { deviceId },
          update: {
            ipAddress,
            lastUsedAt: new Date(),
          },
          create: {
            deviceId,
            ipAddress,
            dailyUsageCount: 0,
            lastUsedAt: new Date(),
          },
        })

        // Check if user is blocked
        if (user.isBlocked) {
          return createErrorResponse(
            ERROR_CODES.IP_BLOCKED,
            'Access temporarily blocked',
            403
          )
        }

        // Attach user to request
        const authenticatedReq = req as AuthenticatedRequest
        authenticatedReq.user = {
          id: user.id,
          deviceId: user.deviceId,
          isBlocked: user.isBlocked,
        }

        return await handler(authenticatedReq)
      } catch (error) {
        console.error('Auth middleware error:', error)
        return createErrorResponse(
          ERROR_CODES.SYSTEM_UNAVAILABLE,
          'Authentication failed',
          500
        )
      }
    }
  }
}

// Rate limiting middleware
export function withRateLimit(options: {
  maxRequests: number
  windowMs: number
  keyGenerator?: (req: NextRequest) => string
}) {
  return (handler: (req: NextRequest) => Promise<NextResponse>) => {
    return async (req: NextRequest): Promise<NextResponse> => {
      try {
        const key = options.keyGenerator 
          ? options.keyGenerator(req)
          : req.headers.get('x-device-id') || req.headers.get('x-forwarded-for') || '127.0.0.1'

        const now = Date.now()
        const windowStart = now - options.windowMs

        // Clean up old rate limit logs and count current requests
        const [, currentCount] = await Promise.all([
          prisma.rateLimitLog.deleteMany({
            where: {
              identifier: key,
              windowEnd: { lt: new Date(windowStart) },
            },
          }),
          prisma.rateLimitLog.count({
            where: {
              identifier: key,
              windowStart: { gte: new Date(windowStart) },
            },
          }),
        ])

        if (currentCount >= options.maxRequests) {
          return createErrorResponse(
            ERROR_CODES.USAGE_LIMIT_EXCEEDED,
            'Rate limit exceeded',
            429
          )
        }

        // Create rate limit log
        await prisma.rateLimitLog.create({
          data: {
            identifier: key,
            action: `${req.method} ${req.nextUrl.pathname}`,
            windowStart: new Date(now),
            windowEnd: new Date(now + options.windowMs),
          },
        })

        return await handler(req)
      } catch (error) {
        console.error('Rate limit middleware error:', error)
        return createErrorResponse(
          ERROR_CODES.SYSTEM_UNAVAILABLE,
          'Rate limiting failed',
          500
        )
      }
    }
  }
}

// CORS middleware
export function withCors(options?: {
  origin?: string | string[]
  methods?: string[]
  allowedHeaders?: string[]
  credentials?: boolean
}) {
  const defaultOptions = {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Device-ID',
      'X-Requested-With',
    ],
    credentials: false,
  }

  const corsOptions = { ...defaultOptions, ...options }

  return (handler: (req: NextRequest) => Promise<NextResponse>) => {
    return async (req: NextRequest): Promise<NextResponse> => {
      // Handle preflight requests
      if (req.method === 'OPTIONS') {
        const response = new NextResponse(null, { status: 200 })
        
        if (Array.isArray(corsOptions.origin)) {
          const origin = req.headers.get('origin')
          if (origin && corsOptions.origin.includes(origin)) {
            response.headers.set('Access-Control-Allow-Origin', origin)
          }
        } else {
          response.headers.set('Access-Control-Allow-Origin', corsOptions.origin)
        }
        
        response.headers.set('Access-Control-Allow-Methods', corsOptions.methods.join(', '))
        response.headers.set('Access-Control-Allow-Headers', corsOptions.allowedHeaders.join(', '))
        
        if (corsOptions.credentials) {
          response.headers.set('Access-Control-Allow-Credentials', 'true')
        }
        
        return response
      }

      const response = await handler(req)

      // Add CORS headers to response
      if (Array.isArray(corsOptions.origin)) {
        const origin = req.headers.get('origin')
        if (origin && corsOptions.origin.includes(origin)) {
          response.headers.set('Access-Control-Allow-Origin', origin)
        }
      } else {
        response.headers.set('Access-Control-Allow-Origin', corsOptions.origin)
      }

      if (corsOptions.credentials) {
        response.headers.set('Access-Control-Allow-Credentials', 'true')
      }

      return response
    }
  }
}

// Security headers middleware
export function withSecurityHeaders() {
  return (handler: (req: NextRequest) => Promise<NextResponse>) => {
    return async (req: NextRequest): Promise<NextResponse> => {
      const response = await handler(req)

      // Add security headers
      response.headers.set('X-Content-Type-Options', 'nosniff')
      response.headers.set('X-Frame-Options', 'DENY')
      response.headers.set('X-XSS-Protection', '1; mode=block')
      response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
      response.headers.set(
        'Content-Security-Policy',
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'"
      )

      return response
    }
  }
}

// Error handling middleware
export function withErrorHandler() {
  return (handler: (req: NextRequest) => Promise<NextResponse>) => {
    return async (req: NextRequest): Promise<NextResponse> => {
      try {
        return await handler(req)
      } catch (error) {
        console.error('API Error:', error)

        if (error instanceof z.ZodError) {
          return createErrorResponse(
            'VALIDATION_ERROR',
            'Invalid request data',
            400,
            error.errors
          )
        }

        if (error instanceof Error) {
          // Check for known error types
          if (error.message.includes('not found')) {
            return createErrorResponse(
              'NOT_FOUND',
              'Resource not found',
              404
            )
          }

          if (error.message.includes('duplicate') || error.message.includes('unique')) {
            return createErrorResponse(
              'DUPLICATE_RESOURCE',
              'Resource already exists',
              409
            )
          }

          if (error.message.includes('permission') || error.message.includes('access')) {
            return createErrorResponse(
              'FORBIDDEN',
              'Access denied',
              403
            )
          }
        }

        return createErrorResponse(
          ERROR_CODES.SYSTEM_UNAVAILABLE,
          'Internal server error',
          500
        )
      }
    }
  }
}

// Compose multiple middlewares
export function compose(...middlewares: Array<(handler: any) => any>) {
  return middlewares.reduce((acc, middleware) => middleware(acc))
}