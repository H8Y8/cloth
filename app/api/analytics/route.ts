import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  withValidation,
  withRateLimit,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
} from '../../../lib/api/middleware'
import { getUserAnalytics } from '../../../services/analytics/user-behavior-analytics'

// Validation schemas
const TrackEventSchema = z.object({
  deviceId: z.string().min(1, 'Device ID is required'),
  sessionId: z.string().min(1, 'Session ID is required'),
  event: z.string().min(1, 'Event name is required'),
  category: z.enum(['upload', 'processing', 'editing', 'sharing', 'error', 'navigation']),
  properties: z.record(z.any()).optional(),
  userAgent: z.string().optional(),
  referer: z.string().optional(),
})

const GetMetricsSchema = z.object({
  timeWindow: z.enum(['hour', 'day', 'week', 'month']).optional().default('day'),
})

const GetHistorySchema = z.object({
  deviceId: z.string().optional(),
  sessionId: z.string().optional(),
  category: z.enum(['upload', 'processing', 'editing', 'sharing', 'error', 'navigation']).optional(),
  limit: z.number().min(1).max(1000).optional().default(100),
})

// POST /api/analytics - Track user event
const trackEvent = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 1000, windowMs: 60 * 1000 }), // 1000 per minute for analytics
  withValidation(TrackEventSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof TrackEventSchema>) => {
  try {
    const analytics = getUserAnalytics()
    
    await analytics.trackEvent({
      ...validatedData,
      ipAddress: req.ip || req.headers.get('x-forwarded-for') || 'unknown',
    })

    return createSuccessResponse({ 
      tracked: true,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to track analytics event:', error)
    return createErrorResponse(
      'ANALYTICS_TRACK_FAILED',
      'Failed to track analytics event',
      500
    )
  }
})

// GET /api/analytics - Get analytics metrics and data
const getAnalytics = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 60, windowMs: 60 * 1000 }) // 60 per minute
)(async (req: NextRequest) => {
  const url = new URL(req.url)
  const type = url.searchParams.get('type') || 'metrics'
  
  try {
    const analytics = getUserAnalytics()

    switch (type) {
      case 'metrics': {
        // Validate and parse query parameters for metrics
        const result = GetMetricsSchema.safeParse({
          timeWindow: url.searchParams.get('timeWindow'),
        })
        
        if (!result.success) {
          return createErrorResponse(
            'INVALID_PARAMETERS',
            'Invalid query parameters',
            400,
            result.error.errors
          )
        }

        const metrics = await analytics.getMetrics(result.data.timeWindow)
        return createSuccessResponse({
          type: 'metrics',
          timeWindow: result.data.timeWindow,
          data: metrics,
          timestamp: new Date().toISOString(),
        })
      }

      case 'history': {
        // Validate and parse query parameters for history
        const result = GetHistorySchema.safeParse({
          deviceId: url.searchParams.get('deviceId'),
          sessionId: url.searchParams.get('sessionId'),
          category: url.searchParams.get('category'),
          limit: url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!) : undefined,
        })
        
        if (!result.success) {
          return createErrorResponse(
            'INVALID_PARAMETERS',
            'Invalid query parameters',
            400,
            result.error.errors
          )
        }

        const { deviceId, sessionId, category, limit } = result.data
        const history = await analytics.getEventHistory(deviceId, sessionId, category, limit)
        
        return createSuccessResponse({
          type: 'history',
          filters: { deviceId, sessionId, category, limit },
          data: history,
          timestamp: new Date().toISOString(),
        })
      }

      default:
        return createErrorResponse(
          'INVALID_TYPE',
          'Type must be one of: metrics, history',
          400
        )
    }
  } catch (error) {
    console.error('Failed to get analytics data:', error)
    return createErrorResponse(
      'ANALYTICS_GET_FAILED',
      'Failed to retrieve analytics data',
      500
    )
  }
})

export { trackEvent as POST, getAnalytics as GET }