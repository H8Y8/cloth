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
import { EditingCategory } from '../../../services/nano-banana-api/types'

// Validation schema for Nano Banana processing
const StartNanoBananaSchema = z.object({
  vtonResultId: z.string().min(1, 'VTON result ID is required'),
  vtonTaskId: z.string().min(1, 'VTON task ID is required'),
  sessionId: z.string().min(1, 'Session ID is required'),
  priority: z.nativeEnum(TaskPriority).optional().default(TaskPriority.NORMAL),
  
  // Editing configuration
  editingConfig: z.object({
    // Template-based editing
    templateId: z.string().optional(),
    templateParameters: z.record(z.any()).optional(),
    
    // Custom editing instructions
    editingInstructions: z.string().optional(),
    customInstructions: z.array(z.string()).optional(),
    
    // Enhancement options
    enhancementLevel: z.enum(['subtle', 'moderate', 'aggressive']).optional().default('moderate'),
    preserveFaceConsistency: z.boolean().optional().default(true),
    optimizeLighting: z.boolean().optional().default(true),
    enhanceFabricTexture: z.boolean().optional().default(true),
    colorCorrection: z.boolean().optional().default(true),
    
    // Generation parameters
    temperature: z.number().min(0).max(2).optional().default(0.3),
    topP: z.number().min(0).max(1).optional().default(0.9),
    maxTokens: z.number().min(100).max(4000).optional().default(2000),
    seed: z.number().optional(),
  }),
  
  // Cost and quality constraints
  maxCost: z.number().min(0).max(10).optional().default(2.0),
  targetQualityScore: z.number().min(0).max(10).optional(),
  
  metadata: z.record(z.any()).optional(),
}).refine(
  (data) => data.editingConfig.templateId || data.editingConfig.editingInstructions,
  {
    message: "Either templateId or editingInstructions must be provided",
    path: ["editingConfig"],
  }
)

// POST /api/nano-banana - Start Nano Banana processing
const startNanoBananaProcessing = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 20, windowMs: 60 * 60 * 1000 }), // 20 per hour per user
  withAuth(),
  withValidation(StartNanoBananaSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof StartNanoBananaSchema>) => {
  const {
    vtonResultId,
    vtonTaskId,
    sessionId,
    priority,
    editingConfig,
    maxCost,
    targetQualityScore,
    metadata
  } = validatedData
  
  try {
    // Check for existing processing tasks
    const taskQueue = getTaskQueueService()
    const existingTasks = await taskQueue.getTasks({
      userId: req.user!.id,
      status: TaskStatus.PROCESSING,
      type: TaskType.NANO_BANANA_PROCESSING,
    }, 10)

    const isDuplicate = existingTasks.some(task => {
      const taskData = task.data as any
      return taskData.vtonResultId === vtonResultId &&
             taskData.vtonTaskId === vtonTaskId
    })

    if (isDuplicate) {
      return createErrorResponse(
        'DUPLICATE_REQUEST',
        'Nano Banana processing is already in progress for this VTON result',
        409
      )
    }

    // Validate VTON result exists (mock validation)
    const vtonResultExists = Math.random() > 0.05 // 95% chance of existing
    if (!vtonResultExists) {
      return createErrorResponse(
        'VTON_RESULT_NOT_FOUND',
        `VTON result not found: ${vtonResultId}`,
        404
      )
    }

    // Check API availability (mock check)
    const apiAvailable = Math.random() > 0.1 // 90% chance of being available
    if (!apiAvailable) {
      return createErrorResponse(
        'API_UNAVAILABLE',
        'Nano Banana API is currently unavailable. Please try again later.',
        503
      )
    }

    // Create Nano Banana processing task
    const taskData = {
      userId: req.user!.id,
      sessionId,
      requestId: `nano_banana_${Date.now()}`,
      priority,
      maxRetries: 2,
      timeout: 120000, // 2 minutes
      
      // Nano Banana specific data
      vtonResultId,
      editingPrompt: Array.isArray(editingConfig.customInstructions) 
        ? editingConfig.customInstructions.join(' ') 
        : editingConfig.customInstructions || `Enhance the virtual try-on result using ${editingConfig.templateId || 'standard'} template`,
      parameters: {
        enhancementLevel: editingConfig.enhancementLevel,
        preserveFaceConsistency: editingConfig.preserveFaceConsistency,
        optimizeLighting: editingConfig.optimizeLighting,
        enhanceFabricTexture: editingConfig.enhanceFabricTexture,
        colorCorrection: editingConfig.colorCorrection,
        temperature: editingConfig.temperature,
        topP: editingConfig.topP,
        maxTokens: editingConfig.maxTokens,
        seed: editingConfig.seed,
      },
      
      // Additional data (not part of interface but needed for processing)
      vtonTaskId,
      
      // Template or custom editing
      templateId: editingConfig.templateId,
      templateParameters: editingConfig.templateParameters,
      editingInstructions: editingConfig.editingInstructions,
      customInstructions: editingConfig.customInstructions,
      
      // Processing options
      options: {
        enhancementLevel: editingConfig.enhancementLevel,
        preserveFaceConsistency: editingConfig.preserveFaceConsistency,
        optimizeLighting: editingConfig.optimizeLighting,
        enhanceFabricTexture: editingConfig.enhanceFabricTexture,
        colorCorrection: editingConfig.colorCorrection,
        temperature: editingConfig.temperature,
        topP: editingConfig.topP,
        maxTokens: editingConfig.maxTokens,
        seed: editingConfig.seed,
      },
      
      // Constraints
      maxCost,
      targetQualityScore,
      
      // Reference data (would be fetched from VTON result in production)
      originalPersonImageId: `person_${vtonResultId}`,
      originalGarmentImageId: `garment_${vtonResultId}`,
      originalVTONMetrics: {
        lpips: 0.22 + Math.random() * 0.1,
        ssim: 0.72 + Math.random() * 0.15,
        arcface: 0.48 + Math.random() * 0.2
      },
      
      metadata: {
        ...metadata,
        enhancementLevel: editingConfig.enhancementLevel,
        templateUsed: editingConfig.templateId,
        estimatedProcessingTime: getEstimatedProcessingTime(editingConfig),
      },
    }

    const taskId = await taskQueue.addTask(TaskType.NANO_BANANA_PROCESSING, taskData, priority)

    // Calculate estimated completion time
    const estimatedTimeMs = getEstimatedProcessingTime(editingConfig)
    const estimatedCompletionTime = new Date(Date.now() + estimatedTimeMs)

    return createSuccessResponse({
      taskId,
      status: 'pending',
      vtonResultId,
      vtonTaskId,
      sessionId,
      priority,
      editingConfig: {
        enhancementLevel: editingConfig.enhancementLevel,
        templateUsed: editingConfig.templateId,
        hasCustomInstructions: Boolean(editingConfig.customInstructions?.length),
      },
      constraints: {
        maxCost,
        targetQualityScore,
      },
      estimatedTimeMs,
      estimatedCompletionTime: estimatedCompletionTime.toISOString(),
      streamUrl: `/api/tasks/${taskId}/stream`,
      statusUrl: `/api/tasks/${taskId}`,
      createdAt: new Date().toISOString(),
    }, 201)
    
  } catch (error) {
    console.error('Failed to start Nano Banana processing:', error)
    return createErrorResponse(
      'NANO_BANANA_START_FAILED',
      'Failed to start Nano Banana processing',
      500
    )
  }
})

// GET /api/nano-banana/templates - Get available templates
const getTemplates = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest) => {
  try {
    const url = new URL(req.url)
    const category = url.searchParams.get('category') as EditingCategory | null
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const popular = url.searchParams.get('popular') === 'true'
    const highRated = url.searchParams.get('high_rated') === 'true'
    
    // Mock template data - in production would use PromptTemplateManager
    const mockTemplates = [
      {
        id: 'lighting-natural',
        name: 'Natural Lighting Enhancement',
        category: EditingCategory.LIGHTING,
        description: 'Enhance lighting to appear more natural and balanced',
        usageCount: 1250,
        averageScore: 8.4,
        parameters: [
          {
            name: 'lighting_areas',
            type: 'select',
            required: true,
            defaultValue: 'overall',
            options: ['overall', 'garment_only', 'face_and_garment', 'background'],
            description: 'Areas to apply lighting enhancement'
          }
        ],
        previewImage: '/templates/lighting-natural-preview.jpg'
      },
      {
        id: 'face-preservation-premium',
        name: 'Premium Face Preservation',
        category: EditingCategory.FACE_PRESERVATION,
        description: 'Advanced face consistency preservation with enhanced quality',
        usageCount: 2100,
        averageScore: 9.1,
        parameters: [
          {
            name: 'quality_level',
            type: 'select',
            required: false,
            defaultValue: 'premium',
            options: ['standard', 'premium', 'ultra'],
            description: 'Quality enhancement level'
          }
        ],
        previewImage: '/templates/face-preservation-preview.jpg'
      },
      {
        id: 'fabric-realism-advanced',
        name: 'Advanced Fabric Realism',
        category: EditingCategory.FABRIC_ENHANCEMENT,
        description: 'Enhanced fabric texture with material-specific optimization',
        usageCount: 890,
        averageScore: 8.7,
        parameters: [
          {
            name: 'garment_type',
            type: 'select',
            required: true,
            options: ['shirt', 'blouse', 'dress', 'jacket', 'sweater'],
            description: 'Type of garment'
          },
          {
            name: 'fabric_material',
            type: 'select',
            required: true,
            options: ['cotton', 'silk', 'wool', 'polyester', 'linen'],
            description: 'Fabric material type'
          }
        ],
        previewImage: '/templates/fabric-realism-preview.jpg'
      },
      {
        id: 'color-correction',
        name: 'Color Matching Enhancement',
        category: EditingCategory.COLOR_CORRECTION,
        description: 'Correct colors and improve color harmony',
        usageCount: 1450,
        averageScore: 8.2,
        parameters: [
          {
            name: 'color_aspects',
            type: 'select',
            required: true,
            defaultValue: 'garment_colors',
            options: ['garment_colors', 'overall_harmony', 'white_balance'],
            description: 'Aspects of color to correct'
          }
        ],
        previewImage: '/templates/color-correction-preview.jpg'
      }
    ]

    let filteredTemplates = mockTemplates

    // Apply category filter
    if (category) {
      filteredTemplates = filteredTemplates.filter(t => t.category === category)
    }

    // Apply sorting
    if (popular) {
      filteredTemplates.sort((a, b) => b.usageCount - a.usageCount)
    } else if (highRated) {
      filteredTemplates.sort((a, b) => b.averageScore - a.averageScore)
    }

    // Apply limit
    filteredTemplates = filteredTemplates.slice(0, limit)

    return createSuccessResponse({
      templates: filteredTemplates,
      totalCount: mockTemplates.length,
      filteredCount: filteredTemplates.length,
      filters: {
        category,
        popular,
        highRated,
        limit
      }
    })

  } catch (error) {
    console.error('Failed to get templates:', error)
    return createErrorResponse(
      'TEMPLATES_FETCH_FAILED',
      'Failed to retrieve templates',
      500
    )
  }
})

// POST /api/nano-banana/estimate - Estimate processing cost
const estimateCost = compose(
  withErrorHandler(),
  withCors(),
  withAuth(),
  withValidation(StartNanoBananaSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof StartNanoBananaSchema>) => {
  try {
    const { editingConfig } = validatedData
    
    // Mock cost estimation
    let baseCost = 0.15 // Base cost
    
    // Adjust based on enhancement level
    const levelMultipliers = {
      subtle: 0.8,
      moderate: 1.0,
      aggressive: 1.5
    }
    baseCost *= levelMultipliers[editingConfig.enhancementLevel || 'moderate']
    
    // Adjust for options
    if (editingConfig.optimizeLighting) baseCost += 0.05
    if (editingConfig.enhanceFabricTexture) baseCost += 0.08
    if (editingConfig.colorCorrection) baseCost += 0.06
    
    // Custom instructions add cost
    if (editingConfig.customInstructions?.length) {
      baseCost += editingConfig.customInstructions.length * 0.02
    }
    
    // Token usage estimation
    const estimatedTokens = (editingConfig.maxTokens || 2000) * 0.8 // 80% of max typically used
    const tokenCost = estimatedTokens * 0.001 // $0.001 per token
    
    const totalCost = baseCost + tokenCost
    const estimatedTime = getEstimatedProcessingTime(editingConfig)
    
    return createSuccessResponse({
      costEstimate: {
        baseCost,
        tokenCost,
        totalCost,
        currency: 'USD'
      },
      processingEstimate: {
        estimatedTimeMs: estimatedTime,
        estimatedTokens,
        complexityScore: editingConfig.enhancementLevel === 'aggressive' ? 0.9 : 
                        editingConfig.enhancementLevel === 'moderate' ? 0.6 : 0.3
      },
      breakdown: {
        enhancementLevel: {
          level: editingConfig.enhancementLevel,
          multiplier: levelMultipliers[editingConfig.enhancementLevel || 'moderate']
        },
        features: {
          lightingOptimization: editingConfig.optimizeLighting ? 0.05 : 0,
          fabricEnhancement: editingConfig.enhanceFabricTexture ? 0.08 : 0,
          colorCorrection: editingConfig.colorCorrection ? 0.06 : 0,
        },
        customInstructions: editingConfig.customInstructions?.length || 0
      }
    })

  } catch (error) {
    console.error('Failed to estimate cost:', error)
    return createErrorResponse(
      'COST_ESTIMATION_FAILED',
      'Failed to estimate processing cost',
      500
    )
  }
})

function getEstimatedProcessingTime(editingConfig: any): number {
  // Base processing time
  let baseTime = 25000 // 25 seconds

  // Adjust based on enhancement level
  const levelMultipliers = {
    subtle: 0.7,
    moderate: 1.0,
    aggressive: 1.8
  }
  
  const level = editingConfig.enhancementLevel || 'moderate'
  baseTime *= levelMultipliers[level as keyof typeof levelMultipliers]
  
  // Add time for additional features
  if (editingConfig.optimizeLighting) baseTime += 5000
  if (editingConfig.enhanceFabricTexture) baseTime += 8000
  if (editingConfig.colorCorrection) baseTime += 6000
  
  // Custom instructions add processing time
  if (editingConfig.customInstructions?.length) {
    baseTime += editingConfig.customInstructions.length * 2000
  }
  
  // Template compilation is faster than custom instructions
  if (editingConfig.templateId && !editingConfig.customInstructions?.length) {
    baseTime *= 0.9
  }
  
  return Math.round(baseTime)
}

export { 
  startNanoBananaProcessing as POST,
  getTemplates as GET
}

// Additional routes for cost estimation
export const dynamic = 'force-dynamic'

// Handle cost estimation on different endpoint
export async function PUT(req: NextRequest) {
  return estimateCost(req)
}