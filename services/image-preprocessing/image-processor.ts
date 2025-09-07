import sharp, { Sharp } from 'sharp'
import {
  IImageProcessor,
  PreprocessingConfig,
  ProcessedImageMetadata,
  ImageTransformation,
  TransformationType,
  ImageDimensions,
  ExifData,
} from './types'

export class ImageProcessor implements IImageProcessor {
  async processImage(
    imageBuffer: Buffer,
    config: PreprocessingConfig
  ): Promise<{
    processedBuffer: Buffer
    metadata: ProcessedImageMetadata
    transformations: ImageTransformation[]
  }> {
    const startTime = Date.now()
    const transformations: ImageTransformation[] = []

    try {
      // Load image with Sharp
      let sharpInstance = sharp(imageBuffer)
      const originalMetadata = await sharpInstance.metadata()

      // Extract EXIF data before processing
      const exifData = this.extractExifData(originalMetadata)
      
      // Get original dimensions
      const originalDimensions: ImageDimensions = {
        width: originalMetadata.width || 0,
        height: originalMetadata.height || 0,
      }

      // Handle EXIF orientation (auto-rotate)
      let rotationApplied = 0
      if (config.enableExifProcessing && originalMetadata.orientation) {
        sharpInstance = sharpInstance.rotate() // Auto-rotate based on EXIF
        rotationApplied = this.getRotationFromOrientation(originalMetadata.orientation)
        
        if (rotationApplied !== 0) {
          transformations.push({
            type: TransformationType.ROTATE,
            parameters: { degrees: rotationApplied, automatic: true },
            appliedAt: new Date(),
          })
        }
      }

      // Resize to target dimensions while maintaining aspect ratio
      const targetDimensions = this.calculateTargetDimensions(
        originalDimensions,
        config.targetDimensions
      )

      if (targetDimensions.width !== originalDimensions.width || 
          targetDimensions.height !== originalDimensions.height) {
        sharpInstance = sharpInstance.resize(
          targetDimensions.width,
          targetDimensions.height,
          {
            fit: 'inside',
            withoutEnlargement: true,
          }
        )

        transformations.push({
          type: TransformationType.RESIZE,
          parameters: {
            width: targetDimensions.width,
            height: targetDimensions.height,
            fit: 'inside',
          },
          appliedAt: new Date(),
        })
      }

      // Format conversion and compression
      let outputBuffer: Buffer
      const finalDimensions = { ...targetDimensions }

      switch (config.outputFormat) {
        case 'jpeg':
          outputBuffer = await sharpInstance
            .jpeg({ 
              quality: config.compressionQuality,
              progressive: true,
              mozjpeg: true,
            })
            .toBuffer()
          break

        case 'png':
          outputBuffer = await sharpInstance
            .png({ 
              quality: config.compressionQuality,
              compressionLevel: 9,
              progressive: true,
            })
            .toBuffer()
          break

        case 'webp':
          outputBuffer = await sharpInstance
            .webp({ 
              quality: config.compressionQuality,
              effort: 6,
            })
            .toBuffer()
          break

        default:
          throw new Error(`Unsupported output format: ${config.outputFormat}`)
      }

      // Get final metadata
      const finalMetadata = await sharp(outputBuffer).metadata()
      finalDimensions.width = finalMetadata.width || targetDimensions.width
      finalDimensions.height = finalMetadata.height || targetDimensions.height

      transformations.push({
        type: TransformationType.FORMAT_CONVERT,
        parameters: {
          format: config.outputFormat,
          quality: config.compressionQuality,
        },
        appliedAt: new Date(),
      })

      // Check file size constraint
      if (outputBuffer.length > config.maxFileSize) {
        // Re-compress with lower quality
        const adjustedQuality = Math.max(50, Math.floor(config.compressionQuality * 0.8))
        outputBuffer = await this.recompressToSize(
          sharpInstance,
          config.outputFormat,
          config.maxFileSize,
          adjustedQuality
        )

        transformations.push({
          type: TransformationType.COMPRESS,
          parameters: {
            targetSize: config.maxFileSize,
            adjustedQuality,
            reason: 'size_constraint',
          },
          appliedAt: new Date(),
        })
      }

      const metadata: ProcessedImageMetadata = {
        original: {
          dimensions: originalDimensions,
          fileSize: imageBuffer.length,
          format: originalMetadata.format || 'unknown',
          colorSpace: originalMetadata.space,
          orientation: originalMetadata.orientation,
        },
        processed: {
          dimensions: finalDimensions,
          fileSize: outputBuffer.length,
          format: config.outputFormat,
          compressionQuality: config.compressionQuality,
          rotationApplied: rotationApplied || undefined,
        },
        transformations,
      }

      return {
        processedBuffer: outputBuffer,
        metadata,
        transformations,
      }
    } catch (error) {
      throw new Error(`Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private extractExifData(metadata: sharp.Metadata): ExifData | undefined {
    if (!metadata.exif) {
      return undefined
    }

    const exif: ExifData = {
      orientation: metadata.orientation,
      width: metadata.width,
      height: metadata.height,
      colorSpace: metadata.space,
    }

    // Additional EXIF parsing would go here
    // This is a simplified version - in production, you'd use exif-parser or similar
    try {
      // Basic EXIF extraction
      if (metadata.density) {
        // Handle DPI/resolution info
      }
    } catch (error) {
      console.warn('Failed to parse EXIF data:', error)
    }

    return exif
  }

  private getRotationFromOrientation(orientation: number): number {
    // EXIF orientation to rotation degrees mapping
    const rotationMap: Record<number, number> = {
      1: 0,   // Normal
      2: 0,   // Flip horizontal
      3: 180, // Rotate 180
      4: 180, // Flip vertical
      5: 90,  // Rotate 90 CW + flip
      6: 90,  // Rotate 90 CW
      7: 270, // Rotate 90 CCW + flip
      8: 270, // Rotate 90 CCW
    }

    return rotationMap[orientation] || 0
  }

  private calculateTargetDimensions(
    original: ImageDimensions,
    target: ImageDimensions
  ): ImageDimensions {
    const originalAspectRatio = original.width / original.height
    const targetAspectRatio = target.width / target.height

    let width: number
    let height: number

    if (originalAspectRatio > targetAspectRatio) {
      // Image is wider, fit to width
      width = Math.min(target.width, original.width)
      height = Math.round(width / originalAspectRatio)
    } else {
      // Image is taller, fit to height
      height = Math.min(target.height, original.height)
      width = Math.round(height * originalAspectRatio)
    }

    // Ensure even dimensions for video compatibility
    width = Math.floor(width / 2) * 2
    height = Math.floor(height / 2) * 2

    return { width, height }
  }

  private async recompressToSize(
    sharpInstance: Sharp,
    format: string,
    maxSize: number,
    startingQuality: number
  ): Promise<Buffer> {
    let quality = startingQuality
    let buffer: Buffer

    // Binary search for optimal quality
    let minQuality = 10
    let maxQuality = startingQuality

    while (minQuality <= maxQuality) {
      quality = Math.floor((minQuality + maxQuality) / 2)

      switch (format) {
        case 'jpeg':
          buffer = await sharpInstance.jpeg({ quality }).toBuffer()
          break
        case 'png':
          buffer = await sharpInstance.png({ quality }).toBuffer()
          break
        case 'webp':
          buffer = await sharpInstance.webp({ quality }).toBuffer()
          break
        default:
          throw new Error(`Unsupported format for recompression: ${format}`)
      }

      if (buffer.length <= maxSize) {
        minQuality = quality + 1
      } else {
        maxQuality = quality - 1
      }

      // Prevent infinite loop
      if (maxQuality - minQuality < 5) {
        break
      }
    }

    // Final compression with the best quality found
    switch (format) {
      case 'jpeg':
        return sharpInstance.jpeg({ quality: Math.max(minQuality - 1, 10) }).toBuffer()
      case 'png':
        return sharpInstance.png({ quality: Math.max(minQuality - 1, 10) }).toBuffer()
      case 'webp':
        return sharpInstance.webp({ quality: Math.max(minQuality - 1, 10) }).toBuffer()
      default:
        throw new Error(`Unsupported format: ${format}`)
    }
  }

  // Utility methods
  static async getImageInfo(buffer: Buffer): Promise<{
    dimensions: ImageDimensions
    format: string
    fileSize: number
    colorSpace?: string
    hasAlpha: boolean
  }> {
    const metadata = await sharp(buffer).metadata()
    
    return {
      dimensions: {
        width: metadata.width || 0,
        height: metadata.height || 0,
      },
      format: metadata.format || 'unknown',
      fileSize: buffer.length,
      colorSpace: metadata.space,
      hasAlpha: metadata.hasAlpha || false,
    }
  }

  static async convertFormat(
    buffer: Buffer,
    targetFormat: 'jpeg' | 'png' | 'webp',
    quality: number = 90
  ): Promise<Buffer> {
    const sharpInstance = sharp(buffer)

    switch (targetFormat) {
      case 'jpeg':
        return sharpInstance.jpeg({ quality }).toBuffer()
      case 'png':
        return sharpInstance.png({ quality }).toBuffer()
      case 'webp':
        return sharpInstance.webp({ quality }).toBuffer()
      default:
        throw new Error(`Unsupported target format: ${targetFormat}`)
    }
  }

  static async createThumbnail(
    buffer: Buffer,
    size: number,
    format: 'jpeg' | 'png' | 'webp' = 'jpeg'
  ): Promise<Buffer> {
    return sharp(buffer)
      .resize(size, size, {
        fit: 'cover',
        position: 'center',
      })
      [format]({ quality: 80 })
      .toBuffer()
  }
}