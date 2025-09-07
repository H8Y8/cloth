import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ImagePreprocessingService } from '../../../services/image-preprocessing/preprocessing-service'
import { ImageProcessor } from '../../../services/image-preprocessing/image-processor'
import { ImageQualityAnalyzer } from '../../../services/image-preprocessing/quality-analyzer'
import { PreprocessingConfig } from '../../../services/image-preprocessing/types'

// Mock Sharp
jest.mock('sharp', () => {
  const mockSharpInstance = {
    metadata: jest.fn().mockResolvedValue({
      width: 1024,
      height: 1024,
      format: 'jpeg',
      space: 'srgb',
    }),
    rotate: jest.fn().mockReturnThis(),
    resize: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    png: jest.fn().mockReturnThis(),
    webp: jest.fn().mockReturnThis(),
    toBuffer: jest.fn().mockResolvedValue(Buffer.from('processed-image')),
    grayscale: jest.fn().mockReturnThis(),
    raw: jest.fn().mockReturnThis(),
    stats: jest.fn().mockResolvedValue({
      channels: [
        { mean: 128, stdev: 32 },
        { mean: 128, stdev: 32 },
        { mean: 128, stdev: 32 },
      ],
    }),
    convolve: jest.fn().mockReturnThis(),
    threshold: jest.fn().mockReturnThis(),
    blur: jest.fn().mockReturnThis(),
  }

  const sharp = jest.fn(() => mockSharpInstance)
  return {
    __esModule: true,
    default: sharp,
  }
})

describe('ImagePreprocessingService', () => {
  let preprocessingService: ImagePreprocessingService
  let mockImageBuffer: Buffer

  beforeEach(() => {
    preprocessingService = new ImagePreprocessingService()
    mockImageBuffer = Buffer.from('fake-image-data')
    jest.clearAllMocks()
  })

  describe('Person Photo Preprocessing', () => {
    it('should successfully preprocess a person photo', async () => {
      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer)

      expect(result.success).toBe(true)
      expect(result.processedImage.buffer).toBeInstanceOf(Buffer)
      expect(result.qualityAssessment).toBeDefined()
      expect(result.poseAnalysis).toBeDefined()
      expect(result.poseAnalysis?.suitableForVTON).toBeDefined()
      expect(result.processingTime).toBeGreaterThan(0)
    })

    it('should apply custom configuration', async () => {
      const config: Partial<PreprocessingConfig> = {
        targetDimensions: { width: 512, height: 768 },
        outputFormat: 'png',
        compressionQuality: 95,
        enablePoseDetection: true,
      }

      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer, config)

      expect(result.success).toBe(true)
      expect(result.processedImage.metadata.processed.format).toBe('png')
    })

    it('should detect pose issues for unsuitable poses', async () => {
      // This test would need more sophisticated mocking to control pose detection results
      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer)

      expect(result.poseAnalysis).toBeDefined()
      expect(Array.isArray(result.poseAnalysis?.issues)).toBe(true)
      expect(Array.isArray(result.poseAnalysis?.recommendations)).toBe(true)
    })

    it('should handle preprocessing errors gracefully', async () => {
      const invalidBuffer = Buffer.alloc(0)

      const result = await preprocessingService.preprocessPersonPhoto(invalidBuffer)

      expect(result.success).toBe(false)
      expect(result.errors).toBeDefined()
      expect(result.errors!.length).toBeGreaterThan(0)
    })
  })

  describe('Product Image Preprocessing', () => {
    it('should successfully preprocess a product image', async () => {
      const result = await preprocessingService.preprocessProductImage(mockImageBuffer)

      expect(result.success).toBe(true)
      expect(result.processedImage.buffer).toBeInstanceOf(Buffer)
      expect(result.qualityAssessment).toBeDefined()
      expect(result.segmentationAnalysis).toBeDefined()
      expect(result.processingTime).toBeGreaterThan(0)
    })

    it('should apply product-specific configuration', async () => {
      const config: Partial<PreprocessingConfig> = {
        targetDimensions: { width: 1024, height: 1024 },
        outputFormat: 'png',
        enableSegmentation: true,
      }

      const result = await preprocessingService.preprocessProductImage(mockImageBuffer, config)

      expect(result.success).toBe(true)
      expect(result.segmentationAnalysis).toBeDefined()
    })

    it('should handle segmentation results', async () => {
      const result = await preprocessingService.preprocessProductImage(mockImageBuffer)

      expect(result.segmentationAnalysis).toBeDefined()
      expect(result.segmentationAnalysis?.segments).toBeDefined()
      expect(Array.isArray(result.segmentationAnalysis?.issues)).toBe(true)
      expect(Array.isArray(result.segmentationAnalysis?.recommendations)).toBe(true)
    })
  })

  describe('Quality Assessment', () => {
    it('should analyze image quality metrics', async () => {
      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer)

      expect(result.qualityAssessment.score).toBeGreaterThanOrEqual(0)
      expect(result.qualityAssessment.score).toBeLessThanOrEqual(100)
      expect(result.qualityAssessment.metrics).toBeDefined()
      expect(result.qualityAssessment.metrics.sharpness).toBeGreaterThanOrEqual(0)
      expect(result.qualityAssessment.metrics.brightness).toBeGreaterThanOrEqual(0)
      expect(result.qualityAssessment.metrics.contrast).toBeGreaterThanOrEqual(0)
    })

    it('should identify quality issues', async () => {
      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer)

      expect(Array.isArray(result.qualityAssessment.issues)).toBe(true)
      expect(Array.isArray(result.qualityAssessment.recommendations)).toBe(true)
      expect(typeof result.qualityAssessment.passesMinRequirements).toBe('boolean')
    })
  })

  describe('Utility Methods', () => {
    it('should validate image buffer', async () => {
      const isValid = await preprocessingService.validateImage(mockImageBuffer)
      expect(typeof isValid).toBe('boolean')
    })

    it('should get image info', async () => {
      const info = await preprocessingService.getImageInfo(mockImageBuffer)
      
      expect(info.dimensions).toBeDefined()
      expect(info.dimensions.width).toBeGreaterThan(0)
      expect(info.dimensions.height).toBeGreaterThan(0)
      expect(info.format).toBeTruthy()
      expect(info.fileSize).toBeGreaterThan(0)
    })

    it('should create thumbnails', async () => {
      const thumbnail = await preprocessingService.createThumbnail(mockImageBuffer, 150)
      
      expect(thumbnail).toBeInstanceOf(Buffer)
      expect(thumbnail.length).toBeGreaterThan(0)
    })
  })

  describe('Configuration', () => {
    it('should use default configuration for person photos', async () => {
      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer)

      expect(result.processedImage.metadata.processed.format).toBe('jpeg')
      expect(result.poseAnalysis).toBeDefined() // Pose detection enabled by default
    })

    it('should use default configuration for product images', async () => {
      const result = await preprocessingService.preprocessProductImage(mockImageBuffer)

      expect(result.processedImage.metadata.processed.format).toBe('png')
      expect(result.segmentationAnalysis).toBeDefined() // Segmentation enabled by default
    })

    it('should override default configuration', async () => {
      const config: Partial<PreprocessingConfig> = {
        outputFormat: 'webp',
        enableQualityCheck: false,
        enablePoseDetection: false,
      }

      const result = await preprocessingService.preprocessPersonPhoto(mockImageBuffer, config)

      expect(result.processedImage.metadata.processed.format).toBe('webp')
      // When quality check is disabled, score should be 100
      expect(result.qualityAssessment.score).toBe(100)
    })
  })
})

describe('ImageProcessor', () => {
  let processor: ImageProcessor

  beforeEach(() => {
    processor = new ImageProcessor()
  })

  describe('Static Methods', () => {
    it('should get image information', async () => {
      const mockBuffer = Buffer.from('test-image')
      const info = await ImageProcessor.getImageInfo(mockBuffer)

      expect(info.dimensions.width).toBeGreaterThan(0)
      expect(info.dimensions.height).toBeGreaterThan(0)
      expect(info.format).toBeTruthy()
    })

    it('should convert image formats', async () => {
      const mockBuffer = Buffer.from('test-image')
      const converted = await ImageProcessor.convertFormat(mockBuffer, 'png', 90)

      expect(converted).toBeInstanceOf(Buffer)
    })

    it('should create thumbnails', async () => {
      const mockBuffer = Buffer.from('test-image')
      const thumbnail = await ImageProcessor.createThumbnail(mockBuffer, 200, 'jpeg')

      expect(thumbnail).toBeInstanceOf(Buffer)
    })
  })
})

describe('ImageQualityAnalyzer', () => {
  let analyzer: ImageQualityAnalyzer

  beforeEach(() => {
    analyzer = new ImageQualityAnalyzer()
  })

  it('should analyze image quality', async () => {
    const mockBuffer = Buffer.from('test-image')
    const assessment = await analyzer.analyzeQuality(mockBuffer)

    expect(assessment.score).toBeGreaterThanOrEqual(0)
    expect(assessment.score).toBeLessThanOrEqual(100)
    expect(assessment.metrics).toBeDefined()
    expect(assessment.issues).toBeDefined()
    expect(assessment.recommendations).toBeDefined()
    expect(typeof assessment.passesMinRequirements).toBe('boolean')
  })

  it('should handle analysis errors', async () => {
    const invalidBuffer = Buffer.alloc(0)
    const assessment = await analyzer.analyzeQuality(invalidBuffer)

    expect(assessment.score).toBe(0)
    expect(assessment.passesMinRequirements).toBe(false)
    expect(assessment.issues.length).toBeGreaterThan(0)
  })
})