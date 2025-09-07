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

const CancelTaskSchema = z.object({
  reason: z.string().optional(),
})

// GET /api/tasks/[taskId] - Get task details
const getTask = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 500, windowMs: 60 * 60 * 1000 }), // 500 per hour
  withAuth()
)(async (req: AuthenticatedRequest, { params }: { params: { taskId: string } }) => {
  const { taskId } = params
  
  if (!taskId) {
    return createErrorResponse(
      'INVALID_TASK_ID',
      'Task ID is required',
      400
    )
  }
  
  try {
    const taskQueue = getTaskQueueService()
    const task = await taskQueue.getTask(taskId)
    
    if (!task) {
      return createErrorResponse(
        'TASK_NOT_FOUND',
        'Task not found',
        404
      )
    }
    
    // Check if user owns the task
    if (task.data.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied',
        403
      )
    }
    
    return createSuccessResponse({
      id: task.id,
      type: task.type,
      status: task.status,
      priority: task.priority,
      progress: task.progress,
      maxRetries: task.maxRetries,
      currentRetry: task.currentRetry,
      error: task.error,
      result: task.result,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      startedAt: task.startedAt?.toISOString(),
      completedAt: task.completedAt?.toISOString(),
      timeout: task.timeout,
      streamUrl: `/api/tasks/${task.id}/stream`,
      data: {
        ...task.data,
        // Remove sensitive data
        userId: undefined,
      },
    })
  } catch (error) {
    console.error('Failed to get task:', error)
    return createErrorResponse(
      'TASK_FETCH_FAILED',
      'Failed to fetch task details',
      500
    )
  }
})

// DELETE /api/tasks/[taskId] - Cancel task
const cancelTask = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 100, windowMs: 60 * 60 * 1000 }), // 100 per hour
  withAuth(),
  withValidation(CancelTaskSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof CancelTaskSchema>, { params }: { params: { taskId: string } }) => {
  const { taskId } = params
  const { reason } = validatedData
  
  if (!taskId) {
    return createErrorResponse(
      'INVALID_TASK_ID',
      'Task ID is required',
      400
    )
  }
  
  try {
    const taskQueue = getTaskQueueService()
    const task = await taskQueue.getTask(taskId)
    
    if (!task) {
      return createErrorResponse(
        'TASK_NOT_FOUND',
        'Task not found',
        404
      )
    }
    
    // Check if user owns the task
    if (task.data.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied',
        403
      )
    }
    
    const cancelled = await taskQueue.cancelTask(taskId)
    
    if (!cancelled) {
      return createErrorResponse(
        'TASK_NOT_CANCELLABLE',
        'Task cannot be cancelled (already completed or failed)',
        400
      )
    }
    
    return createSuccessResponse({
      taskId,
      status: 'cancelled',
      reason: reason || 'User requested cancellation',
      cancelledAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to cancel task:', error)
    return createErrorResponse(
      'TASK_CANCEL_FAILED',
      'Failed to cancel task',
      500
    )
  }
})

export { getTask as GET, cancelTask as DELETE }