import {
  ImagePreprocessingResult,
  PreprocessingConfig,
  IImageProcessor,
  IImageQualityAnalyzer,
  IPoseDetectionService,
  ISegmentationService,
  ProcessedImageMetadata,
  ExifData,
} from './types'
import { ImageProcessor } from './image-processor'
import { ImageQualityAnalyzer } from './quality-analyzer'
import { MediaPipePoseDetectionService } from './pose-detection-service'
import { SAM2SegmentationService } from './segmentation-service'

export class ImagePreprocessingService {
  private imageProcessor: IImageProcessor
  private qualityAnalyzer: IImageQualityAnalyzer
  private poseDetectionService: IPoseDetectionService
  private segmentationService: ISegmentationService

  constructor() {
    this.imageProcessor = new ImageProcessor()
    this.qualityAnalyzer = new ImageQualityAnalyzer()
    this.poseDetectionService = new MediaPipePoseDetectionService()
    this.segmentationService = new SAM2SegmentationService()
  }

  async preprocessPersonPhoto(
    imageBuffer: Buffer,
    config?: Partial<PreprocessingConfig>
  ): Promise<ImagePreprocessingResult> {
    const finalConfig = this.getDefaultConfig('person_photo', config)
    const startTime = Date.now()

    try {
      console.log('Starting person photo preprocessing...')

      // Step 1: Basic image processing (resize, format, compression, EXIF)
      const {
        processedBuffer,
        metadata,
        transformations,
      } = await this.imageProcessor.processImage(imageBuffer, finalConfig)

      console.log('Image processing completed')

      // Step 2: Quality assessment
      let qualityAssessment
      if (finalConfig.enableQualityCheck) {
        qualityAssessment = await this.qualityAnalyzer.analyzeQuality(processedBuffer)
        console.log(`Image quality score: ${qualityAssessment.score}`)
      } else {
        qualityAssessment = {
          score: 100,
          metrics: {
            sharpness: 1,
            brightness: 0.5,
            contrast: 0.5,
            noise: 0.1,
            resolution: { width: metadata.processed.dimensions.width, height: metadata.processed.dimensions.height },
            aspectRatio: metadata.processed.dimensions.width / metadata.processed.dimensions.height,
            fileSize: metadata.processed.fileSize,
          },
          issues: [],
          recommendations: [],
          passesMinRequirements: true,
        }
      }

      // Step 3: Pose detection
      let poseAnalysis
      if (finalConfig.enablePoseDetection) {
        poseAnalysis = await this.poseDetectionService.detectPose(processedBuffer)
        console.log(`Pose detection completed - suitable for VTON: ${poseAnalysis.suitableForVTON}`)
      }

      const processingTime = Date.now() - startTime

      // Determine success based on quality and pose requirements
      const success = this.evaluatePersonPhotoSuccess(
        qualityAssessment,
        poseAnalysis,
        finalConfig
      )

      // Collect errors and warnings
      const { errors, warnings } = this.collectIssues(qualityAssessment, poseAnalysis)

      return {
        originalImage: {
          buffer: imageBuffer,
          metadata: {
            original: metadata.original,
            processed: metadata.original, // Same as original for this field
            transformations: [],
          },
        },
        processedImage: {
          buffer: processedBuffer,
          metadata,
        },
        qualityAssessment,
        poseAnalysis,
        processingTime,
        success,
        errors: errors.length > 0 ? errors : undefined,
        warnings: warnings.length > 0 ? warnings : undefined,
      }
    } catch (error) {
      console.error('Person photo preprocessing failed:', error)

      return {
        originalImage: {
          buffer: imageBuffer,
          metadata: this.getErrorMetadata(),
        },
        processedImage: {
          buffer: Buffer.alloc(0),
          metadata: this.getErrorMetadata(),
        },
        qualityAssessment: {
          score: 0,
          metrics: {
            sharpness: 0, brightness: 0, contrast: 0, noise: 0,
            resolution: { width: 0, height: 0 },
            aspectRatio: 1, fileSize: 0,
          },
          issues: [],
          recommendations: [],
          passesMinRequirements: false,
        },
        processingTime: Date.now() - startTime,
        success: false,
        errors: [error instanceof Error ? error.message : 'Unknown preprocessing error'],
      }
    }
  }

  async preprocessProductImage(
    imageBuffer: Buffer,
    config?: Partial<PreprocessingConfig>
  ): Promise<ImagePreprocessingResult> {
    const finalConfig = this.getDefaultConfig('product_image', config)
    const startTime = Date.now()

    try {
      console.log('Starting product image preprocessing...')

      // Step 1: Basic image processing
      const {
        processedBuffer,
        metadata,
        transformations,
      } = await this.imageProcessor.processImage(imageBuffer, finalConfig)

      console.log('Image processing completed')

      // Step 2: Quality assessment
      let qualityAssessment
      if (finalConfig.enableQualityCheck) {
        qualityAssessment = await this.qualityAnalyzer.analyzeQuality(processedBuffer)
        console.log(`Image quality score: ${qualityAssessment.score}`)
      } else {
        qualityAssessment = {
          score: 100,
          metrics: {
            sharpness: 1, brightness: 0.5, contrast: 0.5, noise: 0.1,
            resolution: { width: metadata.processed.dimensions.width, height: metadata.processed.dimensions.height },
            aspectRatio: metadata.processed.dimensions.width / metadata.processed.dimensions.height,
            fileSize: metadata.processed.fileSize,
          },
          issues: [],
          recommendations: [],
          passesMinRequirements: true,
        }
      }

      // Step 3: Product segmentation
      let segmentationAnalysis
      if (finalConfig.enableSegmentation) {
        segmentationAnalysis = await this.segmentationService.segmentProduct(processedBuffer)
        console.log(`Segmentation completed - quality: ${segmentationAnalysis.segmentationQuality}`)
      }

      const processingTime = Date.now() - startTime

      // Determine success
      const success = this.evaluateProductImageSuccess(
        qualityAssessment,
        segmentationAnalysis,
        finalConfig
      )

      // Collect issues
      const { errors, warnings } = this.collectIssues(qualityAssessment, undefined, segmentationAnalysis)

      return {
        originalImage: {
          buffer: imageBuffer,
          metadata: {
            original: metadata.original,
            processed: metadata.original,
            transformations: [],
          },
        },
        processedImage: {
          buffer: processedBuffer,
          metadata,
        },
        qualityAssessment,
        segmentationAnalysis,
        processingTime,
        success,
        errors: errors.length > 0 ? errors : undefined,
        warnings: warnings.length > 0 ? warnings : undefined,
      }
    } catch (error) {
      console.error('Product image preprocessing failed:', error)

      return {
        originalImage: {
          buffer: imageBuffer,
          metadata: this.getErrorMetadata(),
        },
        processedImage: {
          buffer: Buffer.alloc(0),
          metadata: this.getErrorMetadata(),
        },
        qualityAssessment: {
          score: 0,
          metrics: {
            sharpness: 0, brightness: 0, contrast: 0, noise: 0,
            resolution: { width: 0, height: 0 },
            aspectRatio: 1, fileSize: 0,
          },
          issues: [],
          recommendations: [],
          passesMinRequirements: false,
        },
        processingTime: Date.now() - startTime,
        success: false,
        errors: [error instanceof Error ? error.message : 'Unknown preprocessing error'],
      }
    }
  }

  private getDefaultConfig(
    imageType: 'person_photo' | 'product_image',
    overrides?: Partial<PreprocessingConfig>
  ): PreprocessingConfig {
    const baseConfig: PreprocessingConfig = {
      targetDimensions: { width: 1024, height: 1024 },
      maxFileSize: 5 * 1024 * 1024, // 5MB
      outputFormat: 'jpeg',
      compressionQuality: 90,
      enableQualityCheck: true,
      enablePoseDetection: imageType === 'person_photo',
      enableSegmentation: imageType === 'product_image',
      enableExifProcessing: true,
      minQualityScore: 60,
      timeoutMs: 30000, // 30 seconds
    }

    // Image type specific adjustments
    if (imageType === 'person_photo') {
      baseConfig.targetDimensions = { width: 768, height: 1024 } // Portrait aspect ratio
      baseConfig.compressionQuality = 85 // Slightly lower for person photos
    } else if (imageType === 'product_image') {
      baseConfig.targetDimensions = { width: 1024, height: 1024 } // Square aspect ratio
      baseConfig.outputFormat = 'png' // Better for products with transparency
      baseConfig.compressionQuality = 95 // Higher quality for products
    }

    return { ...baseConfig, ...overrides }
  }

  private evaluatePersonPhotoSuccess(
    qualityAssessment: any,
    poseAnalysis: any,
    config: PreprocessingConfig
  ): boolean {
    // Quality requirements
    if (!qualityAssessment.passesMinRequirements) {
      return false
    }

    if (qualityAssessment.score < config.minQualityScore) {
      return false
    }

    // Pose requirements
    if (config.enablePoseDetection && poseAnalysis) {
      if (!poseAnalysis.suitableForVTON) {
        return false
      }

      // No high-severity pose issues
      if (poseAnalysis.issues.some((issue: any) => issue.severity === 'high')) {
        return false
      }
    }

    return true
  }

  private evaluateProductImageSuccess(
    qualityAssessment: any,
    segmentationAnalysis: any,
    config: PreprocessingConfig
  ): boolean {
    // Quality requirements
    if (!qualityAssessment.passesMinRequirements) {
      return false
    }

    if (qualityAssessment.score < config.minQualityScore) {
      return false
    }

    // Segmentation requirements
    if (config.enableSegmentation && segmentationAnalysis) {
      if (segmentationAnalysis.segments.length === 0) {
        return false
      }

      if (segmentationAnalysis.segmentationQuality < 50) {
        return false
      }

      // No high-severity segmentation issues
      if (segmentationAnalysis.issues.some((issue: any) => issue.severity === 'high')) {
        return false
      }
    }

    return true
  }

  private collectIssues(
    qualityAssessment: any,
    poseAnalysis?: any,
    segmentationAnalysis?: any
  ): { errors: string[], warnings: string[] } {
    const errors: string[] = []
    const warnings: string[] = []

    // Quality issues
    for (const issue of qualityAssessment.issues || []) {
      if (issue.severity === 'high') {
        errors.push(`Image quality: ${issue.description}`)
      } else if (issue.severity === 'medium') {
        warnings.push(`Image quality: ${issue.description}`)
      }
    }

    // Pose issues
    if (poseAnalysis) {
      for (const issue of poseAnalysis.issues || []) {
        if (issue.severity === 'high') {
          errors.push(`Pose detection: ${issue.description}`)
        } else if (issue.severity === 'medium') {
          warnings.push(`Pose detection: ${issue.description}`)
        }
      }
    }

    // Segmentation issues
    if (segmentationAnalysis) {
      for (const issue of segmentationAnalysis.issues || []) {
        if (issue.severity === 'high') {
          errors.push(`Segmentation: ${issue.description}`)
        } else if (issue.severity === 'medium') {
          warnings.push(`Segmentation: ${issue.description}`)
        }
      }
    }

    return { errors, warnings }
  }

  private getErrorMetadata(): ProcessedImageMetadata {
    return {
      original: {
        dimensions: { width: 0, height: 0 },
        fileSize: 0,
        format: 'unknown',
      },
      processed: {
        dimensions: { width: 0, height: 0 },
        fileSize: 0,
        format: 'unknown',
      },
      transformations: [],
    }
  }

  // Utility methods

  async validateImage(imageBuffer: Buffer): Promise<boolean> {
    try {
      const info = await ImageProcessor.getImageInfo(imageBuffer)
      return info.dimensions.width > 0 && info.dimensions.height > 0
    } catch {
      return false
    }
  }

  async getImageInfo(imageBuffer: Buffer) {
    return ImageProcessor.getImageInfo(imageBuffer)
  }

  async createThumbnail(imageBuffer: Buffer, size: number = 200) {
    return ImageProcessor.createThumbnail(imageBuffer, size)
  }

  // Service configuration
  configureQualityAnalyzer(minQualityScore: number) {
    // Could extend ImageQualityAnalyzer to accept config
  }

  configurePoseDetection(config: any) {
    if (this.poseDetectionService instanceof MediaPipePoseDetectionService) {
      this.poseDetectionService.setConfig(config)
    }
  }

  configureSegmentation(config: any) {
    if (this.segmentationService instanceof SAM2SegmentationService) {
      this.segmentationService.setConfig(config)
    }
  }

  // Model management
  async loadModels(): Promise<void> {
    console.log('Loading AI models...')
    
    const loadPromises: Promise<void>[] = []

    // Load pose detection model
    if (this.poseDetectionService instanceof MediaPipePoseDetectionService) {
      loadPromises.push(this.poseDetectionService.loadModel())
    }

    // Load segmentation model
    if (this.segmentationService instanceof SAM2SegmentationService) {
      loadPromises.push(this.segmentationService.loadModel('/models/sam2_hiera_large.pt'))
    }

    await Promise.all(loadPromises)
    console.log('All AI models loaded successfully')
  }

  async warmupModels(): Promise<void> {
    console.log('Warming up AI models...')
    
    const warmupPromises: Promise<void>[] = []

    if (this.poseDetectionService instanceof MediaPipePoseDetectionService) {
      warmupPromises.push(this.poseDetectionService.warmupModel())
    }

    if (this.segmentationService instanceof SAM2SegmentationService) {
      warmupPromises.push(this.segmentationService.warmupModel())
    }

    await Promise.all(warmupPromises)
    console.log('All AI models warmed up')
  }
}

// Factory function
export function createImagePreprocessingService(): ImagePreprocessingService {
  return new ImagePreprocessingService()
}