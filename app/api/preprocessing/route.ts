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
import { TaskType, TaskPriority, TaskStatus } from '../../../lib/queue/types'
import { repositories } from '../../../lib/repositories'

// Validation schema
const StartPreprocessingSchema = z.object({
  personPhotoId: z.string().min(1, 'Person photo ID is required'),
  productImageId: z.string().min(1, 'Product image ID is required'),
  sessionId: z.string().min(1, 'Session ID is required'),
  priority: z.nativeEnum(TaskPriority).optional().default(TaskPriority.NORMAL),
  skipQualityCheck: z.boolean().optional().default(false),
  config: z.object({
    targetDimensions: z.object({
      width: z.number().min(256).max(2048).optional(),
      height: z.number().min(256).max(2048).optional(),
    }).optional(),
    compressionQuality: z.number().min(50).max(100).optional(),
    minQualityScore: z.number().min(0).max(100).optional(),
  }).optional(),
})

// POST /api/preprocessing - Start image preprocessing
const startPreprocessing = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 20, windowMs: 60 * 60 * 1000 }), // 20 per hour
  withAuth(),
  withValidation(StartPreprocessingSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof StartPreprocessingSchema>) => {
  const { 
    personPhotoId, 
    productImageId, 
    sessionId, 
    priority,
    skipQualityCheck,
    config 
  } = validatedData
  
  try {
    // Verify that both files exist and belong to the user
    const [personPhotoFile, productImageFile] = await Promise.all([
      repositories.files.findById(personPhotoId),
      repositories.files.findById(productImageId),
    ])

    if (!personPhotoFile || !productImageFile) {
      return createErrorResponse(
        'FILES_NOT_FOUND',
        'One or both image files not found',
        404
      )
    }

    // Check file ownership
    if (personPhotoFile.userId !== req.user!.id || productImageFile.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied to one or both files',
        403
      )
    }

    // Check file expiration
    const now = new Date()
    if (personPhotoFile.expiresAt < now || productImageFile.expiresAt < now) {
      return createErrorResponse(
        'FILES_EXPIRED',
        'One or both files have expired',
        410
      )
    }

    // Validate file types
    if (!personPhotoFile.mimeType.startsWith('image/') || 
        !productImageFile.mimeType.startsWith('image/')) {
      return createErrorResponse(
        'INVALID_FILE_TYPE',
        'Both files must be images',
        400
      )
    }

    // Check if files are already being processed
    const existingTasks = await getTaskQueueService().getTasks({
      userId: req.user!.id,
      status: TaskStatus.PROCESSING,
      type: TaskType.IMAGE_PREPROCESSING,
    }, 10)

    const isAlreadyProcessing = existingTasks.some(task => {
      const taskData = task.data as any
      return taskData.personPhotoId === personPhotoId && 
             taskData.productImageId === productImageId
    })

    if (isAlreadyProcessing) {
      return createErrorResponse(
        'ALREADY_PROCESSING',
        'These images are already being preprocessed',
        409
      )
    }

    // Create preprocessing task
    const taskQueue = getTaskQueueService()
    const taskData = {
      userId: req.user!.id,
      sessionId,
      requestId: `prep_${Date.now()}`,
      priority,
      maxRetries: 2,
      timeout: 300000, // 5 minutes
      
      // Specific to preprocessing task
      personPhotoId,
      productImageId,
      
      // Optional configuration
      config: {
        skipQualityCheck,
        ...config,
      },
      
      metadata: {
        personPhotoMetadata: {
          originalName: personPhotoFile.originalName,
          size: personPhotoFile.size,
          mimeType: personPhotoFile.mimeType,
        },
        productImageMetadata: {
          originalName: productImageFile.originalName,
          size: productImageFile.size,
          mimeType: productImageFile.mimeType,
        },
      },
    }

    const taskId = await taskQueue.addTask(TaskType.IMAGE_PREPROCESSING, taskData, priority)

    // Update file processing status
    await Promise.all([
      repositories.files.updateProcessingStatus(personPhotoId, 'PROCESSING'),
      repositories.files.updateProcessingStatus(productImageId, 'PROCESSING'),
    ])

    return createSuccessResponse({
      taskId,
      status: 'pending',
      personPhotoId,
      productImageId,
      sessionId,
      priority,
      estimatedTimeMs: 60000, // Estimate 1 minute for preprocessing
      streamUrl: `/api/tasks/${taskId}/stream`,
      statusUrl: `/api/tasks/${taskId}`,
      createdAt: new Date().toISOString(),
    }, 201)
  } catch (error) {
    console.error('Failed to start preprocessing:', error)
    return createErrorResponse(
      'PREPROCESSING_START_FAILED',
      'Failed to start image preprocessing',
      500
    )
  }
})

export { startPreprocessing as POST }