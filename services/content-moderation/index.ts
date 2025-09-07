// Content moderation service exports
export {
  BaseModerationService,
  type IModerationService,
  type ModerationResult,
  type ModerationFlag,
  type ImageMetadata,
  ModerationFlagType,
} from './base.moderator'

export {
  NSFWModerationService,
  createNSFWModerator,
} from './nsfw.moderator'

export {
  PersonModerationService,
  createPersonModerator,
} from './person.moderator'

export {
  ProductModerationService,
  createProductModerator,
} from './product.moderator'

import { NSFWModerationService } from './nsfw.moderator'
import { PersonModerationService } from './person.moderator'
import { ProductModerationService } from './product.moderator'
import {
  ModerationResult,
  ModerationFlag,
  ModerationFlagType,
  ImageMetadata,
} from './base.moderator'

// Combined moderation service that orchestrates multiple moderators
export class ContentModerationService {
  private nsfwModerator: NSFWModerationService
  private personModerator: PersonModerationService
  private productModerator: ProductModerationService

  constructor() {
    this.nsfwModerator = new NSFWModerationService()
    this.personModerator = new PersonModerationService()
    this.productModerator = new ProductModerationService()
  }

  // Moderate person photo with comprehensive checks
  async moderatePersonPhoto(buffer: Buffer, metadata?: ImageMetadata): Promise<CombinedModerationResult> {
    const startTime = Date.now()

    try {
      // Run all moderation checks in parallel
      const [nsfwResult, personResult] = await Promise.all([
        this.nsfwModerator.moderateImage(buffer, metadata),
        this.personModerator.validatePersonPhoto(buffer, metadata),
      ])

      const combinedResult = this.combineResults([nsfwResult, personResult], 'person_photo')
      combinedResult.totalProcessingTimeMs = Date.now() - startTime

      return combinedResult
    } catch (error) {
      return this.createErrorCombinedResult(error, Date.now() - startTime)
    }
  }

  // Moderate product image with comprehensive checks
  async moderateProductImage(buffer: Buffer, metadata?: ImageMetadata): Promise<CombinedModerationResult> {
    const startTime = Date.now()

    try {
      // Run moderation checks in parallel
      const [nsfwResult, productResult] = await Promise.all([
        this.nsfwModerator.moderateImage(buffer, metadata),
        this.productModerator.validateProductPhoto(buffer, metadata),
      ])

      const combinedResult = this.combineResults([nsfwResult, productResult], 'product_image')
      combinedResult.totalProcessingTimeMs = Date.now() - startTime

      return combinedResult
    } catch (error) {
      return this.createErrorCombinedResult(error, Date.now() - startTime)
    }
  }

  // Batch moderation for multiple images
  async moderateImageBatch(
    images: Array<{ buffer: Buffer; metadata?: ImageMetadata; type: 'person_photo' | 'product_image' }>
  ): Promise<CombinedModerationResult[]> {
    const promises = images.map(image => {
      if (image.type === 'person_photo') {
        return this.moderatePersonPhoto(image.buffer, image.metadata)
      } else {
        return this.moderateProductImage(image.buffer, image.metadata)
      }
    })

    return Promise.all(promises)
  }

  // Quick safety check (NSFW only) for faster processing
  async quickSafetyCheck(buffer: Buffer, metadata?: ImageMetadata): Promise<ModerationResult> {
    return this.nsfwModerator.moderateImage(buffer, metadata)
  }

  private combineResults(
    results: ModerationResult[],
    imageType: 'person_photo' | 'product_image'
  ): CombinedModerationResult {
    // Combine all flags from all moderators
    const allFlags = results.flatMap(result => result.flags)
    
    // Overall approval is true only if ALL moderators approve
    const approved = results.every(result => result.approved)
    
    // Overall confidence is the minimum confidence (most conservative)
    const confidence = results.length > 0 
      ? Math.min(...results.map(result => result.confidence))
      : 0

    // Combine details from all moderators
    const details = results.reduce((acc, result) => {
      return { ...acc, ...result.details }
    }, {})

    // Calculate total processing time
    const totalProcessingTime = results.reduce((sum, result) => sum + result.processingTimeMs, 0)

    // Group flags by type for easier analysis
    const flagsByType = this.groupFlagsByType(allFlags)

    // Generate suggestions based on flags
    const suggestions = this.generateSuggestions(allFlags, imageType)

    return {
      approved,
      confidence,
      flags: allFlags,
      flagsByType,
      details: {
        ...details,
        imageType,
        moderatorResults: results.map(result => ({
          approved: result.approved,
          confidence: result.confidence,
          flagCount: result.flags.length,
        })),
      },
      suggestions,
      processingTimeMs: totalProcessingTime,
      totalProcessingTimeMs: 0, // Will be set by caller
    }
  }

  private groupFlagsByType(flags: ModerationFlag[]): Record<string, ModerationFlag[]> {
    return flags.reduce((acc, flag) => {
      const category = this.getFlagCategory(flag.type)
      if (!acc[category]) {
        acc[category] = []
      }
      acc[category].push(flag)
      return acc
    }, {} as Record<string, ModerationFlag[]>)
  }

  private getFlagCategory(flagType: ModerationFlagType): string {
    const categoryMap: Record<ModerationFlagType, string> = {
      [ModerationFlagType.NSFW]: 'safety',
      [ModerationFlagType.ADULT_CONTENT]: 'safety',
      [ModerationFlagType.SUGGESTIVE]: 'safety',
      [ModerationFlagType.VIOLENCE]: 'safety',
      [ModerationFlagType.GRAPHIC_CONTENT]: 'safety',
      
      [ModerationFlagType.NO_PERSON]: 'person_detection',
      [ModerationFlagType.MULTIPLE_PEOPLE]: 'person_detection',
      [ModerationFlagType.MINOR_DETECTED]: 'person_detection',
      [ModerationFlagType.CELEBRITY_DETECTED]: 'person_detection',
      [ModerationFlagType.FACE_OBSCURED]: 'person_detection',
      [ModerationFlagType.PERSON_OBSCURED]: 'person_detection',
      [ModerationFlagType.INVALID_POSE]: 'person_detection',
      
      [ModerationFlagType.NO_PRODUCT]: 'product_detection',
      [ModerationFlagType.MULTIPLE_PRODUCTS]: 'product_detection',
      [ModerationFlagType.PRODUCT_OBSCURED]: 'product_detection',
      [ModerationFlagType.INVALID_BACKGROUND]: 'product_detection',
      
      [ModerationFlagType.POOR_QUALITY]: 'image_quality',
      [ModerationFlagType.BLURRY]: 'image_quality',
      [ModerationFlagType.DARK]: 'image_quality',
      [ModerationFlagType.OVEREXPOSED]: 'image_quality',
      [ModerationFlagType.RESOLUTION_TOO_LOW]: 'image_quality',
      
      [ModerationFlagType.PROCESSING_ERROR]: 'technical',
      [ModerationFlagType.CORRUPTED_IMAGE]: 'technical',
      [ModerationFlagType.UNSUPPORTED_FORMAT]: 'technical',
    }

    return categoryMap[flagType] || 'other'
  }

  private generateSuggestions(flags: ModerationFlag[], imageType: 'person_photo' | 'product_image'): string[] {
    const suggestions = new Set<string>()

    for (const flag of flags) {
      const flagSuggestions = this.getSuggestionsForFlag(flag, imageType)
      flagSuggestions.forEach(suggestion => suggestions.add(suggestion))
    }

    return Array.from(suggestions)
  }

  private getSuggestionsForFlag(flag: ModerationFlag, imageType: 'person_photo' | 'product_image'): string[] {
    switch (flag.type) {
      case ModerationFlagType.NO_PERSON:
        return ['Make sure there is exactly one person clearly visible in the photo']
      case ModerationFlagType.MULTIPLE_PEOPLE:
        return ['Use a photo with only one person for best virtual try-on results']
      case ModerationFlagType.FACE_OBSCURED:
        return ['Ensure your face is clearly visible and not covered by hair, hands, or accessories']
      case ModerationFlagType.INVALID_POSE:
        return ['Stand facing forward with arms at your sides or slightly away from your body']
      case ModerationFlagType.NO_PRODUCT:
        return ['Make sure the clothing item is clearly visible in the image']
      case ModerationFlagType.INVALID_BACKGROUND:
        return ['Use a plain white background for product images']
      case ModerationFlagType.POOR_QUALITY:
        return ['Use better lighting and ensure the image is sharp and clear']
      case ModerationFlagType.RESOLUTION_TOO_LOW:
        return ['Use a higher resolution image (minimum 512x512 pixels)']
      case ModerationFlagType.MINOR_DETECTED:
        return ['This service is only available to users 18 and older']
      case ModerationFlagType.NSFW:
      case ModerationFlagType.ADULT_CONTENT:
        return ['Please use appropriate images that comply with our content guidelines']
      default:
        return []
    }
  }

  private createErrorCombinedResult(error: unknown, processingTimeMs: number): CombinedModerationResult {
    return {
      approved: false,
      confidence: 0,
      flags: [{
        type: ModerationFlagType.PROCESSING_ERROR,
        confidence: 1.0,
        severity: 'high',
        description: error instanceof Error ? error.message : 'Moderation processing failed',
      }],
      flagsByType: {
        technical: [{
          type: ModerationFlagType.PROCESSING_ERROR,
          confidence: 1.0,
          severity: 'high',
          description: error instanceof Error ? error.message : 'Moderation processing failed',
        }],
      },
      details: { error: true },
      suggestions: ['Please try uploading the image again'],
      processingTimeMs: 0,
      totalProcessingTimeMs: processingTimeMs,
    }
  }
}

// Extended result type for combined moderation
export interface CombinedModerationResult extends ModerationResult {
  flagsByType: Record<string, ModerationFlag[]>
  suggestions: string[]
  totalProcessingTimeMs: number
}

// Factory function
export function createContentModerationService(): ContentModerationService {
  return new ContentModerationService()
}

// Default export
export default ContentModerationService