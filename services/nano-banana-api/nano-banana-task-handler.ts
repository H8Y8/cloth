import { Task } from '../../lib/queue/types'
import { TaskHandler } from '../../lib/queue/task-worker'
import { getTaskQueueService } from '../../lib/queue/task-queue.service'
import {
  NanoBananaProcessingTaskData,
  NanoBananaRequest,
  NanoBananaResponse,
  NanoBananaConfig,
  EditingCategory,
  NanoBananaError,
} from './types'
import { NanoBananaAPIClient } from './nano-banana-client'
import { PromptTemplateManager } from './prompt-template-manager'

/**
 * Nano Banana Processing Task Handler
 * 
 * Handles semantic editing tasks using Google's Nano Banana API,
 * integrating with the task queue system for async processing.
 */
export class NanoBananaProcessingTaskHandler implements TaskHandler {
  private nanoBananaClient: NanoBananaAPIClient
  private templateManager: PromptTemplateManager
  private config: NanoBananaConfig

  constructor(config?: Partial<NanoBananaConfig>) {
    this.config = {
      apiKey: process.env.NANO_BANANA_API_KEY || '',
      baseUrl: process.env.NANO_BANANA_BASE_URL || 'https://api.nanobanan.dev/v1',
      model: process.env.NANO_BANANA_MODEL || 'gemini-2.5-flash',
      maxRetries: parseInt(process.env.NANO_BANANA_MAX_RETRIES || '3'),
      timeout: parseInt(process.env.NANO_BANANA_TIMEOUT || '30000'),
      rateLimitPerMinute: parseInt(process.env.NANO_BANANA_RATE_LIMIT || '60'),
      costTrackingEnabled: process.env.NANO_BANANA_COST_TRACKING !== 'false',
      ...config,
    }

    this.nanoBananaClient = new NanoBananaAPIClient(this.config)
    this.templateManager = new PromptTemplateManager()

    console.log('NanoBananaProcessingTaskHandler initialized with config:', {
      baseUrl: this.config.baseUrl,
      model: this.config.model,
      maxRetries: this.config.maxRetries,
      costTrackingEnabled: this.config.costTrackingEnabled
    })
  }

  async handle(task: Task): Promise<any> {
    const taskQueue = getTaskQueueService()
    const data = task.data as NanoBananaProcessingTaskData
    const startTime = Date.now()

    console.log(`Starting Nano Banana processing for task ${task.id}`)

    try {
      // Update progress: Starting processing
      await taskQueue.updateProgress(
        task.id,
        5,
        'initializing',
        'Initializing Nano Banana processing'
      )

      // Validate task data
      const validation = await this.validateTaskData(data)
      if (!validation.valid) {
        throw new Error(`Task data validation failed: ${validation.errors.join(', ')}`)
      }

      await taskQueue.updateProgress(
        task.id,
        15,
        'prompt_preparation',
        'Preparing editing prompt'
      )

      // Prepare Nano Banana request
      const nanoBananaRequest = await this.prepareNanoBananaRequest(data, task)

      await taskQueue.updateProgress(
        task.id,
        25,
        'template_compilation',
        'Compiling prompt template'
      )

      // Compile prompt if using template
      if (data.templateId) {
        const compiledPrompt = await this.templateManager.compilePrompt(
          data.templateId,
          data.templateParameters || {}
        )
        nanoBananaRequest.input.editingPrompt = compiledPrompt.prompt
      }

      await taskQueue.updateProgress(
        task.id,
        35,
        'cost_estimation',
        'Estimating processing cost'
      )

      // Cost estimation and validation
      const costEstimate = await this.nanoBananaClient.estimateCost(nanoBananaRequest)
      if (costEstimate.costEstimate > (data.maxCost || 2.0)) {
        throw new Error(`Estimated cost $${costEstimate.costEstimate.toFixed(2)} exceeds limit $${(data.maxCost || 2.0).toFixed(2)}`)
      }

      await taskQueue.updateProgress(
        task.id,
        45,
        'processing',
        'Processing image with Nano Banana API'
      )

      // Process with Nano Banana API
      const startProcessingTime = Date.now()
      const response = await this.nanoBananaClient.processImage(nanoBananaRequest)
      const processingDuration = Date.now() - startProcessingTime

      if (!response.success) {
        throw new Error(`Nano Banana processing failed: ${response.error?.message || 'Unknown error'}`)
      }

      await taskQueue.updateProgress(
        task.id,
        75,
        'post_processing',
        'Post-processing results'
      )

      // Post-process results
      const result = await this.postProcessResults(response, data, task)

      await taskQueue.updateProgress(
        task.id,
        90,
        'quality_assessment',
        'Assessing result quality'
      )

      // Quality assessment
      const qualityAssessment = await this.assessResultQuality(result, data)

      await taskQueue.updateProgress(
        task.id,
        95,
        'finalizing',
        'Finalizing processing results'
      )

      // Record template usage if template was used
      if (data.templateId && qualityAssessment.overallScore) {
        this.templateManager.recordTemplateUsage(
          data.templateId,
          qualityAssessment.overallScore
        )
      }

      // Prepare final result
      const finalResult = {
        success: true,
        enhancedImage: result.enhancedImage,
        qualityMetrics: qualityAssessment,
        editingApplied: result.editingApplied || [],
        processingMetrics: {
          totalProcessingTime: Date.now() - startTime,
          nanoBananaProcessingTime: processingDuration,
          tokensUsed: response.result?.processingMetrics.tokensUsed || 0,
          costIncurred: response.result?.processingMetrics.costEstimate || 0,
          modelVersion: this.config.model,
          templateUsed: data.templateId,
        },
        metadata: {
          taskId: task.id,
          userId: data.userId,
          sessionId: data.sessionId,
          requestId: data.requestId,
          processedAt: new Date(),
          enhancementLevel: data.options?.enhancementLevel || 'moderate',
          customInstructions: data.customInstructions,
        }
      }

      await taskQueue.updateProgress(
        task.id,
        100,
        'completed',
        'Nano Banana processing completed successfully'
      )

      console.log(`Nano Banana processing completed for task ${task.id} in ${Date.now() - startTime}ms`)
      return finalResult

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      console.error(`Nano Banana processing failed for task ${task.id}:`, error)

      // Update progress with error
      await taskQueue.updateProgress(
        task.id,
        -1,
        'error',
        `Processing failed: ${errorMessage}`
      )

      // Return error result
      return {
        success: false,
        error: {
          code: 'NANO_BANANA_PROCESSING_FAILED',
          message: errorMessage,
          retryable: this.isRetryableError(error),
          processingTime: Date.now() - startTime,
        },
        metadata: {
          taskId: task.id,
          userId: data.userId,
          sessionId: data.sessionId,
          processedAt: new Date(),
          failedAt: 'nano_banana_processing'
        }
      }
    }
  }

  // Private helper methods

  private async validateTaskData(data: NanoBananaProcessingTaskData): Promise<{
    valid: boolean
    errors: string[]
  }> {
    const errors: string[] = []

    // Basic required fields
    if (!data.vtonResultId) {
      errors.push('VTON result ID is required')
    }

    if (!data.userId) {
      errors.push('User ID is required')
    }

    if (!data.sessionId) {
      errors.push('Session ID is required')
    }

    // Editing instructions
    if (!data.editingInstructions && !data.templateId) {
      errors.push('Either editing instructions or template ID must be provided')
    }

    if (data.templateId) {
      const template = await this.templateManager.getTemplate(data.templateId)
      if (!template) {
        errors.push(`Template not found: ${data.templateId}`)
      }
    }

    // Validate options if provided
    if (data.options) {
      if (data.options.temperature !== undefined && (data.options.temperature < 0 || data.options.temperature > 2)) {
        errors.push('Temperature must be between 0 and 2')
      }

      if (data.options.topP !== undefined && (data.options.topP < 0 || data.options.topP > 1)) {
        errors.push('TopP must be between 0 and 1')
      }

      if (data.options.maxTokens !== undefined && (data.options.maxTokens < 100 || data.options.maxTokens > 4000)) {
        errors.push('MaxTokens must be between 100 and 4000')
      }
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  private async prepareNanoBananaRequest(data: NanoBananaProcessingTaskData, task: Task): Promise<NanoBananaRequest> {
    // Mock image data - in production, these would be fetched from storage
    const vtonResultImage = {
      imageId: data.vtonResultId,
      url: `${process.env.STORAGE_BASE_URL || 'https://storage.example.com'}/vton-results/${data.vtonResultId}`,
      metadata: {
        width: 1024,
        height: 1024,
        format: 'png',
        size: 2048000,
        checksum: `checksum_${data.vtonResultId}`
      }
    }

    const originalPersonImage = {
      imageId: data.originalPersonImageId || 'unknown',
      url: `${process.env.STORAGE_BASE_URL || 'https://storage.example.com'}/person-images/${data.originalPersonImageId || 'default'}`,
      metadata: {
        width: 1024,
        height: 1024,
        format: 'jpg',
        size: 1024000,
        checksum: `checksum_${data.originalPersonImageId || 'default'}`
      }
    }

    const garmentImage = {
      imageId: data.originalGarmentImageId || 'unknown',
      url: `${process.env.STORAGE_BASE_URL || 'https://storage.example.com'}/garment-images/${data.originalGarmentImageId || 'default'}`,
      metadata: {
        width: 1024,
        height: 1024,
        format: 'jpg',
        size: 1024000,
        checksum: `checksum_${data.originalGarmentImageId || 'default'}`
      }
    }

    // Determine editing prompt
    let editingPrompt = data.editingInstructions || ''
    if (data.templateId) {
      // Prompt will be compiled later in the main handler
      editingPrompt = `Using template: ${data.templateId}`
    }

    // Add custom instructions if provided
    if (data.customInstructions) {
      editingPrompt = `${editingPrompt}\n\nAdditional instructions: ${data.customInstructions.join('. ')}`
    }

    return {
      requestId: data.requestId,
      userId: data.userId,
      sessionId: data.sessionId,
      input: {
        originalImage: originalPersonImage,
        vtonResult: vtonResultImage,
        personImage: originalPersonImage,
        garmentImage: garmentImage,
        editingPrompt,
        context: {
          originalVTONMetrics: data.originalVTONMetrics,
          preservationAreas: this.generatePreservationAreas(data),
          enhancementTargets: this.generateEnhancementTargets(data),
          stylePreferences: this.generateStylePreferences(data)
        }
      },
      options: {
        enhancementLevel: data.options?.enhancementLevel || 'moderate',
        preserveFaceConsistency: data.options?.preserveFaceConsistency ?? true,
        optimizeLighting: data.options?.optimizeLighting ?? true,
        enhanceFabricTexture: data.options?.enhanceFabricTexture ?? true,
        colorCorrection: data.options?.colorCorrection ?? true,
        seedValue: data.options?.seed,
        temperature: data.options?.temperature || 0.3,
        topP: data.options?.topP || 0.9,
        maxTokens: data.options?.maxTokens || 2000,
        customInstructions: data.customInstructions
      },
      metadata: {
        taskId: task.id,
        priority: data.priority || 'normal',
        createdAt: task.createdAt,
        vtonTaskId: data.vtonTaskId,
        templateUsed: data.templateId,
        processingOptions: data.options
      }
    }
  }

  private generatePreservationAreas(data: NanoBananaProcessingTaskData): any[] {
    const areas = []

    // Always preserve face by default
    areas.push({
      type: 'face',
      importance: 0.95,
      description: 'Preserve facial features and expression exactly'
    })

    // Preserve skin tone
    areas.push({
      type: 'skin_tone',
      importance: 0.9,
      description: 'Maintain natural skin tone and lighting'
    })

    // Add custom preservation areas based on options
    if (data.options?.preserveFaceConsistency) {
      areas.push({
        type: 'background',
        importance: 0.7,
        description: 'Maintain background consistency'
      })
    }

    return areas
  }

  private generateEnhancementTargets(data: NanoBananaProcessingTaskData): any[] {
    const targets = []

    // Default enhancement targets
    if (data.options?.optimizeLighting ?? true) {
      targets.push({
        type: 'lighting',
        strength: 0.7,
        description: 'Optimize lighting and shadows'
      })
    }

    if (data.options?.enhanceFabricTexture ?? true) {
      targets.push({
        type: 'fabric_texture',
        strength: 0.6,
        description: 'Enhance fabric realism and texture'
      })
    }

    if (data.options?.colorCorrection ?? true) {
      targets.push({
        type: 'color_match',
        strength: 0.8,
        description: 'Improve color accuracy and harmony'
      })
    }

    // Always enhance blending
    targets.push({
      type: 'blend_edges',
      strength: 0.8,
      description: 'Improve garment edge blending'
    })

    return targets
  }

  private generateStylePreferences(data: NanoBananaProcessingTaskData): any {
    return {
      lightingStyle: 'natural',
      colorTone: 'neutral',
      contrastLevel: 'medium',
      saturationLevel: 'medium'
    }
  }

  private async postProcessResults(response: NanoBananaResponse, data: NanoBananaProcessingTaskData, task: Task): Promise<any> {
    if (!response.result) {
      throw new Error('No result in Nano Banana response')
    }

    // In production, this would handle image processing, storage, etc.
    const result = {
      enhancedImage: {
        ...response.result.enhancedImage,
        // Add any additional metadata or processing
        processedAt: new Date(),
        taskId: task.id,
        userId: data.userId
      },
      editingApplied: response.result.editingApplied,
      processingMetrics: response.result.processingMetrics
    }

    return result
  }

  private async assessResultQuality(result: any, data: NanoBananaProcessingTaskData): Promise<any> {
    // Mock quality assessment - in production would use actual quality metrics
    const baseMetrics = data.originalVTONMetrics || {
      lpips: 0.25,
      ssim: 0.75,
      arcface: 0.5
    }

    // Simulate improvement based on enhancement level
    const improvementFactors = {
      subtle: 1.05,
      moderate: 1.15,
      aggressive: 1.25
    }

    const factor = improvementFactors[data.options?.enhancementLevel || 'moderate']

    return {
      lpips: Math.max(0.1, baseMetrics.lpips * 0.9), // LPIPS should decrease (better)
      ssim: Math.min(0.95, baseMetrics.ssim * factor), // SSIM should increase
      arcface: Math.min(0.8, baseMetrics.arcface * factor), // ArcFace should increase
      lightingScore: 0.85 + Math.random() * 0.1,
      fabricRealismScore: 0.8 + Math.random() * 0.15,
      blendingScore: 0.82 + Math.random() * 0.12,
      overallScore: 0.8 + Math.random() * 0.15,
      improvementRatio: factor + Math.random() * 0.1 - 0.05
    }
  }

  private isRetryableError(error: any): boolean {
    if (error instanceof Error) {
      const retryableMessages = [
        'RATE_LIMIT_EXCEEDED',
        'API_TIMEOUT',
        'TEMPORARY_ERROR',
        'NETWORK_ERROR',
        'SERVER_OVERLOADED'
      ]
      return retryableMessages.some(msg => error.message.includes(msg))
    }
    return false
  }

  // Public utility methods

  async estimateProcessingCost(data: NanoBananaProcessingTaskData): Promise<number> {
    const mockRequest = await this.prepareNanoBananaRequest(data, { id: 'estimate' } as any)
    const estimate = await this.nanoBananaClient.estimateCost(mockRequest)
    return estimate.costEstimate
  }

  async getAvailableTemplates(category?: EditingCategory): Promise<any[]> {
    return this.templateManager.getAllTemplates(category)
  }

  async validateEditingInstructions(instructions: string): Promise<{
    valid: boolean
    suggestions: string[]
    estimatedCost: number
  }> {
    const suggestions: string[] = []

    if (instructions.length > 1000) {
      suggestions.push('Consider shortening instructions for better performance and lower cost')
    }

    if (instructions.toLowerCase().includes('change face') || instructions.toLowerCase().includes('modify person')) {
      suggestions.push('Face modification may conflict with preservation requirements')
    }

    // Mock cost estimation
    const estimatedCost = (instructions.length / 100) * 0.01 + 0.05

    return {
      valid: instructions.length > 10 && instructions.length < 2000,
      suggestions,
      estimatedCost
    }
  }
}