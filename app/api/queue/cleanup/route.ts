import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  withAuth,
  withValidation,
  withRateLimit,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
  AuthenticatedRequest,
} from '../../../../lib/api/middleware'
import { getTaskQueueService } from '../../../../lib/queue/task-queue.service'

const CleanupSchema = z.object({
  olderThanHours: z.number().min(1).max(168).optional().default(24), // 1 hour to 1 week
  dryRun: z.boolean().optional().default(false),
})

// POST /api/queue/cleanup - Clean up old tasks
const cleanupTasks = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 10, windowMs: 60 * 60 * 1000 }), // 10 per hour
  withAuth(), // Only admin users can trigger cleanup
  withValidation(CleanupSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof CleanupSchema>) => {
  const { olderThanHours, dryRun } = validatedData
  
  try {
    const taskQueue = getTaskQueueService()
    
    if (dryRun) {
      // For dry run, we'll count how many tasks would be cleaned up
      const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)
      
      // Get all completed/failed tasks older than cutoff
      const tasksToCleanup = await taskQueue.getTasks({
        createdBefore: cutoffTime,
      }, 1000) // Get up to 1000 tasks for counting
      
      const eligibleTasks = tasksToCleanup.filter(task => 
        task.status === 'completed' || task.status === 'failed'
      )
      
      return createSuccessResponse({
        dryRun: true,
        eligibleForCleanup: eligibleTasks.length,
        cutoffTime: cutoffTime.toISOString(),
        olderThanHours,
        message: `Would clean up ${eligibleTasks.length} tasks older than ${olderThanHours} hours`
      })
    } else {
      // Actually perform cleanup
      const cleanedCount = await taskQueue.cleanup(olderThanHours)
      
      return createSuccessResponse({
        dryRun: false,
        cleanedUp: cleanedCount,
        olderThanHours,
        completedAt: new Date().toISOString(),
        message: `Successfully cleaned up ${cleanedCount} old tasks`
      })
    }
  } catch (error) {
    console.error('Queue cleanup failed:', error)
    return createErrorResponse(
      'CLEANUP_FAILED',
      'Failed to clean up old tasks',
      500
    )
  }
})

export { cleanupTasks as POST }