import { NextRequest } from 'next/server'
import {
  withAuth,
  withRateLimit,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
  AuthenticatedRequest,
} from '../../../../lib/api/middleware'
import { getTaskQueueService } from '../../../../lib/queue/task-queue.service'
import { checkRedisHealth } from '../../../../lib/queue/redis.client'

// GET /api/queue/stats - Get queue statistics and health
const getQueueStats = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 100, windowMs: 60 * 60 * 1000 }), // 100 per hour
  withAuth() // Only admin users can access queue stats
)(async (req: AuthenticatedRequest) => {
  try {
    const taskQueue = getTaskQueueService()
    
    // Get queue statistics
    const [stats, redisHealth] = await Promise.all([
      taskQueue.getQueueStats(),
      checkRedisHealth()
    ])
    
    return createSuccessResponse({
      queue: {
        pending: stats.pending,
        processing: stats.processing,
        completed: stats.completed,
        failed: stats.failed,
        totalProcessingTime: stats.totalProcessingTime,
        averageProcessingTime: Math.round(stats.averageProcessingTime),
        throughput: Math.round(stats.throughput * 100) / 100, // Round to 2 decimals
      },
      system: {
        redisHealthy: redisHealth,
        timestamp: new Date().toISOString(),
      },
      performance: {
        averageProcessingTimeMs: Math.round(stats.averageProcessingTime),
        throughputPerMinute: Math.round(stats.throughput * 100) / 100,
        successRate: stats.completed + stats.failed > 0 
          ? Math.round((stats.completed / (stats.completed + stats.failed)) * 10000) / 100 // Percentage with 2 decimals
          : 100,
      }
    })
  } catch (error) {
    console.error('Failed to get queue stats:', error)
    return createErrorResponse(
      'QUEUE_STATS_FAILED',
      'Failed to fetch queue statistics',
      500
    )
  }
})

export { getQueueStats as GET }