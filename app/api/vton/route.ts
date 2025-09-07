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
import { VTONModel, VTONQuality } from '../../../services/vton-engine/types'

// Validation schema
const StartVTONSchema = z.object({
  personImageId: z.string().min(1, 'Person image ID is required'),
  garmentImageId: z.string().min(1, 'Garment image ID is required'),
  preprocessingResultId: z.string().min(1, 'Preprocessing result ID is required'),
  sessionId: z.string().min(1, 'Session ID is required'),
  priority: z.nativeEnum(TaskPriority).optional().default(TaskPriority.NORMAL),
  options: z.object({
    model: z.nativeEnum(VTONModel).optional().default(VTONModel.OUTFIT_ANYONE_V1),
    quality: z.nativeEnum(VTONQuality).optional().default(VTONQuality.BALANCED),
    outputResolution: z.object({
      width: z.number().min(256).max(2048).optional().default(768),
      height: z.number().min(256).max(2048).optional().default(1024),
    }).optional(),
    preserveFaceDetails: z.boolean().optional().default(true),
    blendingStrength: z.number().min(0).max(1).optional().default(0.8),
    generateMultipleVariants: z.boolean().optional().default(false),
    variantCount: z.number().min(1).max(5).optional().default(1),
    seed: z.number().optional(),
    guidanceScale: z.number().min(1).max(20).optional().default(7.5),
    inferenceSteps: z.number().min(10).max(100).optional().default(50),
    enableSafetyFilter: z.boolean().optional().default(true),
  }).optional().default({}),
  metadata: z.record(z.any()).optional(),
})

// POST /api/vton - Start VTON processing
const startVTONProcessing = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 10, windowMs: 60 * 60 * 1000 }), // 10 per hour per user
  withAuth(),
  withValidation(StartVTONSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof StartVTONSchema>) => {
  const { 
    personImageId,
    garmentImageId, 
    preprocessingResultId,
    sessionId, 
    priority,
    options,
    metadata 
  } = validatedData
  
  try {
    // Basic validation - check if preprocessing task exists and completed
    // In a real implementation, we'd validate the preprocessing result exists
    // and contains the required data for VTON processing

    // Check for existing processing tasks for same inputs
    const taskQueue = getTaskQueueService()
    const existingTasks = await taskQueue.getTasks({
      userId: req.user!.id,
      status: TaskStatus.PROCESSING,
      type: TaskType.VTON_PROCESSING,
    }, 10)

    const isDuplicate = existingTasks.some(task => {
      const taskData = task.data as any
      return taskData.personImageId === personImageId && 
             taskData.garmentImageId === garmentImageId &&
             taskData.preprocessingResultId === preprocessingResultId
    })

    if (isDuplicate) {
      return createErrorResponse(
        'DUPLICATE_REQUEST',
        'VTON processing is already in progress for these images',
        409
      )
    }

    // Validate model availability (in production, check if Docker containers are running)
    const selectedModel = options.model || VTONModel.OUTFIT_ANYONE_V1
    const availableModels = [VTONModel.OUTFIT_ANYONE_V1, VTONModel.OUTFIT_ANYONE_V2]
    
    if (!availableModels.includes(selectedModel)) {
      return createErrorResponse(
        'MODEL_UNAVAILABLE',
        `Model ${selectedModel} is not currently available`,
        400
      )
    }

    // Check resource availability (mock check)
    const resourcesAvailable = Math.random() > 0.1 // 90% chance of resources being available
    if (!resourcesAvailable) {
      return createErrorResponse(
        'RESOURCES_UNAVAILABLE',
        'GPU resources are currently busy. Please try again later.',
        503
      )
    }

    // Create VTON processing task
    const taskData = {
      userId: req.user!.id,
      sessionId,
      requestId: `vton_${Date.now()}`,
      priority,
      maxRetries: 2,
      timeout: 600000, // 10 minutes
      
      // VTON specific data
      personImageId,
      garmentImageId,
      preprocessingResultId,
      options: {
        model: selectedModel,
        quality: options.quality || VTONQuality.BALANCED,
        outputResolution: options.outputResolution || { width: 768, height: 1024 },
        preserveFaceDetails: options.preserveFaceDetails ?? true,
        blendingStrength: options.blendingStrength || 0.8,
        generateMultipleVariants: options.generateMultipleVariants || false,
        variantCount: options.variantCount || 1,
        seed: options.seed,
        guidanceScale: options.guidanceScale || 7.5,
        inferenceSteps: options.inferenceSteps || 50,
        enableSafetyFilter: options.enableSafetyFilter ?? true,
      },
      
      metadata: {
        ...metadata,
        model: selectedModel,
        quality: options.quality,
        estimatedProcessingTime: getEstimatedProcessingTime(selectedModel, options.quality),
      },
    }

    const taskId = await taskQueue.addTask(TaskType.VTON_PROCESSING, taskData, priority)

    // Calculate estimated completion time
    const estimatedTimeMs = getEstimatedProcessingTime(selectedModel, options.quality)
    const estimatedCompletionTime = new Date(Date.now() + estimatedTimeMs)

    return createSuccessResponse({
      taskId,
      status: 'pending',
      personImageId,
      garmentImageId,
      preprocessingResultId,
      sessionId,
      priority,
      model: selectedModel,
      quality: options.quality,
      estimatedTimeMs,
      estimatedCompletionTime: estimatedCompletionTime.toISOString(),
      streamUrl: `/api/tasks/${taskId}/stream`,
      statusUrl: `/api/tasks/${taskId}`,
      options: taskData.options,
      createdAt: new Date().toISOString(),
    }, 201)
  } catch (error) {
    console.error('Failed to start VTON processing:', error)
    return createErrorResponse(
      'VTON_START_FAILED',
      'Failed to start VTON processing',
      500
    )
  }
})

function getEstimatedProcessingTime(model: VTONModel, quality?: VTONQuality): number {
  // Base processing times by model (in milliseconds)
  const baseTimes = {
    [VTONModel.OUTFIT_ANYONE_V1]: 45000,   // 45 seconds
    [VTONModel.OUTFIT_ANYONE_V2]: 60000,   // 1 minute
    [VTONModel.TRY_ON_DIFFUSION]: 90000,   // 1.5 minutes
    [VTONModel.VITON_HD]: 120000,          // 2 minutes
    [VTONModel.CUSTOM]: 75000,             // 1.25 minutes
  }

  // Quality multipliers
  const qualityMultipliers = {
    [VTONQuality.FAST]: 0.6,
    [VTONQuality.BALANCED]: 1.0,
    [VTONQuality.HIGH]: 1.8,
    [VTONQuality.ULTRA]: 3.0,
  }

  const baseTime = baseTimes[model] || 60000
  const multiplier = qualityMultipliers[quality || VTONQuality.BALANCED] || 1.0
  
  return Math.round(baseTime * multiplier)
}

export { startVTONProcessing as POST }