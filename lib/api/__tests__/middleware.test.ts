/**
 * Comprehensive unit tests for API middleware functions
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  withValidation,
  withAuth,
  withRateLimit,
  withCors,
  withSecurityHeaders,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
  AuthenticatedRequest
} from '../middleware'
import { DeviceIdentificationService } from '../device-identification'
import { errorHandler } from '../error-handling'

// Mock external dependencies
jest.mock('../database', () => ({
  prisma: {
    user: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      create: jest.fn()
    },
    device: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    deviceSession: {
      create: jest.fn()
    },
    rateLimitLog: {
      deleteMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn()
    }
  }
}))

jest.mock('../device-identification')
jest.mock('../error-handling')

// Helper to create mock NextRequest
function createMockRequest(options: {
  method?: string
  url?: string
  headers?: Record<string, string>
  body?: any
}): NextRequest {
  const { method = 'POST', url = 'http://localhost:3000/api/test', headers = {}, body } = options

  const request = {
    method,
    url,
    nextUrl: new URL(url),
    headers: new Headers(headers),
    json: jest.fn().mockResolvedValue(body || {}),
    clone: jest.fn().mockReturnThis()
  } as unknown as NextRequest

  return request
}

// Helper to create mock handler
function createMockHandler(response?: any) {
  return jest.fn().mockResolvedValue(response || NextResponse.json({ success: true }))
}

describe('API Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('withValidation', () => {
    const schema = z.object({
      name: z.string().min(1),
      age: z.number().min(0)
    })

    it('should validate POST request body successfully', async () => {
      const handler = createMockHandler()
      const middleware = withValidation(schema)(handler)
      
      const request = createMockRequest({
        body: { name: 'John', age: 25 }
      })

      await middleware(request)

      expect(handler).toHaveBeenCalledWith(request, { name: 'John', age: 25 })
    })

    it('should validate GET request query parameters', async () => {
      const handler = createMockHandler()
      const middleware = withValidation(schema)(handler)
      
      const request = createMockRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/test?name=John&age=25'
      })

      await middleware(request)

      expect(handler).toHaveBeenCalledWith(request, { name: 'John', age: '25' })
    })

    it('should return validation error for invalid data', async () => {
      const handler = createMockHandler()
      const middleware = withValidation(schema)(handler)
      
      const request = createMockRequest({
        body: { name: '', age: -5 }
      })

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('VALIDATION_ERROR')
      expect(handler).not.toHaveBeenCalled()
    })

    it('should handle invalid JSON in request body', async () => {
      const handler = createMockHandler()
      const middleware = withValidation(schema)(handler)
      
      const request = createMockRequest({})
      request.json = jest.fn().mockRejectedValue(new Error('Invalid JSON'))

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('INVALID_JSON')
      expect(handler).not.toHaveBeenCalled()
    })
  })

  describe('withAuth', () => {
    const { prisma } = require('../database')

    it('should authenticate user with valid device ID', async () => {
      const mockUser = {
        id: 'user1',
        deviceId: 'device123',
        isBlocked: false,
        ipAddress: '192.168.1.1',
        lastUsedAt: new Date()
      }

      prisma.user.upsert.mockResolvedValue(mockUser)

      const handler = createMockHandler()
      const middleware = withAuth()(handler)
      
      const request = createMockRequest({
        headers: {
          'x-device-id': 'device123',
          'x-forwarded-for': '192.168.1.1'
        }
      })

      await middleware(request)

      expect(prisma.user.upsert).toHaveBeenCalledWith({
        where: { deviceId: 'device123' },
        update: {
          ipAddress: '192.168.1.1',
          lastUsedAt: expect.any(Date)
        },
        create: {
          deviceId: 'device123',
          ipAddress: '192.168.1.1',
          dailyUsageCount: 0,
          lastUsedAt: expect.any(Date)
        }
      })

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          user: {
            id: 'user1',
            deviceId: 'device123',
            isBlocked: false
          }
        })
      )
    })

    it('should return error for missing device ID', async () => {
      const handler = createMockHandler()
      const middleware = withAuth()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('MISSING_DEVICE_ID')
      expect(handler).not.toHaveBeenCalled()
    })

    it('should return error for blocked user', async () => {
      const mockUser = {
        id: 'user1',
        deviceId: 'device123',
        isBlocked: true,
        ipAddress: '192.168.1.1',
        lastUsedAt: new Date()
      }

      prisma.user.upsert.mockResolvedValue(mockUser)

      const handler = createMockHandler()
      const middleware = withAuth()(handler)
      
      const request = createMockRequest({
        headers: { 'x-device-id': 'device123' }
      })

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('IP_BLOCKED')
      expect(handler).not.toHaveBeenCalled()
    })
  })

  describe('withRateLimit', () => {
    const { prisma } = require('../database')

    beforeEach(() => {
      prisma.rateLimitLog.deleteMany.mockResolvedValue({ count: 0 })
      prisma.rateLimitLog.create.mockResolvedValue({})
    })

    it('should allow request within rate limit', async () => {
      prisma.rateLimitLog.count.mockResolvedValue(5)

      const handler = createMockHandler()
      const middleware = withRateLimit({
        maxRequests: 10,
        windowMs: 60000
      })(handler)
      
      const request = createMockRequest({
        headers: { 'x-device-id': 'device123' }
      })

      await middleware(request)

      expect(prisma.rateLimitLog.count).toHaveBeenCalled()
      expect(prisma.rateLimitLog.create).toHaveBeenCalled()
      expect(handler).toHaveBeenCalled()
    })

    it('should reject request exceeding rate limit', async () => {
      prisma.rateLimitLog.count.mockResolvedValue(10)

      const handler = createMockHandler()
      const middleware = withRateLimit({
        maxRequests: 10,
        windowMs: 60000
      })(handler)
      
      const request = createMockRequest({
        headers: { 'x-device-id': 'device123' }
      })

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('USAGE_LIMIT_EXCEEDED')
      expect(handler).not.toHaveBeenCalled()
    })

    it('should use custom key generator', async () => {
      prisma.rateLimitLog.count.mockResolvedValue(0)

      const handler = createMockHandler()
      const customKeyGenerator = jest.fn().mockReturnValue('custom-key')
      const middleware = withRateLimit({
        maxRequests: 10,
        windowMs: 60000,
        keyGenerator: customKeyGenerator
      })(handler)
      
      const request = createMockRequest({})

      await middleware(request)

      expect(customKeyGenerator).toHaveBeenCalledWith(request)
      expect(prisma.rateLimitLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            identifier: 'custom-key'
          })
        })
      )
    })
  })

  describe('withCors', () => {
    it('should handle preflight OPTIONS request', async () => {
      const handler = createMockHandler()
      const middleware = withCors()(handler)
      
      const request = createMockRequest({
        method: 'OPTIONS',
        headers: {
          'origin': 'https://example.com'
        }
      })

      const response = await middleware(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
      expect(response.headers.get('Access-Control-Allow-Methods')).toContain('GET')
      expect(response.headers.get('Access-Control-Allow-Headers')).toContain('Content-Type')
      expect(handler).not.toHaveBeenCalled()
    })

    it('should add CORS headers to response', async () => {
      const mockResponse = NextResponse.json({ data: 'test' })
      const handler = createMockHandler(mockResponse)
      const middleware = withCors()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)

      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
      expect(handler).toHaveBeenCalled()
    })

    it('should handle specific origin allowlist', async () => {
      const handler = createMockHandler()
      const middleware = withCors({
        origin: ['https://example.com', 'https://test.com']
      })(handler)
      
      const request = createMockRequest({
        headers: {
          'origin': 'https://example.com'
        }
      })

      const response = await middleware(request)

      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://example.com')
    })

    it('should not set origin for unauthorized origins', async () => {
      const handler = createMockHandler()
      const middleware = withCors({
        origin: ['https://example.com']
      })(handler)
      
      const request = createMockRequest({
        headers: {
          'origin': 'https://malicious.com'
        }
      })

      const response = await middleware(request)

      expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
    })
  })

  describe('withSecurityHeaders', () => {
    it('should add security headers to response', async () => {
      const mockResponse = NextResponse.json({ data: 'test' })
      const handler = createMockHandler(mockResponse)
      const middleware = withSecurityHeaders()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)

      expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
      expect(response.headers.get('X-Frame-Options')).toBe('DENY')
      expect(response.headers.get('X-XSS-Protection')).toBe('1; mode=block')
      expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
      expect(response.headers.get('Content-Security-Policy')).toContain('default-src')
    })
  })

  describe('withErrorHandler', () => {
    it('should handle successful requests', async () => {
      const mockResponse = NextResponse.json({ success: true })
      const handler = createMockHandler(mockResponse)
      const middleware = withErrorHandler()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)

      expect(response).toBe(mockResponse)
      expect(handler).toHaveBeenCalled()
    })

    it('should handle Zod validation errors', async () => {
      const handler = jest.fn().mockRejectedValue(
        new z.ZodError([
          {
            code: 'invalid_type',
            expected: 'string',
            received: 'number',
            path: ['name'],
            message: 'Expected string, received number'
          }
        ])
      )
      const middleware = withErrorHandler()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('VALIDATION_ERROR')
    })

    it('should handle generic errors with known patterns', async () => {
      const handler = jest.fn().mockRejectedValue(new Error('Resource not found'))
      const middleware = withErrorHandler()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('NOT_FOUND')
      expect(response.status).toBe(404)
    })

    it('should handle unknown errors', async () => {
      const handler = jest.fn().mockRejectedValue(new Error('Unknown error'))
      const middleware = withErrorHandler()(handler)
      
      const request = createMockRequest({})

      const response = await middleware(request)
      const responseData = await response.json()

      expect(responseData.success).toBe(false)
      expect(responseData.error.code).toBe('SYSTEM_UNAVAILABLE')
      expect(response.status).toBe(500)
    })
  })

  describe('compose', () => {
    it('should compose multiple middlewares correctly', async () => {
      const finalResponse = NextResponse.json({ data: 'final' })
      const handler = createMockHandler(finalResponse)
      
      // Mock middleware functions
      const middleware1 = jest.fn().mockImplementation((h) => h)
      const middleware2 = jest.fn().mockImplementation((h) => h)
      const middleware3 = jest.fn().mockImplementation((h) => h)
      
      const composedMiddleware = compose(
        middleware1,
        middleware2,
        middleware3
      )(handler)

      const request = createMockRequest({})
      const response = await composedMiddleware(request)

      expect(middleware1).toHaveBeenCalled()
      expect(middleware2).toHaveBeenCalled()
      expect(middleware3).toHaveBeenCalled()
      expect(response).toBe(finalResponse)
    })
  })

  describe('Response helpers', () => {
    describe('createSuccessResponse', () => {
      it('should create successful response with data', () => {
        const data = { message: 'Success' }
        const response = createSuccessResponse(data)

        expect(response.status).toBe(200)
      })

      it('should create successful response with custom status', () => {
        const data = { message: 'Created' }
        const response = createSuccessResponse(data, 201)

        expect(response.status).toBe(201)
      })
    })

    describe('createErrorResponse', () => {
      it('should create error response with default status', () => {
        const response = createErrorResponse('VALIDATION_ERROR', 'Invalid data')

        expect(response.status).toBe(400)
      })

      it('should create error response with custom status', () => {
        const response = createErrorResponse('CUSTOM_ERROR', 'Custom message', 422)

        expect(response.status).toBe(422)
      })

      it('should include error details', () => {
        const details = { field: 'name', issue: 'required' }
        const response = createErrorResponse('VALIDATION_ERROR', 'Invalid', 400, details)

        expect(response.status).toBe(400)
      })
    })
  })

  describe('Integration tests', () => {
    it('should handle complete request flow with all middlewares', async () => {
      const { prisma } = require('../database')
      
      // Mock database responses
      prisma.user.upsert.mockResolvedValue({
        id: 'user1',
        deviceId: 'device123',
        isBlocked: false,
        ipAddress: '192.168.1.1'
      })
      prisma.rateLimitLog.deleteMany.mockResolvedValue({ count: 0 })
      prisma.rateLimitLog.count.mockResolvedValue(0)
      prisma.rateLimitLog.create.mockResolvedValue({})

      const schema = z.object({
        name: z.string(),
        email: z.string().email()
      })

      const finalHandler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true, data: 'processed' })
      )

      const composedMiddleware = compose(
        withErrorHandler(),
        withSecurityHeaders(),
        withCors(),
        withRateLimit({ maxRequests: 10, windowMs: 60000 }),
        withAuth(),
        withValidation(schema)
      )(finalHandler)

      const request = createMockRequest({
        headers: {
          'x-device-id': 'device123',
          'x-forwarded-for': '192.168.1.1',
          'content-type': 'application/json'
        },
        body: {
          name: 'John Doe',
          email: 'john@example.com'
        }
      })

      const response = await composedMiddleware(request)

      // Check that all middleware layers were applied
      expect(prisma.user.upsert).toHaveBeenCalled() // Auth
      expect(prisma.rateLimitLog.count).toHaveBeenCalled() // Rate limit
      expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff') // Security
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*') // CORS
      
      // Check that final handler was called with validated data
      expect(finalHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          user: expect.objectContaining({
            id: 'user1',
            deviceId: 'device123'
          })
        }),
        {
          name: 'John Doe',
          email: 'john@example.com'
        }
      )
    })
  })
})