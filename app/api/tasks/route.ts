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
} from '../../../lib/api/middleware'
import { getTaskQueueService } from '../../../lib/queue/task-queue.service'
import { TaskType, TaskPriority, TaskFilter } from '../../../lib/queue/types'

// Validation schemas
const CreateTaskSchema = z.object({
  type: z.nativeEnum(TaskType),
  priority: z.nativeEnum(TaskPriority).optional().default(TaskPriority.NORMAL),
  data: z.object({
    userId: z.string(),
    sessionId: z.string(),
    requestId: z.string(),
    maxRetries: z.number().min(0).max(10).optional().default(3),
    timeout: z.number().min(1000).max(900000).optional().default(300000), // 1s to 15min
    metadata: z.record(z.any()).optional(),
  }).and(
    z.discriminatedUnion('type', [
      z.object({
        type: z.literal('upload_processing'),
        fileId: z.string(),
        fileUrl: z.string(),
        fileType: z.enum(['person_photo', 'product_image']),
        originalMetadata: z.object({
          filename: z.string(),
          contentType: z.string(),
          size: z.number(),
          width: z.number().optional(),
          height: z.number().optional(),
        }),
      }),
      z.object({
        type: z.literal('content_moderation'),
        fileId: z.string(),
        fileType: z.enum(['person_photo', 'product_image']),
        skipCache: z.boolean().optional().default(false),
      }),
      z.object({
        type: z.literal('image_preprocessing'),
        personPhotoId: z.string(),
        productImageId: z.string(),
      }),
      z.object({
        type: z.literal('vton_processing'),
        personPhotoId: z.string(),
        productImageId: z.string(),
        preprocessedDataId: z.string(),
        model: z.string(),
        parameters: z.record(z.any()),
      }),
      z.object({
        type: z.literal('nano_banana_processing'),
        vtonResultId: z.string(),
        editingPrompt: z.string(),
        parameters: z.record(z.any()),
      }),
      z.object({
        type: z.literal('watermark_processing'),
        imageId: z.string(),
        watermarkType: z.enum(['visible', 'invisible', 'both']),
        parameters: z.record(z.any()),
      }),
      z.object({
        type: z.literal('cleanup'),
        targetType: z.enum(['file', 'task', 'session']),
        targetIds: z.array(z.string()),
        cleanupType: z.enum(['soft', 'hard']),
      }),
    ]).transform((data) => data as any) // Type assertion for discriminated union
  ),
})

const GetTasksSchema = z.object({
  type: z.nativeEnum(TaskType).optional(),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled', 'retry']).optional(),
  userId: z.string().optional(),
  sessionId: z.string().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
  offset: z.coerce.number().min(0).optional().default(0),
  createdAfter: z.string().datetime().optional(),
  createdBefore: z.string().datetime().optional(),
})

// POST /api/tasks - Create a new task
const createTask = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 100, windowMs: 60 * 60 * 1000 }), // 100 per hour
  withAuth(),
  withValidation(CreateTaskSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof CreateTaskSchema>) => {
  const { type, priority, data } = validatedData
  
  try {
    const taskQueue = getTaskQueueService()
    
    // Ensure the task belongs to the authenticated user
    if (data.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Cannot create task for another user',
        403
      )
    }
    
    const taskId = await taskQueue.addTask(type, data, priority)
    
    return createSuccessResponse({
      taskId,
      type,
      status: 'pending',
      priority,
      createdAt: new Date().toISOString(),
      streamUrl: `/api/tasks/${taskId}/stream`,
    }, 201)
  } catch (error) {
    console.error('Task creation failed:', error)
    return createErrorResponse(
      'TASK_CREATION_FAILED',
      'Failed to create task',
      500
    )
  }
})

// GET /api/tasks - Get tasks with filtering
const getTasks = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 200, windowMs: 60 * 60 * 1000 }), // 200 per hour
  withAuth(),
  withValidation(GetTasksSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof GetTasksSchema>) => {
  const { limit, offset, createdAfter, createdBefore, ...filterData } = validatedData
  
  try {
    const taskQueue = getTaskQueueService()
    
    const filter: TaskFilter = {
      ...filterData,
      userId: req.user!.id, // Only show tasks for authenticated user
      createdAfter: createdAfter ? new Date(createdAfter) : undefined,
      createdBefore: createdBefore ? new Date(createdBefore) : undefined,
    }
    
    const tasks = await taskQueue.getTasks(filter, limit, offset)
    
    // Transform tasks for API response
    const transformedTasks = tasks.map(task => ({
      id: task.id,
      type: task.type,
      status: task.status,
      priority: task.priority,
      progress: task.progress,
      error: task.error,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      startedAt: task.startedAt?.toISOString(),
      completedAt: task.completedAt?.toISOString(),
      streamUrl: `/api/tasks/${task.id}/stream`,
    }))
    
    return createSuccessResponse({
      tasks: transformedTasks,
      total: tasks.length,
      limit,
      offset,
      hasMore: tasks.length === limit, // Simple hasMore logic
    })
  } catch (error) {
    console.error('Failed to get tasks:', error)
    return createErrorResponse(
      'TASKS_FETCH_FAILED',
      'Failed to fetch tasks',
      500
    )
  }
})

export { createTask as POST, getTasks as GET }