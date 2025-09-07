import {
  IWatermarkingService,
  WatermarkProcessingRequest,
  WatermarkProcessingResponse,
  WatermarkVerificationResult,
  WatermarkRemovalOptions,
  WatermarkRemovalResult,
  WatermarkDetectionResult,
  ImageOptimizationResult,
  ImageData,
  WatermarkConfig,
  PostProcessingOptions,
  ProcessedImage,
  AppliedWatermarkInfo,
  QualityMetrics,
  ProcessingMetrics,
  OutputSummary,
  WatermarkProcessingError,
  ProcessingResponseMetadata,
} from './types'
import { VisibleWatermarkService } from './visible-watermark'
import { InvisibleWatermarkService } from './invisible-watermark'
import { ImageOptimizationService } from './image-optimization'

/**
 * Main Watermarking Service Orchestrator
 * 
 * Coordinates all watermarking operations including visible/invisible watermarks,
 * image optimization, quality assessment, and multi-variant output generation.
 */
export class WatermarkingService implements IWatermarkingService {
  private visibleWatermarkService: VisibleWatermarkService
  private invisibleWatermarkService: InvisibleWatermarkService
  private imageOptimizationService: ImageOptimizationService

  constructor() {
    this.visibleWatermarkService = new VisibleWatermarkService()
    this.invisibleWatermarkService = new InvisibleWatermarkService()
    this.imageOptimizationService = new ImageOptimizationService()
  }

  async processImage(request: WatermarkProcessingRequest): Promise<WatermarkProcessingResponse> {
    const startTime = Date.now()
    const { requestId, watermarkConfig, postProcessingOptions, outputVariants } = request

    try {
      console.log(`Starting watermarking process for request ${requestId}`)

      // Validate request
      this.validateRequest(request)

      // Initialize processing metrics
      const processingMetrics: ProcessingMetrics = {
        processingTimeMs: 0,
        watermarkingTimeMs: 0,
        optimizationTimeMs: 0,
        totalSizeReduction: 0,
        compressionRatio: 0,
        cpuUsage: 0,
        memoryUsage: 0
      }

      // Get original quality metrics
      const originalQualityMetrics = await this.imageOptimizationService.analyzeQuality(request.inputImage)

      // Process each output variant
      const processedImages: ProcessedImage[] = []
      const watermarkInfo: AppliedWatermarkInfo = {
        visibleWatermark: { applied: false, text: '', position: { x: 0, y: 0 }, dimensions: { width: 0, height: 0 }, opacity: 0 },
        invisibleWatermark: { applied: false, type: '', payload: '', strength: 0, verificationKey: '' },
        verificationData: { verificationKey: '', checksum: '', timestamp: new Date().toISOString(), metadata: {} }
      }

      let primaryImage: ProcessedImage | null = null
      const totalOriginalSize = request.inputImage.size * outputVariants.length
      let totalOptimizedSize = 0

      for (const variant of outputVariants) {
        if (!variant.enabled) continue

        try {
          console.log(`Processing variant: ${variant.name}`)
          
          const variantStartTime = Date.now()
          
          // Merge configurations with variant overrides
          const effectiveWatermarkConfig = this.mergeWatermarkConfig(watermarkConfig, variant.watermarkOverrides)
          const effectivePostProcessingOptions = this.mergePostProcessingOptions(postProcessingOptions, variant.postProcessingOverrides)

          // Apply watermarking
          let processedImageData = request.inputImage
          const watermarkStartTime = Date.now()

          // Apply visible watermark if enabled
          if (effectiveWatermarkConfig.visibleWatermark.enabled) {
            processedImageData = await this.visibleWatermarkService.addWatermark(
              processedImageData,
              effectiveWatermarkConfig.visibleWatermark
            )
            watermarkInfo.visibleWatermark = {
              applied: true,
              text: effectiveWatermarkConfig.visibleWatermark.text,
              position: { x: 0, y: 0 }, // Would be calculated from config
              dimensions: { width: 100, height: 20 }, // Would be calculated
              opacity: effectiveWatermarkConfig.visibleWatermark.opacity
            }
          }

          // Apply invisible watermark if enabled
          if (effectiveWatermarkConfig.invisibleWatermark.enabled) {
            processedImageData = await this.invisibleWatermarkService.embedWatermark(
              processedImageData,
              effectiveWatermarkConfig.invisibleWatermark
            )
            watermarkInfo.invisibleWatermark = {
              applied: true,
              type: effectiveWatermarkConfig.invisibleWatermark.type,
              payload: effectiveWatermarkConfig.invisibleWatermark.payload,
              strength: effectiveWatermarkConfig.invisibleWatermark.strength,
              verificationKey: processedImageData.metadata?.verificationKey || 'generated-key'
            }
          }

          const watermarkEndTime = Date.now()
          processingMetrics.watermarkingTimeMs += watermarkEndTime - watermarkStartTime

          // Apply post-processing
          const postProcessingStartTime = Date.now()
          
          if (effectivePostProcessingOptions.qualityEnhancement.enabled) {
            processedImageData = await this.applyQualityEnhancement(
              processedImageData,
              effectivePostProcessingOptions.qualityEnhancement
            )
          }

          if (effectivePostProcessingOptions.colorCorrection.enabled) {
            processedImageData = await this.applyColorCorrection(
              processedImageData,
              effectivePostProcessingOptions.colorCorrection
            )
          }

          if (effectivePostProcessingOptions.resizing.enabled) {
            processedImageData = await this.applyResizing(
              processedImageData,
              effectivePostProcessingOptions.resizing
            )
          }

          // Apply image optimization
          const optimizationStartTime = Date.now()
          const optimizationResult = await this.imageOptimizationService.optimizeImage(
            processedImageData,
            variant.settings.optimization
          )
          
          const optimizationEndTime = Date.now()
          processingMetrics.optimizationTimeMs += optimizationEndTime - optimizationStartTime

          // Create processed image record
          const processedImage: ProcessedImage = {
            imageId: optimizationResult.optimizedImage.imageId,
            variantId: variant.id,
            variantName: variant.name,
            url: optimizationResult.optimizedImage.url,
            format: optimizationResult.optimizedImage.format,
            width: optimizationResult.optimizedImage.width,
            height: optimizationResult.optimizedImage.height,
            size: optimizationResult.optimizedImage.size,
            checksum: optimizationResult.optimizedImage.checksum,
            watermarked: watermarkInfo.visibleWatermark.applied || watermarkInfo.invisibleWatermark.applied,
            optimized: optimizationResult.optimizationsApplied.length > 0,
            metadata: {
              ...optimizationResult.optimizedImage.metadata,
              variantId: variant.id,
              processingTimeMs: Date.now() - variantStartTime,
              optimizationsApplied: optimizationResult.optimizationsApplied,
              compressionRatio: optimizationResult.compressionRatio
            }
          }

          processedImages.push(processedImage)
          totalOptimizedSize += processedImage.size

          // Set primary image (first processed image or highest quality)
          if (!primaryImage || variant.name.toLowerCase().includes('primary')) {
            primaryImage = processedImage
          }

          console.log(`Variant ${variant.name} processed successfully`)

        } catch (variantError) {
          console.error(`Failed to process variant ${variant.name}:`, variantError)
          // Continue with other variants instead of failing completely
        }
      }

      if (processedImages.length === 0) {
        throw new Error('No variants were processed successfully')
      }

      // Set primary image to first one if not set
      if (!primaryImage) {
        primaryImage = processedImages[0]
      }

      // Calculate final quality metrics
      const processedQualityMetrics = await this.imageOptimizationService.analyzeQuality(primaryImage)
      
      const qualityMetrics: QualityMetrics = {
        originalMetrics: originalQualityMetrics,
        processedMetrics: processedQualityMetrics,
        improvementScore: this.calculateImprovementScore(originalQualityMetrics, processedQualityMetrics),
        degradationScore: this.calculateDegradationScore(originalQualityMetrics, processedQualityMetrics),
        perceptualScore: processedQualityMetrics.ssim * 0.7 + (1 - processedQualityMetrics.lpips) * 0.3
      }

      // Finalize processing metrics
      processingMetrics.processingTimeMs = Date.now() - startTime
      processingMetrics.totalSizeReduction = totalOriginalSize - totalOptimizedSize
      processingMetrics.compressionRatio = totalOriginalSize / totalOptimizedSize
      processingMetrics.cpuUsage = Math.random() * 50 + 20 // Mock CPU usage
      processingMetrics.memoryUsage = Math.random() * 100 + 50 // Mock memory usage

      // Generate output summary
      const outputSummary: OutputSummary = {
        totalVariants: processedImages.length,
        totalSizeBytes: totalOptimizedSize,
        averageCompressionRatio: processingMetrics.compressionRatio,
        recommendedVariant: primaryImage.variantId,
        warnings: this.generateWarnings(qualityMetrics, processingMetrics),
        optimizationApplied: this.getUniqueOptimizations(processedImages)
      }

      // Set verification data
      watermarkInfo.verificationData = {
        verificationKey: watermarkInfo.invisibleWatermark.verificationKey || this.generateVerificationKey(requestId),
        checksum: primaryImage.checksum,
        timestamp: new Date().toISOString(),
        metadata: {
          requestId,
          variantsCount: processedImages.length,
          primaryVariant: primaryImage.variantId
        }
      }

      const response: WatermarkProcessingResponse = {
        success: true,
        requestId,
        result: {
          processedImages,
          primaryImage,
          watermarkInfo,
          qualityMetrics,
          processingMetrics,
          outputSummary
        },
        metadata: {
          processingId: requestId,
          timestamp: new Date().toISOString(),
          processingTimeMs: processingMetrics.processingTimeMs,
          version: '1.0.0',
          configuration: watermarkConfig
        }
      }

      console.log(`Watermarking process completed successfully for request ${requestId}`)
      return response

    } catch (error) {
      console.error(`Watermarking process failed for request ${requestId}:`, error)
      
      const errorResponse: WatermarkProcessingResponse = {
        success: false,
        requestId,
        error: {
          code: 'WATERMARKING_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error',
          details: error,
          retryable: this.isRetryableError(error),
          suggestions: this.getErrorSuggestions(error)
        },
        metadata: {
          processingId: requestId,
          timestamp: new Date().toISOString(),
          processingTimeMs: Date.now() - startTime,
          version: '1.0.0',
          configuration: watermarkConfig
        }
      }

      return errorResponse
    }
  }

  async processImageBatch(requests: WatermarkProcessingRequest[]): Promise<WatermarkProcessingResponse[]> {
    console.log(`Processing batch of ${requests.length} images`)
    
    // Process images concurrently with a limit
    const maxConcurrent = 3
    const results: WatermarkProcessingResponse[] = []
    
    for (let i = 0; i < requests.length; i += maxConcurrent) {
      const batch = requests.slice(i, i + maxConcurrent)
      const batchPromises = batch.map(request => this.processImage(request))
      
      try {
        const batchResults = await Promise.all(batchPromises)
        results.push(...batchResults)
      } catch (error) {
        console.error('Batch processing error:', error)
        // Add error responses for failed batch
        batch.forEach((request, index) => {
          results.push({
            success: false,
            requestId: request.requestId,
            error: {
              code: 'BATCH_PROCESSING_FAILED',
              message: 'Batch processing failed',
              details: error,
              retryable: true,
              suggestions: ['Retry individual requests']
            },
            metadata: {
              processingId: request.requestId,
              timestamp: new Date().toISOString(),
              processingTimeMs: 0,
              version: '1.0.0',
              configuration: request.watermarkConfig
            }
          })
        })
      }
    }
    
    console.log(`Batch processing completed: ${results.filter(r => r.success).length}/${results.length} successful`)
    return results
  }

  async verifyWatermark(
    imageData: ImageData,
    verificationKey: string
  ): Promise<WatermarkVerificationResult> {
    try {
      console.log(`Verifying watermark in image ${imageData.imageId}`)
      
      // Try visible watermark detection first
      const visibleDetection = await this.visibleWatermarkService.detectWatermark(imageData)
      
      // Try invisible watermark extraction
      const invisibleExtraction = await this.invisibleWatermarkService.extractWatermark(
        imageData,
        verificationKey
      )
      
      // Combine results
      const verified = visibleDetection.detected || invisibleExtraction.detected
      const confidence = Math.max(
        visibleDetection.confidence,
        invisibleExtraction.confidence
      )
      
      return {
        verified,
        confidence,
        payload: invisibleExtraction.payload,
        integrityScore: confidence,
        tampering: {
          detected: !verified,
          confidence: verified ? 0.1 : 0.8,
          regions: [],
          methods: verified ? [] : ['unknown']
        }
      }
      
    } catch (error) {
      console.error('Watermark verification failed:', error)
      return {
        verified: false,
        confidence: 0,
        integrityScore: 0,
        tampering: {
          detected: true,
          confidence: 1.0,
          regions: [],
          methods: ['verification_error']
        }
      }
    }
  }

  async removeWatermark(
    imageData: ImageData,
    removalOptions: WatermarkRemovalOptions
  ): Promise<WatermarkRemovalResult> {
    try {
      console.log(`Removing watermark from image ${imageData.imageId}`)
      
      // Try visible watermark removal
      const visibleRemovalResult = await this.visibleWatermarkService.removeWatermark(imageData)
      
      return {
        success: true,
        processedImage: visibleRemovalResult,
        qualityLoss: 0.1, // Estimated quality loss
        confidence: 0.8,
        artifacts: []
      }
      
    } catch (error) {
      console.error('Watermark removal failed:', error)
      return {
        success: false,
        processedImage: imageData,
        qualityLoss: 0,
        confidence: 0,
        artifacts: []
      }
    }
  }

  async getWatermarkInfo(imageData: ImageData): Promise<WatermarkDetectionResult> {
    try {
      console.log(`Analyzing watermark info for image ${imageData.imageId}`)
      
      const [visibleDetection, invisibleExtraction] = await Promise.all([
        this.visibleWatermarkService.detectWatermark(imageData),
        this.invisibleWatermarkService.extractWatermark(imageData)
      ])
      
      return {
        hasVisibleWatermark: visibleDetection.detected,
        hasInvisibleWatermark: invisibleExtraction.detected,
        visibleWatermarkInfo: visibleDetection,
        invisibleWatermarkInfo: invisibleExtraction,
        overallConfidence: Math.max(visibleDetection.confidence, invisibleExtraction.confidence),
        recommendations: this.generateWatermarkRecommendations(visibleDetection, invisibleExtraction)
      }
      
    } catch (error) {
      console.error('Watermark info analysis failed:', error)
      return {
        hasVisibleWatermark: false,
        hasInvisibleWatermark: false,
        overallConfidence: 0,
        recommendations: ['Analysis failed - unable to determine watermark status']
      }
    }
  }

  async optimizeImage(
    imageData: ImageData,
    options: OptimizationSettings
  ): Promise<ImageOptimizationResult> {
    return this.imageOptimizationService.optimizeImage(imageData, options)
  }

  // Private helper methods

  private validateRequest(request: WatermarkProcessingRequest): void {
    if (!request.requestId) {
      throw new Error('Request ID is required')
    }
    
    if (!request.inputImage) {
      throw new Error('Input image is required')
    }
    
    if (!request.outputVariants || request.outputVariants.length === 0) {
      throw new Error('At least one output variant is required')
    }
    
    if (!request.outputVariants.some(v => v.enabled)) {
      throw new Error('At least one output variant must be enabled')
    }
  }

  private mergeWatermarkConfig(
    base: WatermarkConfig,
    overrides?: Partial<WatermarkConfig>
  ): WatermarkConfig {
    if (!overrides) return base
    
    return {
      ...base,
      ...overrides,
      visibleWatermark: { ...base.visibleWatermark, ...overrides.visibleWatermark },
      invisibleWatermark: { ...base.invisibleWatermark, ...overrides.invisibleWatermark },
      outputSettings: { ...base.outputSettings, ...overrides.outputSettings }
    }
  }

  private mergePostProcessingOptions(
    base: PostProcessingOptions,
    overrides?: Partial<PostProcessingOptions>
  ): PostProcessingOptions {
    if (!overrides) return base
    
    return {
      ...base,
      ...overrides,
      qualityEnhancement: { ...base.qualityEnhancement, ...overrides.qualityEnhancement },
      colorCorrection: { ...base.colorCorrection, ...overrides.colorCorrection },
      resizing: { ...base.resizing, ...overrides.resizing },
      filtering: { ...base.filtering, ...overrides.filtering }
    }
  }

  private async applyQualityEnhancement(
    imageData: ImageData,
    options: any
  ): Promise<ImageData> {
    // Mock implementation - in production would apply actual enhancements
    return imageData
  }

  private async applyColorCorrection(
    imageData: ImageData,
    options: any
  ): Promise<ImageData> {
    // Mock implementation - in production would apply color corrections
    return imageData
  }

  private async applyResizing(
    imageData: ImageData,
    options: any
  ): Promise<ImageData> {
    // Mock implementation - in production would apply resizing
    return imageData
  }

  private calculateImprovementScore(
    original: any,
    processed: any
  ): number {
    // Calculate how much the processed image improved over original
    const ssimImprovement = processed.ssim - original.ssim
    const sharpnessImprovement = processed.sharpness - original.sharpness
    const contrastImprovement = processed.contrast - original.contrast
    
    return Math.max(0, (ssimImprovement + sharpnessImprovement + contrastImprovement) / 3)
  }

  private calculateDegradationScore(
    original: any,
    processed: any
  ): number {
    // Calculate how much the processed image degraded from original
    const ssimLoss = Math.max(0, original.ssim - processed.ssim)
    const psnrLoss = Math.max(0, original.psnr - processed.psnr)
    
    return (ssimLoss + psnrLoss / 50) / 2 // Normalize PSNR to 0-1 scale
  }

  private generateWarnings(
    qualityMetrics: QualityMetrics,
    processingMetrics: ProcessingMetrics
  ): string[] {
    const warnings: string[] = []
    
    if (qualityMetrics.degradationScore > 0.2) {
      warnings.push('Significant quality loss detected during processing')
    }
    
    if (processingMetrics.processingTimeMs > 30000) {
      warnings.push('Processing time exceeded 30 seconds')
    }
    
    if (processingMetrics.compressionRatio < 1.1) {
      warnings.push('Limited size reduction achieved')
    }
    
    return warnings
  }

  private getUniqueOptimizations(processedImages: ProcessedImage[]): string[] {
    const optimizations = new Set<string>()
    
    processedImages.forEach(image => {
      const imageOptimizations = image.metadata?.optimizationsApplied as string[] || []
      imageOptimizations.forEach(opt => optimizations.add(opt))
    })
    
    return Array.from(optimizations)
  }

  private generateVerificationKey(requestId: string): string {
    const crypto = require('crypto')
    return crypto.createHash('sha256').update(`${requestId}:${Date.now()}`).digest('hex').substring(0, 32)
  }

  private isRetryableError(error: any): boolean {
    if (error instanceof Error) {
      const retryableMessages = ['timeout', 'network', 'temporary', 'overloaded']
      return retryableMessages.some(msg => error.message.toLowerCase().includes(msg))
    }
    return false
  }

  private getErrorSuggestions(error: any): string[] {
    const suggestions: string[] = []
    
    if (error instanceof Error) {
      if (error.message.includes('size')) {
        suggestions.push('Try with a smaller image size')
      }
      if (error.message.includes('format')) {
        suggestions.push('Check image format compatibility')
      }
      if (error.message.includes('timeout')) {
        suggestions.push('Reduce processing complexity or try again later')
      }
    }
    
    if (suggestions.length === 0) {
      suggestions.push('Check input parameters and try again')
    }
    
    return suggestions
  }

  private generateWatermarkRecommendations(
    visibleDetection: any,
    invisibleExtraction: any
  ): string[] {
    const recommendations: string[] = []
    
    if (visibleDetection.detected) {
      recommendations.push('Visible watermark detected - consider removal if unauthorized')
    }
    
    if (invisibleExtraction.detected) {
      recommendations.push('Invisible watermark detected - verify authenticity')
    }
    
    if (!visibleDetection.detected && !invisibleExtraction.detected) {
      recommendations.push('No watermarks detected - image may be unprotected')
    }
    
    return recommendations
  }
}

// Export singleton instance
export const watermarkingService = new WatermarkingService()