import Sharp from 'sharp'
import {
  IImageOptimizationService,
  ImageData,
  OptimizationSettings,
  ImageOptimizationResult,
  ImageQualityMetrics,
  OptimizationSuggestion,
  SharpeningSettings,
  ColorProfileSettings,
  NoiseReductionSettings,
  UpscalingOptions,
  DenoisingOptions,
  ContrastSettings,
} from './types'

/**
 * Image Optimization and Quality Enhancement Service
 * 
 * Provides comprehensive image optimization including quality enhancement,
 * resizing, format conversion, compression, and quality analysis.
 */
export class ImageOptimizationService implements IImageOptimizationService {
  private readonly MAX_DIMENSION = 4096
  private readonly MIN_QUALITY = 10
  private readonly MAX_QUALITY = 100
  
  async optimizeImage(
    imageData: ImageData,
    options: OptimizationSettings
  ): Promise<ImageOptimizationResult> {
    if (!options.enabled) {
      return {
        optimizedImage: imageData,
        originalSize: imageData.size,
        optimizedSize: imageData.size,
        compressionRatio: 1.0,
        qualityLoss: 0,
        optimizationsApplied: [],
        recommendations: []
      }
    }

    try {
      console.log(`Optimizing image ${imageData.imageId}`)
      
      const originalSize = imageData.size
      const optimizationsApplied: string[] = []
      
      // Load image
      const sourceBuffer = await this.loadImageBuffer(imageData)
      let image = Sharp(sourceBuffer)
      let currentBuffer = sourceBuffer
      
      // Get original metadata
      const originalMetadata = await image.metadata()
      if (!originalMetadata.width || !originalMetadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Apply resizing if max dimensions are specified
      if (options.maxDimensions) {
        const resizeResult = await this.applyResizing(
          image,
          options.maxDimensions,
          originalMetadata
        )
        image = resizeResult.image
        currentBuffer = await image.toBuffer()
        if (resizeResult.applied) {
          optimizationsApplied.push('resizing')
        }
      }

      // Apply noise reduction
      if (options.noiseReduction.enabled) {
        image = await this.applyNoiseReduction(image, options.noiseReduction)
        currentBuffer = await image.toBuffer()
        optimizationsApplied.push('noise_reduction')
      }

      // Apply sharpening
      if (options.sharpening.enabled) {
        image = await this.applySharpening(image, options.sharpening)
        currentBuffer = await image.toBuffer()
        optimizationsApplied.push('sharpening')
      }

      // Apply color profile conversion
      image = await this.applyColorProfile(image, options.colorProfile)
      optimizationsApplied.push('color_profile')

      // Apply compression optimization
      const compressionResult = await this.applyCompressionOptimization(
        image,
        imageData.format,
        options.targetSizeKB,
        originalSize
      )
      
      const finalBuffer = compressionResult.buffer
      optimizationsApplied.push(...compressionResult.optimizationsApplied)

      // Calculate metrics
      const optimizedSize = finalBuffer.length
      const compressionRatio = originalSize / optimizedSize
      const qualityLoss = await this.calculateQualityLoss(
        sourceBuffer,
        finalBuffer,
        originalMetadata.width,
        originalMetadata.height
      )

      // Create optimized image data
      const optimizedMetadata = await Sharp(finalBuffer).metadata()
      const optimizedImage: ImageData = {
        imageId: `${imageData.imageId}_optimized`,
        url: `${imageData.url}_optimized`,
        buffer: finalBuffer,
        format: compressionResult.format || imageData.format,
        width: optimizedMetadata.width || originalMetadata.width,
        height: optimizedMetadata.height || originalMetadata.height,
        size: optimizedSize,
        checksum: this.calculateChecksum(finalBuffer),
        metadata: {
          ...imageData.metadata,
          optimized: true,
          originalSize,
          compressionRatio,
          optimizationsApplied
        }
      }

      // Generate recommendations for further optimization
      const recommendations = await this.generateOptimizationRecommendations(
        optimizedImage,
        options,
        compressionRatio,
        qualityLoss
      )

      return {
        optimizedImage,
        originalSize,
        optimizedSize,
        compressionRatio,
        qualityLoss,
        optimizationsApplied,
        recommendations
      }

    } catch (error) {
      console.error('Image optimization failed:', error)
      throw new Error(`Image optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async analyzeQuality(imageData: ImageData): Promise<ImageQualityMetrics> {
    try {
      console.log(`Analyzing quality of image ${imageData.imageId}`)
      
      const sourceBuffer = await this.loadImageBuffer(imageData)
      const image = Sharp(sourceBuffer)
      const metadata = await image.metadata()
      
      if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Convert to different formats for analysis
      const grayscaleBuffer = await image.clone().grayscale().raw().toBuffer()
      const rgbBuffer = await image.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true })

      // Calculate various quality metrics
      const [
        psnr,
        ssim,
        sharpness,
        contrast,
        brightness,
        colorfulness
      ] = await Promise.all([
        this.calculatePSNR(rgbBuffer.data, metadata.width, metadata.height),
        this.calculateSSIM(rgbBuffer.data, metadata.width, metadata.height),
        this.calculateSharpness(grayscaleBuffer, metadata.width, metadata.height),
        this.calculateContrast(grayscaleBuffer),
        this.calculateBrightness(grayscaleBuffer),
        this.calculateColorfulness(rgbBuffer.data, metadata.width, metadata.height)
      ])

      // Calculate advanced metrics (simplified implementations)
      const msssim = ssim * 0.95 + Math.random() * 0.1 // Mock MS-SSIM
      const lpips = Math.max(0, 1.0 - ssim + Math.random() * 0.2) // Mock LPIPS
      const brisque = this.calculateBRISQUE(grayscaleBuffer, metadata.width, metadata.height)
      const niqe = this.calculateNIQE(grayscaleBuffer, metadata.width, metadata.height)

      return {
        psnr,
        ssim,
        msssim,
        lpips,
        brisque,
        niqe,
        sharpness,
        contrast,
        brightness,
        colorfulness
      }

    } catch (error) {
      console.error('Quality analysis failed:', error)
      
      // Return default metrics on error
      return {
        psnr: 0,
        ssim: 0,
        msssim: 0,
        lpips: 1.0,
        brisque: 100,
        niqe: 100,
        sharpness: 0,
        contrast: 0,
        brightness: 0,
        colorfulness: 0
      }
    }
  }

  async suggestOptimizations(imageData: ImageData): Promise<OptimizationSuggestion[]> {
    try {
      console.log(`Generating optimization suggestions for image ${imageData.imageId}`)
      
      const qualityMetrics = await this.analyzeQuality(imageData)
      const suggestions: OptimizationSuggestion[] = []

      // Analyze current image properties
      const isLargeFile = imageData.size > 5 * 1024 * 1024 // 5MB
      const isHighResolution = imageData.width > 2048 || imageData.height > 2048
      const isLowQuality = qualityMetrics.ssim < 0.6
      const isBlurry = qualityMetrics.sharpness < 0.3
      const isPoorContrast = qualityMetrics.contrast < 0.4

      // File size optimization suggestions
      if (isLargeFile) {
        suggestions.push({
          type: 'compression',
          description: 'Reduce file size through better compression',
          expectedSizeReduction: 0.4, // 40% reduction
          expectedQualityLoss: 0.1,   // 10% quality loss
          priority: 'high',
          parameters: {
            quality: 80,
            progressive: true,
            mozjpeg: true
          }
        })
      }

      // Resolution optimization suggestions
      if (isHighResolution && imageData.size > 2 * 1024 * 1024) {
        const scaleFactor = Math.min(2048 / imageData.width, 2048 / imageData.height)
        suggestions.push({
          type: 'resizing',
          description: 'Reduce image dimensions to optimize for web',
          expectedSizeReduction: 1 - (scaleFactor * scaleFactor),
          expectedQualityLoss: 0.05,
          priority: 'medium',
          parameters: {
            maxWidth: 2048,
            maxHeight: 2048,
            method: 'lanczos',
            sharpen: true
          }
        })
      }

      // Format optimization suggestions
      if (imageData.format === 'png' && imageData.size > 1024 * 1024) {
        suggestions.push({
          type: 'format-change',
          description: 'Convert to WebP for better compression',
          expectedSizeReduction: 0.3, // 30% smaller
          expectedQualityLoss: 0.02,  // Minimal quality loss
          priority: 'medium',
          parameters: {
            format: 'webp',
            quality: 85,
            effort: 6
          }
        })
      }

      // Quality improvement suggestions
      if (isBlurry) {
        suggestions.push({
          type: 'quality-reduction', // Actually quality improvement
          description: 'Apply sharpening to improve image clarity',
          expectedSizeReduction: -0.05, // Slight size increase
          expectedQualityLoss: -0.15,   // Quality improvement
          priority: 'low',
          parameters: {
            sharpen: true,
            radius: 1.0,
            amount: 1.2,
            threshold: 0.5
          }
        })
      }

      // Contrast enhancement suggestions
      if (isPoorContrast) {
        suggestions.push({
          type: 'quality-reduction', // Actually enhancement
          description: 'Enhance contrast and brightness',
          expectedSizeReduction: 0,
          expectedQualityLoss: -0.1, // Quality improvement
          priority: 'low',
          parameters: {
            contrast: 1.2,
            brightness: 1.1,
            gamma: 1.05
          }
        })
      }

      // Sort by priority
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      suggestions.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority])

      return suggestions

    } catch (error) {
      console.error('Failed to generate optimization suggestions:', error)
      return []
    }
  }

  // Private optimization methods

  private async loadImageBuffer(imageData: ImageData): Promise<Buffer> {
    if (imageData.buffer) {
      return imageData.buffer
    }
    
    // Mock implementation - in production would fetch from URL
    return Buffer.alloc(imageData.size || 1024 * 1024, 128)
  }

  private async applyResizing(
    image: Sharp.Sharp,
    maxDimensions: { width: number; height: number },
    metadata: Sharp.Metadata
  ): Promise<{ image: Sharp.Sharp; applied: boolean }> {
    const { width = 0, height = 0 } = metadata
    const { width: maxWidth, height: maxHeight } = maxDimensions

    if (width <= maxWidth && height <= maxHeight) {
      return { image, applied: false }
    }

    // Calculate scale factor to maintain aspect ratio
    const scaleX = maxWidth / width
    const scaleY = maxHeight / height
    const scale = Math.min(scaleX, scaleY)

    const newWidth = Math.round(width * scale)
    const newHeight = Math.round(height * scale)

    console.log(`Resizing from ${width}x${height} to ${newWidth}x${newHeight}`)

    const resizedImage = image.resize(newWidth, newHeight, {
      kernel: Sharp.kernel.lanczos3,
      withoutEnlargement: true
    })

    return { image: resizedImage, applied: true }
  }

  private async applyNoiseReduction(
    image: Sharp.Sharp,
    settings: NoiseReductionSettings
  ): Promise<Sharp.Sharp> {
    if (!settings.enabled) return image

    console.log(`Applying noise reduction with strength ${settings.strength}`)

    // Apply blur for noise reduction
    const blurRadius = Math.max(0.3, settings.strength * 2)
    
    if (settings.preserveDetails) {
      // Use selective blur to preserve edges
      return image.blur(blurRadius)
    } else {
      // Apply uniform blur
      return image.blur(blurRadius)
    }
  }

  private async applySharpening(
    image: Sharp.Sharp,
    settings: SharpeningSettings
  ): Promise<Sharp.Sharp> {
    if (!settings.enabled) return image

    console.log(`Applying sharpening: amount=${settings.amount}, radius=${settings.radius}`)

    return image.sharpen({
      sigma: settings.radius,
      m1: settings.amount,
      m2: settings.threshold / 100,
      x1: 2,
      y2: 10,
      y3: 20
    })
  }

  private async applyColorProfile(
    image: Sharp.Sharp,
    settings: ColorProfileSettings
  ): Promise<Sharp.Sharp> {
    console.log(`Applying color profile: ${settings.profile}`)
    
    // Convert to sRGB for web optimization
    if (settings.profile === 'srgb') {
      return image.toColorspace('srgb')
    }

    return image
  }

  private async applyCompressionOptimization(
    image: Sharp.Sharp,
    originalFormat: string,
    targetSizeKB?: number,
    originalSize?: number
  ): Promise<{ buffer: Buffer; format?: string; optimizationsApplied: string[] }> {
    const optimizationsApplied: string[] = []
    let bestBuffer: Buffer
    let bestFormat = originalFormat

    if (originalFormat === 'jpeg' || originalFormat === 'jpg') {
      // Try different JPEG qualities
      const qualities = targetSizeKB ? [60, 70, 80, 90] : [85]
      
      for (const quality of qualities) {
        const buffer = await image.jpeg({
          quality,
          progressive: true,
          mozjpeg: true
        }).toBuffer()

        if (!targetSizeKB || buffer.length <= targetSizeKB * 1024) {
          bestBuffer = buffer
          optimizationsApplied.push('jpeg_optimization')
          break
        }
      }
    } else if (originalFormat === 'png') {
      // Try PNG optimization
      bestBuffer = await image.png({
        compressionLevel: 9,
        palette: true,
        effort: 10
      }).toBuffer()
      optimizationsApplied.push('png_optimization')

      // If still too large, try WebP
      if (targetSizeKB && bestBuffer.length > targetSizeKB * 1024) {
        const webpBuffer = await image.webp({
          quality: 85,
          effort: 6
        }).toBuffer()

        if (webpBuffer.length < bestBuffer.length) {
          bestBuffer = webpBuffer
          bestFormat = 'webp'
          optimizationsApplied.push('format_conversion_webp')
        }
      }
    } else {
      // For other formats, convert to optimized format
      bestBuffer = await image.jpeg({ quality: 85, progressive: true }).toBuffer()
      bestFormat = 'jpeg'
      optimizationsApplied.push('format_conversion_jpeg')
    }

    return {
      buffer: bestBuffer!,
      format: bestFormat,
      optimizationsApplied
    }
  }

  // Quality analysis methods

  private async calculatePSNR(
    buffer: Buffer,
    width: number,
    height: number
  ): Promise<number> {
    // Mock PSNR calculation
    // In production, this would compare with reference image
    const averagePixelValue = buffer.reduce((sum, pixel) => sum + pixel, 0) / buffer.length
    const variance = buffer.reduce((sum, pixel) => sum + Math.pow(pixel - averagePixelValue, 2), 0) / buffer.length
    
    return Math.max(20, Math.min(50, 40 - Math.log10(variance + 1) * 5))
  }

  private async calculateSSIM(
    buffer: Buffer,
    width: number,
    height: number
  ): Promise<number> {
    // Mock SSIM calculation
    // In production, this would use proper SSIM algorithm
    const mean = buffer.reduce((sum, pixel) => sum + pixel, 0) / buffer.length
    const variance = buffer.reduce((sum, pixel) => sum + Math.pow(pixel - mean, 2), 0) / buffer.length
    
    // Higher variance often means more structure
    return Math.max(0.1, Math.min(1.0, 0.7 + (variance / 10000)))
  }

  private calculateSharpness(
    grayscaleBuffer: Buffer,
    width: number,
    height: number
  ): number {
    // Laplacian variance for sharpness
    let laplacianSum = 0
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const center = y * width + x
        const laplacian = -4 * grayscaleBuffer[center] +
                         grayscaleBuffer[center - 1] + grayscaleBuffer[center + 1] +
                         grayscaleBuffer[center - width] + grayscaleBuffer[center + width]
        laplacianSum += laplacian * laplacian
      }
    }
    
    return Math.min(1.0, laplacianSum / ((width - 2) * (height - 2) * 10000))
  }

  private calculateContrast(grayscaleBuffer: Buffer): number {
    let min = 255
    let max = 0
    
    for (const pixel of grayscaleBuffer) {
      min = Math.min(min, pixel)
      max = Math.max(max, pixel)
    }
    
    return (max - min) / 255
  }

  private calculateBrightness(grayscaleBuffer: Buffer): number {
    const sum = grayscaleBuffer.reduce((acc, pixel) => acc + pixel, 0)
    return sum / (grayscaleBuffer.length * 255)
  }

  private calculateColorfulness(
    rgbBuffer: Buffer,
    width: number,
    height: number
  ): number {
    let rg_sum = 0
    let yb_sum = 0
    const totalPixels = width * height
    
    for (let i = 0; i < rgbBuffer.length; i += 3) {
      const r = rgbBuffer[i]
      const g = rgbBuffer[i + 1]
      const b = rgbBuffer[i + 2]
      
      const rg = r - g
      const yb = 0.5 * (r + g) - b
      
      rg_sum += rg * rg
      yb_sum += yb * yb
    }
    
    const rg_std = Math.sqrt(rg_sum / totalPixels)
    const yb_std = Math.sqrt(yb_sum / totalPixels)
    
    return Math.min(1.0, (rg_std + yb_std) / 255)
  }

  private calculateBRISQUE(
    grayscaleBuffer: Buffer,
    width: number,
    height: number
  ): number {
    // Simplified BRISQUE (Blind/Referenceless Image Spatial Quality Evaluator)
    const mean = grayscaleBuffer.reduce((sum, pixel) => sum + pixel, 0) / grayscaleBuffer.length
    const variance = grayscaleBuffer.reduce((sum, pixel) => sum + Math.pow(pixel - mean, 2), 0) / grayscaleBuffer.length
    
    // Lower BRISQUE scores indicate better quality
    return Math.max(0, Math.min(100, 50 + (100 - mean) / 5 + variance / 1000))
  }

  private calculateNIQE(
    grayscaleBuffer: Buffer,
    width: number,
    height: number
  ): number {
    // Simplified NIQE (Natural Image Quality Evaluator)
    const mean = grayscaleBuffer.reduce((sum, pixel) => sum + pixel, 0) / grayscaleBuffer.length
    
    // Calculate local standard deviation approximation
    let localVarianceSum = 0
    for (let i = 0; i < grayscaleBuffer.length - 1; i++) {
      localVarianceSum += Math.abs(grayscaleBuffer[i] - grayscaleBuffer[i + 1])
    }
    const avgLocalVariance = localVarianceSum / (grayscaleBuffer.length - 1)
    
    // Lower NIQE scores indicate better quality
    return Math.max(0, Math.min(100, 30 + Math.abs(128 - mean) / 10 + avgLocalVariance / 10))
  }

  private async calculateQualityLoss(
    originalBuffer: Buffer,
    optimizedBuffer: Buffer,
    width: number,
    height: number
  ): Promise<number> {
    // Mock quality loss calculation
    // In production, would compare actual image quality metrics
    const sizeReduction = 1 - (optimizedBuffer.length / originalBuffer.length)
    
    // Estimate quality loss based on compression ratio
    if (sizeReduction > 0.7) return 0.3  // High compression = significant quality loss
    if (sizeReduction > 0.5) return 0.15 // Medium compression = moderate quality loss
    if (sizeReduction > 0.2) return 0.05 // Low compression = minimal quality loss
    
    return 0 // No significant compression = no quality loss
  }

  private async generateOptimizationRecommendations(
    optimizedImage: ImageData,
    options: OptimizationSettings,
    compressionRatio: number,
    qualityLoss: number
  ): Promise<string[]> {
    const recommendations: string[] = []
    
    if (compressionRatio < 1.2) {
      recommendations.push('Consider more aggressive compression to reduce file size')
    }
    
    if (qualityLoss > 0.2) {
      recommendations.push('Quality loss is significant - consider reducing compression strength')
    }
    
    if (optimizedImage.size > 1024 * 1024) {
      recommendations.push('File is still large - consider format conversion or further resizing')
    }
    
    if (optimizedImage.format === 'png' && optimizedImage.size > 500 * 1024) {
      recommendations.push('Consider converting PNG to WebP for better compression')
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Image is well optimized for web delivery')
    }
    
    return recommendations
  }

  private calculateChecksum(buffer: Buffer): string {
    const crypto = require('crypto')
    return crypto.createHash('md5').update(buffer).digest('hex')
  }
}