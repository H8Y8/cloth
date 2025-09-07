import { TaskHandler } from '../../lib/queue/task-worker'
import { Task, WatermarkProcessingTaskData } from '../../lib/queue/types'
import { getTaskQueueService } from '../../lib/queue/task-queue.service'
import { WatermarkingService } from './watermarking-service'
import { 
  WatermarkProcessingRequest,
  ImageData,
  WatermarkConfig,
  PostProcessingOptions,
  OutputVariant
} from './types'

/**
 * Watermark Processing Task Handler
 * 
 * Handles watermark processing tasks including visible and invisible watermarks,
 * image optimization, and multi-variant output generation.
 */
export class WatermarkProcessingTaskHandler implements TaskHandler {
  private watermarkingService: WatermarkingService
  private readonly taskQueue = getTaskQueueService()

  constructor() {
    this.watermarkingService = new WatermarkingService()
  }

  async handle(task: Task): Promise<any> {
    const data = task.data as WatermarkProcessingTaskData
    const startTime = Date.now()

    try {
      console.log(`Processing watermark task ${task.id} for image ${data.imageId}`)

      // Update progress - Starting
      await this.taskQueue.updateProgress(
        task.id,
        5,
        'initializing',
        'Initializing watermark processing'
      )

      // Prepare input image data
      const inputImage = await this.prepareInputImage(data.imageId)
      
      // Update progress - Input prepared
      await this.taskQueue.updateProgress(
        task.id,
        15,
        'input_ready',
        'Input image prepared for processing'
      )

      // Create watermark configuration
      const watermarkConfig = this.createWatermarkConfig(data)
      
      // Create post-processing options
      const postProcessingOptions = this.createPostProcessingOptions(data)
      
      // Create output variants
      const outputVariants = this.createOutputVariants(data)

      // Update progress - Configuration ready
      await this.taskQueue.updateProgress(
        task.id,
        25,
        'config_ready',
        'Watermark configuration prepared'
      )

      // Create processing request
      const request: WatermarkProcessingRequest = {
        requestId: data.requestId,
        inputImage,
        watermarkConfig,
        postProcessingOptions,
        outputVariants
      }

      // Process the watermarking request
      const result = await this.watermarkingService.processImage(request)

      // Update progress - Processing complete
      await this.taskQueue.updateProgress(
        task.id,
        90,
        'processing_complete',
        'Watermark processing completed'
      )

      // Finalize and store results
      const finalResult = await this.finalizeResults(result, data)

      // Update progress - Complete
      await this.taskQueue.updateProgress(
        task.id,
        100,
        'completed',
        'Watermark processing task completed successfully'
      )

      const processingTime = Date.now() - startTime
      console.log(`Watermark task ${task.id} completed in ${processingTime}ms`)

      return {
        success: true,
        imageId: data.imageId,
        watermarkType: data.watermarkType,
        outputImages: finalResult.outputImages,
        qualityMetrics: finalResult.qualityMetrics,
        processingTimeMs: processingTime,
        metadata: {
          watermarkConfig: watermarkConfig,
          outputVariants: outputVariants.length,
          originalImageId: data.imageId
        }
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      console.error(`Watermark task ${task.id} failed:`, errorMessage)

      // Update progress - Error
      await this.taskQueue.updateProgress(
        task.id,
        -1,
        'error',
        `Watermark processing failed: ${errorMessage}`
      )

      // Return error result
      return {
        success: false,
        imageId: data.imageId,
        error: errorMessage,
        processingTimeMs: Date.now() - startTime
      }
    }
  }

  /**
   * Prepare input image data from image ID
   */
  private async prepareInputImage(imageId: string): Promise<ImageData> {
    // In production, this would fetch the actual image from storage
    // For now, return mock data
    return {
      imageId,
      url: `https://storage.example.com/images/${imageId}`,
      buffer: Buffer.from('mock-image-data'), // Would be actual image buffer
      format: 'jpeg',
      width: 1024,
      height: 1024,
      size: 204800, // 200KB
      checksum: 'mock-checksum-' + imageId,
      metadata: {
        uploadedAt: new Date(),
        originalName: `image-${imageId}.jpg`
      }
    }
  }

  /**
   * Create watermark configuration from task data
   */
  private createWatermarkConfig(data: WatermarkProcessingTaskData): WatermarkConfig {
    const config: WatermarkConfig = {
      visible: {
        enabled: data.watermarkType === 'visible' || data.watermarkType === 'both',
        text: data.parameters.text || 'VTON AI',
        opacity: data.parameters.opacity || 0.7,
        scale: data.parameters.scale || 1.0,
        position: data.parameters.position || {
          horizontal: 'right',
          vertical: 'bottom'
        },
        style: {
          color: data.parameters.color || '#FFFFFF',
          fontSize: data.parameters.fontSize || 24,
          fontFamily: data.parameters.fontFamily || 'Arial',
          fontWeight: data.parameters.fontWeight || 'bold',
          shadow: {
            enabled: data.parameters.shadowEnabled || true,
            color: data.parameters.shadowColor || '#000000',
            opacity: data.parameters.shadowOpacity || 0.8,
            offsetX: data.parameters.shadowOffsetX || 2,
            offsetY: data.parameters.shadowOffsetY || 2,
            blur: data.parameters.shadowBlur || 2
          }
        },
        blendMode: data.parameters.blendMode || 'NORMAL',
        rotation: data.parameters.rotation || 0,
        padding: {
          top: data.parameters.paddingTop || 20,
          right: data.parameters.paddingRight || 20,
          bottom: data.parameters.paddingBottom || 20,
          left: data.parameters.paddingLeft || 20
        }
      },
      invisible: {
        enabled: data.watermarkType === 'invisible' || data.watermarkType === 'both',
        method: data.parameters.invisibleMethod || 'SYNTH_ID',
        strength: data.parameters.invisibleStrength || 0.3,
        payload: data.parameters.invisiblePayload || JSON.stringify({
          imageId: data.imageId,
          timestamp: Date.now(),
          source: 'vton-ai'
        }),
        robustness: data.parameters.invisibleRobustness || 'MEDIUM'
      }
    }

    return config
  }

  /**
   * Create post-processing options from task data
   */
  private createPostProcessingOptions(data: WatermarkProcessingTaskData): PostProcessingOptions {
    return {
      optimization: {
        enabled: data.parameters.optimizationEnabled !== false,
        targetQuality: data.parameters.targetQuality || 85,
        targetFormat: data.parameters.targetFormat || 'auto',
        maxFileSize: data.parameters.maxFileSize || 2097152, // 2MB
        preserveMetadata: data.parameters.preserveMetadata || false
      },
      qualityAnalysis: {
        enabled: true,
        metrics: ['PSNR', 'SSIM', 'BRISQUE', 'NIQE', 'sharpness', 'contrast']
      },
      batch: {
        enabled: false // Single image processing for this handler
      }
    }
  }

  /**
   * Create output variants from task data
   */
  private createOutputVariants(data: WatermarkProcessingTaskData): OutputVariant[] {
    const variants: OutputVariant[] = []

    // Always include original resolution
    variants.push({
      name: 'original',
      width: data.parameters.outputWidth || 1024,
      height: data.parameters.outputHeight || 1024,
      format: data.parameters.outputFormat || 'jpeg',
      quality: data.parameters.outputQuality || 90
    })

    // Add thumbnail variant if requested
    if (data.parameters.includeThumbnail) {
      variants.push({
        name: 'thumbnail',
        width: data.parameters.thumbnailWidth || 256,
        height: data.parameters.thumbnailHeight || 256,
        format: 'jpeg',
        quality: 85
      })
    }

    // Add preview variant if requested
    if (data.parameters.includePreview) {
      variants.push({
        name: 'preview',
        width: data.parameters.previewWidth || 512,
        height: data.parameters.previewHeight || 512,
        format: 'jpeg',
        quality: 88
      })
    }

    return variants
  }

  /**
   * Finalize results and prepare for storage
   */
  private async finalizeResults(result: any, data: WatermarkProcessingTaskData): Promise<any> {
    // In production, this would upload results to storage and create database records
    // For now, return structured result
    
    return {
      outputImages: result.outputImages.map((img: any) => ({
        variantName: img.variant.name,
        imageId: `${data.imageId}_${img.variant.name}_watermarked`,
        url: `https://storage.example.com/results/${data.imageId}_${img.variant.name}_watermarked.jpg`,
        width: img.processedImage.width,
        height: img.processedImage.height,
        size: img.processedImage.size,
        format: img.processedImage.format,
        watermarked: true
      })),
      qualityMetrics: result.qualityReport,
      metadata: {
        processingId: result.processingId,
        timestamp: new Date(),
        watermarkType: data.watermarkType,
        parameters: data.parameters
      }
    }
  }
}