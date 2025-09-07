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
} from '../../../../lib/api/middleware'
import { getPerformanceCollector } from '../../../../services/monitoring/api-performance-collector'

const GetPerformanceSchema = z.object({
  type: z.enum(['summary', 'endpoint', 'raw']).optional().default('summary'),
  endpoint: z.string().optional(),
  method: z.string().optional(),
  timeWindow: z.enum(['hour', 'day', 'week']).optional().default('day'),
  limit: z.number().min(1).max(10000).optional().default(1000),
})

const RecordMetricSchema = z.object({
  endpoint: z.string().min(1, 'Endpoint is required'),
  method: z.string().min(1, 'Method is required'),
  statusCode: z.number().min(100).max(599),
  responseTimeMs: z.number().min(0),
  error: z.string().optional(),
  userAgent: z.string().optional(),
  userId: z.string().optional(),
  deviceId: z.string().optional(),
  requestSize: z.number().optional(),
  responseSize: z.number().optional(),
  metadata: z.record(z.any()).optional(),
})

// GET /api/monitoring/performance - Get performance metrics
const getPerformanceMetrics = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 100, windowMs: 60 * 1000 }), // 100 per minute
  withValidation(GetPerformanceSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof GetPerformanceSchema>) => {
  const { type, endpoint, method, timeWindow, limit } = validatedData
  
  try {
    const collector = getPerformanceCollector()
    
    switch (type) {
      case 'summary': {
        const summary = await collector.getPerformanceSummary(timeWindow)
        return createSuccessResponse({
          type: 'summary',
          timeWindow,
          data: summary,
          timestamp: new Date().toISOString(),
        })
      }

      case 'endpoint': {
        if (!endpoint) {
          return createErrorResponse(
            'MISSING_ENDPOINT',
            'Endpoint parameter is required for endpoint-specific metrics',
            400
          )
        }

        const stats = await collector.getEndpointStats(endpoint, method, timeWindow)
        
        if (!stats) {
          return createSuccessResponse({
            type: 'endpoint',
            endpoint,
            method,
            timeWindow,
            data: null,
            message: 'No data found for the specified endpoint and time window',
            timestamp: new Date().toISOString(),
          })
        }

        return createSuccessResponse({
          type: 'endpoint',
          endpoint,
          method,
          timeWindow,
          data: stats,
          timestamp: new Date().toISOString(),
        })
      }

      case 'raw': {
        const rawMetrics = await collector.getRawMetrics(endpoint, method, timeWindow, limit)
        return createSuccessResponse({
          type: 'raw',
          endpoint,
          method,
          timeWindow,
          limit,
          count: rawMetrics.length,
          data: rawMetrics,
          timestamp: new Date().toISOString(),
        })
      }

      default:
        return createErrorResponse(
          'INVALID_TYPE',
          'Type must be one of: summary, endpoint, raw',
          400
        )
    }
  } catch (error) {
    console.error('Failed to get performance metrics:', error)
    return createErrorResponse(
      'PERFORMANCE_METRICS_FAILED',
      'Failed to retrieve performance metrics',
      500
    )
  }
})

// POST /api/monitoring/performance - Record performance metric
const recordPerformanceMetric = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 10000, windowMs: 60 * 1000 }), // High limit for internal metrics
  withValidation(RecordMetricSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof RecordMetricSchema>) => {
  try {
    const collector = getPerformanceCollector()
    
    await collector.recordAPICall({
      ...validatedData,
      userAgent: validatedData.userAgent || req.headers.get('user-agent') || undefined,
    })

    return createSuccessResponse({
      recorded: true,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to record performance metric:', error)
    return createErrorResponse(
      'RECORD_METRIC_FAILED',
      'Failed to record performance metric',
      500
    )
  }
})

export { getPerformanceMetrics as GET, recordPerformanceMetric as POST }