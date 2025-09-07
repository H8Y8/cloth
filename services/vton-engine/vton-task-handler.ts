import { TaskHandler, Task } from '../../lib/queue/task-worker'
import { getTaskQueueService } from '../../lib/queue/task-queue.service'
import { VTONProcessingTaskData } from '../../lib/queue/types'
import { getStorageService } from '../../lib/storage'
import { repositories } from '../../lib/repositories'
import { VTONEngineService } from './vton-engine'
import {
  VTONModel,
  VTONQuality,
  VTONInput,
  VTONProcessingOptions,
  VTONEngineConfig,
  VTONProcessingStage,
  GPUConfig,
  ProcessingConfig,
  QualityConfig,
  FallbackConfig,
  FallbackTrigger,
} from './types'

export class VTONProcessingTaskHandler implements TaskHandler {
  private vtonEngine: VTONEngineService
  private taskQueue = getTaskQueueService()

  constructor() {
    // Initialize VTON Engine with configuration
    const config: VTONEngineConfig = {
      models: {
        [VTONModel.OUTFIT_ANYONE_V1]: {
          enabled: true,
          dockerImage: 'vton/outfit-anyone',
          dockerTag: 'v1.0-cuda11.8',
          modelPath: '/app/models/outfit_anyone_v1.pth',
          maxConcurrency: 2,
          resourceRequirements: {
            gpuMemoryMB: 8192, // 8GB
            cpuCores: 4,
            ramMB: 16384, // 16GB
          },
          defaultOptions: {
            quality: VTONQuality.BALANCED,
            preserveFaceDetails: true,
            blendingStrength: 0.8,
            generateMultipleVariants: false,
            variantCount: 1,
          },
        },
        [VTONModel.OUTFIT_ANYONE_V2]: {
          enabled: true,
          dockerImage: 'vton/outfit-anyone',
          dockerTag: 'v2.0-cuda12.1',
          modelPath: '/app/models/outfit_anyone_v2.pth',
          maxConcurrency: 1,
          resourceRequirements: {
            gpuMemoryMB: 12288, // 12GB
            cpuCores: 6,
            ramMB: 20480, // 20GB
          },
          defaultOptions: {
            quality: VTONQuality.HIGH,
            preserveFaceDetails: true,
            blendingStrength: 0.9,
            generateMultipleVariants: true,
            variantCount: 2,
          },
        },
      },
      gpu: {
        enabled: true,
        autoDetect: true,
        devices: [],
        maxConcurrency: 3,
        memoryReservationMB: 2048,
        enableMonitoring: true,
        healthCheckInterval: 30000,
      } as GPUConfig,
      processing: {
        maxRetries: 3,
        retryDelayMs: 5000,
        timeoutMs: 300000, // 5 minutes
        batchSize: 1,
        enablePreprocessing: true,
        enablePostprocessing: true,
        cacheResults: true,
        cacheTTL: 3600,
      } as ProcessingConfig,
      quality: {
        enabled: true,
        minScore: 60,
        enableLPIPS: true,
        enableSSIM: true,
        enableArcFace: true,
        thresholds: {
          lpips: 0.30,
          ssim: 0.70,
          arcface: 0.45,
        },
        autoRejectBelowThreshold: false,
      } as QualityConfig,
      fallback: {
        enabled: true,
        fallbackModel: VTONModel.OUTFIT_ANYONE_V1,
        fallbackQuality: VTONQuality.BALANCED,
        maxFallbackAttempts: 2,
        fallbackTriggers: [
          FallbackTrigger.GPU_OUT_OF_MEMORY,
          FallbackTrigger.MODEL_TIMEOUT,
          FallbackTrigger.MODEL_ERROR,
        ],
      } as FallbackConfig,
    }

    this.vtonEngine = new VTONEngineService(config)
  }

  async handle(task: Task): Promise<any> {
    const data = task.data as VTONProcessingTaskData
    
    try {
      console.log(`Starting VTON processing task ${task.id}`)
      
      // Update progress
      await this.taskQueue.updateProgress(
        task.id,
        5,
        'initialization',
        'Loading images and preparing for VTON processing'
      )

      // Get preprocessing result and images
      const preprocessingResult = await this.getPreprocessingResult(data.preprocessingResultId)
      const [personImageBuffer, garmentImageBuffer] = await this.downloadImages(
        data.personImageId,
        data.garmentImageId
      )

      await this.taskQueue.updateProgress(
        task.id,
        15,
        'validation',
        'Validating images and preprocessing results'
      )

      // Validate preprocessing results
      this.validatePreprocessingResults(preprocessingResult)

      await this.taskQueue.updateProgress(
        task.id,
        25,
        'preparation',
        'Preparing VTON input and allocating resources'
      )

      // Prepare VTON input
      const vtonInput = await this.prepareVTONInput(
        personImageBuffer,
        garmentImageBuffer,
        preprocessingResult,
        data.options
      )

      await this.taskQueue.updateProgress(
        task.id,
        35,
        'model_loading',
        'Loading VTON model and allocating GPU resources'
      )

      // Process VTON with progress updates
      const vtonResult = await this.processVTONWithProgress(vtonInput, task.id)

      if (!vtonResult.success) {
        throw new Error(`VTON processing failed: ${vtonResult.errors?.join(', ')}`)
      }

      await this.taskQueue.updateProgress(
        task.id,
        90,
        'storing_results',
        'Storing VTON results and generating URLs'
      )

      // Store results and generate URLs
      const resultUrls = await this.storeVTONResults(vtonResult, task.id)

      await this.taskQueue.updateProgress(
        task.id,
        95,
        'finalizing',
        'Finalizing results and cleaning up'
      )

      // Create final result
      const finalResult = {
        taskId: task.id,
        success: true,
        resultUrls,
        primaryResultUrl: resultUrls[0],
        
        // Quality metrics
        qualityAssessment: vtonResult.qualityAssessment,
        lpipsScore: vtonResult.qualityAssessment.lpipsScore,
        ssimScore: vtonResult.qualityAssessment.ssimScore,
        arcfaceScore: vtonResult.qualityAssessment.arcfaceScore,
        
        // Processing metrics
        processingMetrics: vtonResult.processingMetrics,
        
        // Results metadata
        results: vtonResult.results.map(result => ({
          id: result.id,
          url: resultUrls.find(url => url.includes(result.id)),
          variant: result.variant,
          confidence: result.confidence,
          qualityScore: result.qualityScore,
          seed: result.seed,
        })),
        
        // Issues and recommendations
        qualityIssues: vtonResult.qualityAssessment.issues,
        recommendations: vtonResult.qualityAssessment.recommendations,
        warnings: vtonResult.warnings,
        
        // Timestamps
        processedAt: new Date().toISOString(),
        processingTimeMs: vtonResult.processingMetrics.totalProcessingTimeMs,
      }

      await this.taskQueue.updateProgress(
        task.id,
        100,
        'completed',
        'VTON processing completed successfully'
      )

      console.log(`VTON processing task ${task.id} completed successfully`)
      return finalResult
    } catch (error) {
      console.error(`VTON processing task ${task.id} failed:`, error)
      throw error
    }
  }

  private async getPreprocessingResult(preprocessingResultId: string): Promise<any> {
    // In a real implementation, this would query the preprocessing results table
    // For now, we'll return mock preprocessing results
    return {
      id: preprocessingResultId,
      personSuitableForVTON: true,
      personQualityScore: 85,
      personPoseQuality: 78,
      productQualityScore: 90,
      productSegmentationQuality: 82,
      segmentationMaskUrl: `/storage/masks/mask-${preprocessingResultId}.png`,
      issues: {
        person: [],
        product: [],
      },
      recommendations: {
        person: ['Pose looks good for virtual try-on'],
        product: ['Product segmentation quality is excellent'],
      },
    }
  }

  private async downloadImages(
    personImageId: string,
    garmentImageId: string
  ): Promise<[Buffer, Buffer]> {
    const [personFile, garmentFile] = await Promise.all([
      repositories.files.findById(personImageId),
      repositories.files.findById(garmentImageId),
    ])

    if (!personFile || !garmentFile) {
      throw new Error('Required image files not found')
    }

    const storageService = await getStorageService()
    const storage = await storageService.storage

    const [personBuffer, garmentBuffer] = await Promise.all([
      this.downloadFileBuffer(storage, personFile),
      this.downloadFileBuffer(storage, garmentFile),
    ])

    return [personBuffer, garmentBuffer]
  }

  private async downloadFileBuffer(storage: any, file: any): Promise<Buffer> {
    try {
      if (file.metadata && (file.metadata as any).storageKey) {
        return await storage.download((file.metadata as any).storageKey)
      } else if (file.url && file.url.startsWith('http')) {
        const response = await fetch(file.url)
        if (!response.ok) {
          throw new Error(`Failed to download file: ${response.statusText}`)
        }
        return Buffer.from(await response.arrayBuffer())
      } else {
        throw new Error('Cannot download file: no valid storage key or URL')
      }
    } catch (error) {
      throw new Error(`Failed to download file ${file.id}: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private validatePreprocessingResults(preprocessingResult: any): void {
    if (!preprocessingResult.personSuitableForVTON) {
      throw new Error('Person image is not suitable for virtual try-on')
    }

    if (preprocessingResult.personQualityScore < 60) {
      throw new Error('Person image quality is too low for VTON processing')
    }

    if (preprocessingResult.productQualityScore < 60) {
      throw new Error('Product image quality is too low for VTON processing')
    }

    if (preprocessingResult.productSegmentationQuality < 50) {
      throw new Error('Product segmentation quality is insufficient for VTON processing')
    }
  }

  private async prepareVTONInput(
    personImageBuffer: Buffer,
    garmentImageBuffer: Buffer,
    preprocessingResult: any,
    options: VTONProcessingOptions
  ): Promise<VTONInput> {
    // Download segmentation mask if available
    let segmentationMask: Buffer | undefined
    if (preprocessingResult.segmentationMaskUrl) {
      try {
        const response = await fetch(preprocessingResult.segmentationMaskUrl)
        if (response.ok) {
          segmentationMask = Buffer.from(await response.arrayBuffer())
        }
      } catch (error) {
        console.warn('Failed to download segmentation mask:', error)
      }
    }

    return {
      personImage: {
        buffer: personImageBuffer,
        metadata: {
          width: options.outputResolution?.width || 768,
          height: options.outputResolution?.height || 1024,
          format: 'jpeg',
          preprocessing: {
            poseQuality: preprocessingResult.personPoseQuality,
            suitableForVTON: preprocessingResult.personSuitableForVTON,
          },
        },
      },
      garmentImage: {
        buffer: garmentImageBuffer,
        metadata: {
          width: options.outputResolution?.width || 768,
          height: options.outputResolution?.height || 1024,
          format: 'png',
          segmentationMask,
          productType: 'shirt', // Would be from preprocessing
          preprocessing: {
            segmentationQuality: preprocessingResult.productSegmentationQuality,
            backgroundRemoved: true,
          },
        },
      },
      options: {
        outputResolution: options.outputResolution || { width: 768, height: 1024 },
        quality: options.quality || VTONQuality.BALANCED,
        preserveFaceDetails: options.preserveFaceDetails ?? true,
        blendingStrength: options.blendingStrength || 0.8,
        generateMultipleVariants: options.generateMultipleVariants || false,
        variantCount: options.variantCount || 1,
        enableSafetyFilter: options.enableSafetyFilter ?? true,
        ...options,
      },
    }
  }

  private async processVTONWithProgress(vtonInput: VTONInput, taskId: string) {
    // Create a wrapper that provides progress updates during VTON processing
    const progressInterval = setInterval(async () => {
      // Simulate progress updates during model inference
      const currentProgress = Math.min(85, 35 + Math.random() * 50)
      await this.taskQueue.updateProgress(
        taskId,
        currentProgress,
        'model_inference',
        'Running VTON model inference...'
      ).catch(error => {
        console.warn('Failed to update progress:', error)
      })
    }, 5000)

    try {
      const result = await this.vtonEngine.processVTON(vtonInput)
      clearInterval(progressInterval)
      return result
    } catch (error) {
      clearInterval(progressInterval)
      throw error
    }
  }

  private async storeVTONResults(vtonResult: any, taskId: string): Promise<string[]> {
    const storageService = await getStorageService()
    const storage = await storageService.storage
    
    const resultUrls: string[] = []
    
    for (const [index, result] of vtonResult.results.entries()) {
      try {
        const storageKey = `vton-results/${taskId}/result_${index}_${result.id}.jpg`
        
        await storage.upload(storageKey, result.image.buffer, {
          contentType: 'image/jpeg',
          metadata: {
            taskId,
            resultId: result.id,
            variant: result.variant,
            qualityScore: result.qualityScore,
            confidence: result.confidence,
          },
        })
        
        // Generate public URL
        const publicUrl = storage.getPublicUrl 
          ? storage.getPublicUrl(storageKey)
          : `/storage/${storageKey}`
        
        resultUrls.push(publicUrl)
        console.log(`Stored VTON result ${result.id} at ${publicUrl}`)
      } catch (error) {
        console.error(`Failed to store result ${result.id}:`, error)
        throw new Error(`Failed to store VTON result: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }
    
    return resultUrls
  }

  // Cleanup method for proper resource management
  async cleanup(): Promise<void> {
    if (this.vtonEngine) {
      await this.vtonEngine.cleanup()
    }
  }
}