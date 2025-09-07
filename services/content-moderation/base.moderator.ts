// Base interface for content moderation services
export interface IModerationService {
  moderateImage(buffer: Buffer, metadata?: ImageMetadata): Promise<ModerationResult>
  moderateImageBatch(images: Array<{ buffer: Buffer; metadata?: ImageMetadata }>): Promise<ModerationResult[]>
}

export interface ImageMetadata {
  filename: string
  contentType: string
  size: number
  width?: number
  height?: number
  source?: 'upload' | 'url' | 'base64'
}

export interface ModerationResult {
  approved: boolean
  confidence: number
  flags: ModerationFlag[]
  details?: Record<string, unknown>
  processingTimeMs: number
}

export interface ModerationFlag {
  type: ModerationFlagType
  confidence: number
  severity: 'low' | 'medium' | 'high'
  description: string
  metadata?: Record<string, unknown>
}

export enum ModerationFlagType {
  // Content safety
  NSFW = 'nsfw',
  ADULT_CONTENT = 'adult_content',
  SUGGESTIVE = 'suggestive',
  VIOLENCE = 'violence',
  GRAPHIC_CONTENT = 'graphic_content',
  
  // Person detection
  NO_PERSON = 'no_person',
  MULTIPLE_PEOPLE = 'multiple_people',
  MINOR_DETECTED = 'minor_detected',
  CELEBRITY_DETECTED = 'celebrity_detected',
  
  // Image quality
  POOR_QUALITY = 'poor_quality',
  BLURRY = 'blurry',
  DARK = 'dark',
  OVEREXPOSED = 'overexposed',
  RESOLUTION_TOO_LOW = 'resolution_too_low',
  
  // Pose and visibility
  INVALID_POSE = 'invalid_pose',
  FACE_OBSCURED = 'face_obscured',
  PERSON_OBSCURED = 'person_obscured',
  
  // Product-specific
  NO_PRODUCT = 'no_product',
  MULTIPLE_PRODUCTS = 'multiple_products',
  PRODUCT_OBSCURED = 'product_obscured',
  INVALID_BACKGROUND = 'invalid_background',
  
  // Technical issues
  PROCESSING_ERROR = 'processing_error',
  CORRUPTED_IMAGE = 'corrupted_image',
  UNSUPPORTED_FORMAT = 'unsupported_format',
}

export abstract class BaseModerationService implements IModerationService {
  protected abstract serviceName: string
  protected maxImageSize: number = 10 * 1024 * 1024 // 10MB
  protected minImageSize: number = 1024 // 1KB
  protected supportedFormats: string[] = ['image/jpeg', 'image/png', 'image/webp']
  protected minResolution: number = 512
  protected maxResolution: number = 4096

  abstract moderateImage(buffer: Buffer, metadata?: ImageMetadata): Promise<ModerationResult>

  async moderateImageBatch(
    images: Array<{ buffer: Buffer; metadata?: ImageMetadata }>
  ): Promise<ModerationResult[]> {
    // Default implementation: process images sequentially
    const results: ModerationResult[] = []
    
    for (const image of images) {
      try {
        const result = await this.moderateImage(image.buffer, image.metadata)
        results.push(result)
      } catch (error) {
        results.push(this.createErrorResult(error))
      }
    }
    
    return results
  }

  protected validateImageBuffer(buffer: Buffer, metadata?: ImageMetadata): ModerationFlag[] {
    const flags: ModerationFlag[] = []
    
    // Check file size
    if (buffer.length < this.minImageSize) {
      flags.push({
        type: ModerationFlagType.CORRUPTED_IMAGE,
        confidence: 1.0,
        severity: 'high',
        description: 'Image file too small',
      })
    }
    
    if (buffer.length > this.maxImageSize) {
      flags.push({
        type: ModerationFlagType.PROCESSING_ERROR,
        confidence: 1.0,
        severity: 'high',
        description: 'Image file too large',
      })
    }
    
    // Check content type
    if (metadata?.contentType && !this.supportedFormats.includes(metadata.contentType)) {
      flags.push({
        type: ModerationFlagType.UNSUPPORTED_FORMAT,
        confidence: 1.0,
        severity: 'high',
        description: `Unsupported format: ${metadata.contentType}`,
      })
    }
    
    // Check resolution if available
    if (metadata?.width && metadata?.height) {
      if (metadata.width < this.minResolution || metadata.height < this.minResolution) {
        flags.push({
          type: ModerationFlagType.RESOLUTION_TOO_LOW,
          confidence: 1.0,
          severity: 'medium',
          description: `Resolution too low: ${metadata.width}x${metadata.height}`,
        })
      }
      
      if (metadata.width > this.maxResolution || metadata.height > this.maxResolution) {
        flags.push({
          type: ModerationFlagType.PROCESSING_ERROR,
          confidence: 0.8,
          severity: 'medium',
          description: `Resolution very high: ${metadata.width}x${metadata.height}`,
        })
      }
    }
    
    return flags
  }

  protected createErrorResult(error: unknown): ModerationResult {
    return {
      approved: false,
      confidence: 0,
      flags: [{
        type: ModerationFlagType.PROCESSING_ERROR,
        confidence: 1.0,
        severity: 'high',
        description: error instanceof Error ? error.message : 'Unknown processing error',
      }],
      processingTimeMs: 0,
    }
  }

  protected createApprovedResult(processingTimeMs: number, details?: Record<string, unknown>): ModerationResult {
    return {
      approved: true,
      confidence: 1.0,
      flags: [],
      details,
      processingTimeMs,
    }
  }

  protected createRejectedResult(
    flags: ModerationFlag[],
    processingTimeMs: number,
    details?: Record<string, unknown>
  ): ModerationResult {
    // Calculate overall confidence as the highest flag confidence
    const confidence = flags.length > 0 
      ? Math.max(...flags.map(f => f.confidence))
      : 0

    return {
      approved: false,
      confidence,
      flags,
      details,
      processingTimeMs,
    }
  }

  protected getFlagsBySeverity(flags: ModerationFlag[], severity: 'low' | 'medium' | 'high'): ModerationFlag[] {
    return flags.filter(flag => flag.severity === severity)
  }

  protected hasHighSeverityFlags(flags: ModerationFlag[]): boolean {
    return flags.some(flag => flag.severity === 'high')
  }

  protected shouldReject(flags: ModerationFlag[]): boolean {
    // Reject if there are high severity flags or too many medium severity flags
    const highFlags = this.getFlagsBySeverity(flags, 'high')
    const mediumFlags = this.getFlagsBySeverity(flags, 'medium')
    
    return highFlags.length > 0 || mediumFlags.length >= 3
  }
}