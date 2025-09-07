import Sharp from 'sharp'
import {
  IVisibleWatermarkService,
  ImageData,
  VisibleWatermarkConfig,
  VisibleWatermarkDetection,
  WatermarkPosition,
  WatermarkStyle,
  WatermarkBlendMode,
  BoundingBox,
} from './types'

/**
 * Visible Watermark Service
 * 
 * Handles adding, removing, and detecting visible watermarks on images
 * using advanced image processing techniques with Sharp.js.
 */
export class VisibleWatermarkService implements IVisibleWatermarkService {
  private readonly DEFAULT_FONT = 'Arial'
  private readonly MAX_IMAGE_SIZE = 4096 // Max dimension for processing

  async addWatermark(
    imageData: ImageData,
    config: VisibleWatermarkConfig
  ): Promise<ImageData> {
    if (!config.enabled) {
      return imageData
    }

    try {
      console.log(`Adding visible watermark to image ${imageData.imageId}`)
      
      // Load and validate source image
      const sourceBuffer = await this.loadImageBuffer(imageData)
      let image = Sharp(sourceBuffer)
      
      // Get image metadata
      const metadata = await image.metadata()
      if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Resize if image is too large
      if (metadata.width > this.MAX_IMAGE_SIZE || metadata.height > this.MAX_IMAGE_SIZE) {
        image = image.resize(this.MAX_IMAGE_SIZE, this.MAX_IMAGE_SIZE, {
          fit: 'inside',
          withoutEnlargement: false
        })
        const resizedMetadata = await image.metadata()
        metadata.width = resizedMetadata.width!
        metadata.height = resizedMetadata.height!
      }

      // Create watermark overlay
      const watermarkSvg = await this.createWatermarkSvg(config, metadata.width, metadata.height)
      
      // Convert SVG to buffer
      const watermarkBuffer = Buffer.from(watermarkSvg)
      
      // Calculate position
      const position = this.calculateWatermarkPosition(
        config.position,
        metadata.width,
        metadata.height,
        config.padding
      )

      // Apply watermark with blending
      const watermarkedBuffer = await image
        .composite([
          {
            input: watermarkBuffer,
            left: position.x,
            top: position.y,
            blend: this.mapBlendMode(config.blendMode)
          }
        ])
        .png({ quality: 90 })
        .toBuffer()

      // Create result image data
      const resultMetadata = await Sharp(watermarkedBuffer).metadata()
      
      return {
        imageId: `${imageData.imageId}_watermarked`,
        url: `${imageData.url}_watermarked`,
        buffer: watermarkedBuffer,
        format: 'png',
        width: resultMetadata.width || metadata.width,
        height: resultMetadata.height || metadata.height,
        size: watermarkedBuffer.length,
        checksum: this.calculateChecksum(watermarkedBuffer),
        metadata: {
          ...imageData.metadata,
          watermarked: true,
          watermarkConfig: config,
          originalImageId: imageData.imageId
        }
      }

    } catch (error) {
      console.error('Failed to add visible watermark:', error)
      throw new Error(`Watermark addition failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async removeWatermark(imageData: ImageData): Promise<ImageData> {
    try {
      console.log(`Attempting to remove visible watermark from image ${imageData.imageId}`)
      
      // First, detect if there's a watermark
      const detection = await this.detectWatermark(imageData)
      
      if (!detection.detected) {
        console.log('No visible watermark detected, returning original image')
        return imageData
      }

      // Load source image
      const sourceBuffer = await this.loadImageBuffer(imageData)
      let image = Sharp(sourceBuffer)
      
      const metadata = await image.metadata()
      if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Apply watermark removal techniques
      let processedBuffer = sourceBuffer
      
      for (const boundingBox of detection.boundingBoxes) {
        processedBuffer = await this.removeWatermarkFromRegion(
          processedBuffer,
          boundingBox,
          metadata.width,
          metadata.height
        )
      }

      // Create result image data
      const resultMetadata = await Sharp(processedBuffer).metadata()
      
      return {
        imageId: `${imageData.imageId}_dewatermarked`,
        url: `${imageData.url}_dewatermarked`,
        buffer: processedBuffer,
        format: imageData.format,
        width: resultMetadata.width || metadata.width,
        height: resultMetadata.height || metadata.height,
        size: processedBuffer.length,
        checksum: this.calculateChecksum(processedBuffer),
        metadata: {
          ...imageData.metadata,
          watermarkRemoved: true,
          removalConfidence: detection.confidence,
          originalImageId: imageData.imageId
        }
      }

    } catch (error) {
      console.error('Failed to remove visible watermark:', error)
      throw new Error(`Watermark removal failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async detectWatermark(imageData: ImageData): Promise<VisibleWatermarkDetection> {
    try {
      console.log(`Detecting visible watermark in image ${imageData.imageId}`)
      
      const sourceBuffer = await this.loadImageBuffer(imageData)
      const image = Sharp(sourceBuffer)
      const metadata = await image.metadata()
      
      if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Convert to grayscale for text detection
      const grayscaleBuffer = await image
        .grayscale()
        .normalize()
        .toBuffer()

      // Apply edge detection to find text regions
      const edgeBuffer = await Sharp(grayscaleBuffer)
        .convolve({
          width: 3,
          height: 3,
          kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1]
        })
        .toBuffer()

      // Analyze edge patterns for text-like structures
      const boundingBoxes = await this.analyzeTextRegions(edgeBuffer, metadata.width, metadata.height)
      
      // Calculate confidence based on detected regions
      const confidence = this.calculateDetectionConfidence(boundingBoxes, metadata.width, metadata.height)
      
      // Attempt to extract text from detected regions (mock implementation)
      let extractedText = undefined
      if (boundingBoxes.length > 0 && confidence > 0.5) {
        extractedText = await this.extractTextFromRegions(sourceBuffer, boundingBoxes)
      }

      return {
        detected: confidence > 0.3,
        confidence,
        boundingBoxes,
        text: extractedText,
        position: boundingBoxes.length > 0 ? this.inferWatermarkPosition(boundingBoxes[0], metadata.width, metadata.height) : undefined
      }

    } catch (error) {
      console.error('Failed to detect visible watermark:', error)
      return {
        detected: false,
        confidence: 0,
        boundingBoxes: []
      }
    }
  }

  // Private helper methods

  private async loadImageBuffer(imageData: ImageData): Promise<Buffer> {
    if (imageData.buffer) {
      return imageData.buffer
    }
    
    // In production, this would fetch from storage URL
    // For now, create a mock buffer
    return Buffer.from('mock-image-data')
  }

  private async createWatermarkSvg(
    config: VisibleWatermarkConfig,
    imageWidth: number,
    imageHeight: number
  ): Promise<string> {
    const fontSize = Math.floor(config.style.fontSize * config.scale)
    const rotation = config.rotation || 0
    
    // Calculate text dimensions (approximate)
    const textWidth = config.text.length * fontSize * 0.6
    const textHeight = fontSize * 1.2
    
    // Create SVG with text
    let svg = `
      <svg width="${textWidth + 20}" height="${textHeight + 20}" xmlns="http://www.w3.org/2000/svg">
        <defs>
    `

    // Add shadow filter if enabled
    if (config.style.shadow.enabled) {
      svg += `
        <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="${config.style.shadow.offsetX}" dy="${config.style.shadow.offsetY}" 
                        stdDeviation="${config.style.shadow.blur}" flood-color="${config.style.shadow.color}"
                        flood-opacity="${config.style.shadow.opacity}"/>
        </filter>
      `
    }

    svg += `
        </defs>
    `

    // Add background if enabled
    if (config.style.background?.enabled) {
      const bg = config.style.background
      svg += `
        <rect x="0" y="0" width="100%" height="100%" 
              fill="${bg.color}" opacity="${bg.opacity}" 
              rx="${bg.borderRadius}" ry="${bg.borderRadius}"/>
      `
    }

    // Add text element
    svg += `
        <text x="50%" y="50%" 
              text-anchor="middle" 
              dominant-baseline="middle"
              font-family="${config.style.fontFamily || this.DEFAULT_FONT}"
              font-size="${fontSize}px"
              font-weight="${config.style.fontWeight || 'normal'}"
              fill="${config.style.color}"
              opacity="${config.opacity}"
              transform="rotate(${rotation} ${textWidth/2 + 10} ${textHeight/2 + 10})"
              ${config.style.shadow.enabled ? 'filter="url(#shadow)"' : ''}
              ${config.style.strokeColor ? `stroke="${config.style.strokeColor}" stroke-width="${config.style.strokeWidth || 1}"` : ''}
        >
          ${this.escapeHtml(config.text)}
        </text>
      </svg>
    `

    return svg
  }

  private calculateWatermarkPosition(
    position: WatermarkPosition,
    imageWidth: number,
    imageHeight: number,
    padding: { top: number; right: number; bottom: number; left: number }
  ): { x: number; y: number } {
    let x = 0
    let y = 0

    // Handle horizontal positioning
    switch (position.horizontal) {
      case 'left':
        x = padding.left
        break
      case 'center':
        x = imageWidth / 2
        break
      case 'right':
        x = imageWidth - padding.right
        break
      case 'custom':
        x = (position.customX || 0) * imageWidth
        break
    }

    // Handle vertical positioning
    switch (position.vertical) {
      case 'top':
        y = padding.top
        break
      case 'center':
        y = imageHeight / 2
        break
      case 'bottom':
        y = imageHeight - padding.bottom
        break
      case 'custom':
        y = (position.customY || 0) * imageHeight
        break
    }

    return { x: Math.max(0, Math.floor(x)), y: Math.max(0, Math.floor(y)) }
  }

  private mapBlendMode(blendMode: WatermarkBlendMode): string {
    const blendModeMap: Record<WatermarkBlendMode, string> = {
      [WatermarkBlendMode.NORMAL]: 'over',
      [WatermarkBlendMode.MULTIPLY]: 'multiply',
      [WatermarkBlendMode.SCREEN]: 'screen',
      [WatermarkBlendMode.OVERLAY]: 'overlay',
      [WatermarkBlendMode.SOFT_LIGHT]: 'soft-light',
      [WatermarkBlendMode.HARD_LIGHT]: 'hard-light'
    }

    return blendModeMap[blendMode] || 'over'
  }

  private async removeWatermarkFromRegion(
    imageBuffer: Buffer,
    boundingBox: BoundingBox,
    imageWidth: number,
    imageHeight: number
  ): Promise<Buffer> {
    const image = Sharp(imageBuffer)
    
    // Create a mask for the watermark region
    const maskSvg = `
      <svg width="${imageWidth}" height="${imageHeight}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="100%" height="100%" fill="black"/>
        <rect x="${boundingBox.x}" y="${boundingBox.y}" 
              width="${boundingBox.width}" height="${boundingBox.height}" fill="white"/>
      </svg>
    `

    const maskBuffer = Buffer.from(maskSvg)

    // Apply inpainting-like effect using blur and composite
    const blurredRegion = await image
      .extract({
        left: Math.max(0, boundingBox.x - 10),
        top: Math.max(0, boundingBox.y - 10),
        width: Math.min(imageWidth - boundingBox.x, boundingBox.width + 20),
        height: Math.min(imageHeight - boundingBox.y, boundingBox.height + 20)
      })
      .blur(3)
      .toBuffer()

    // Composite the blurred region back
    return image
      .composite([
        {
          input: blurredRegion,
          left: Math.max(0, boundingBox.x - 10),
          top: Math.max(0, boundingBox.y - 10),
          blend: 'over'
        }
      ])
      .toBuffer()
  }

  private async analyzeTextRegions(
    edgeBuffer: Buffer,
    width: number,
    height: number
  ): Promise<BoundingBox[]> {
    // Mock text region detection
    // In production, this would use advanced computer vision techniques
    
    const regions: BoundingBox[] = []
    
    // Simulate finding text-like regions
    const mockRegions = [
      { x: width * 0.8, y: height * 0.9, width: width * 0.15, height: height * 0.05 }, // Bottom right
      { x: width * 0.05, y: height * 0.05, width: width * 0.2, height: height * 0.04 }, // Top left
    ]

    // Randomly include some regions to simulate detection
    for (const region of mockRegions) {
      if (Math.random() > 0.5) {
        regions.push(region)
      }
    }

    return regions
  }

  private calculateDetectionConfidence(
    boundingBoxes: BoundingBox[],
    imageWidth: number,
    imageHeight: number
  ): number {
    if (boundingBoxes.length === 0) return 0

    let confidence = 0
    
    for (const box of boundingBoxes) {
      // Size-based confidence (text should be appropriately sized)
      const boxArea = box.width * box.height
      const imageArea = imageWidth * imageHeight
      const sizeRatio = boxArea / imageArea
      
      if (sizeRatio > 0.001 && sizeRatio < 0.1) {
        confidence += 0.3
      }
      
      // Position-based confidence (corners are common for watermarks)
      const centerX = box.x + box.width / 2
      const centerY = box.y + box.height / 2
      const isInCorner = (
        (centerX < imageWidth * 0.2 || centerX > imageWidth * 0.8) &&
        (centerY < imageHeight * 0.2 || centerY > imageHeight * 0.8)
      )
      
      if (isInCorner) {
        confidence += 0.4
      }
      
      // Aspect ratio confidence (text is usually wider than tall)
      const aspectRatio = box.width / box.height
      if (aspectRatio > 2 && aspectRatio < 10) {
        confidence += 0.3
      }
    }

    return Math.min(1.0, confidence / boundingBoxes.length)
  }

  private async extractTextFromRegions(
    imageBuffer: Buffer,
    boundingBoxes: BoundingBox[]
  ): Promise<string | undefined> {
    // Mock OCR implementation
    // In production, this would use OCR libraries like Tesseract
    
    if (boundingBoxes.length === 0) return undefined
    
    // Simulate extracting common watermark text
    const commonWatermarks = [
      'Copyright',
      'Watermark',
      'Sample',
      'Preview',
      'Property of',
      '© 2024',
      'VTON AI'
    ]

    return commonWatermarks[Math.floor(Math.random() * commonWatermarks.length)]
  }

  private inferWatermarkPosition(
    boundingBox: BoundingBox,
    imageWidth: number,
    imageHeight: number
  ): WatermarkPosition {
    const centerX = boundingBox.x + boundingBox.width / 2
    const centerY = boundingBox.y + boundingBox.height / 2
    
    let horizontal: 'left' | 'center' | 'right' = 'center'
    let vertical: 'top' | 'center' | 'bottom' = 'center'
    
    if (centerX < imageWidth * 0.33) horizontal = 'left'
    else if (centerX > imageWidth * 0.67) horizontal = 'right'
    
    if (centerY < imageHeight * 0.33) vertical = 'top'
    else if (centerY > imageHeight * 0.67) vertical = 'bottom'
    
    return { horizontal, vertical }
  }

  private calculateChecksum(buffer: Buffer): string {
    const crypto = require('crypto')
    return crypto.createHash('md5').update(buffer).digest('hex')
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }
}