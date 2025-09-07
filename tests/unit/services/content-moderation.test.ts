import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import {
  ContentModerationService,
  NSFWModerationService,
  PersonModerationService,
  ProductModerationService,
  ModerationFlagType,
} from '../../../services/content-moderation'

describe('ContentModerationService', () => {
  let moderationService: ContentModerationService

  beforeEach(() => {
    moderationService = new ContentModerationService()
  })

  describe('Person Photo Moderation', () => {
    it('should approve a valid person photo', async () => {
      const validImageBuffer = Buffer.from('fake-valid-person-image')
      const metadata = {
        filename: 'person.jpg',
        contentType: 'image/jpeg',
        size: 50000,
        width: 800,
        height: 1000,
      }

      const result = await moderationService.moderatePersonPhoto(validImageBuffer, metadata)

      expect(result.approved).toBe(true)
      expect(result.confidence).toBeGreaterThan(0)
      expect(result.totalProcessingTimeMs).toBeGreaterThan(0)
      expect(result.details.imageType).toBe('person_photo')
    })

    it('should reject person photo with NSFW content', async () => {
      const nsfwImageBuffer = Buffer.from('fake-nsfw-content')
      const metadata = {
        filename: 'adult-content.jpg',
        contentType: 'image/jpeg',
        size: 50000,
      }

      // Mock NSFW detection to return positive result
      jest.spyOn(NSFWModerationService.prototype, 'moderateImage').mockResolvedValue({
        approved: false,
        confidence: 0.9,
        flags: [{
          type: ModerationFlagType.NSFW,
          confidence: 0.9,
          severity: 'high',
          description: 'Explicit content detected',
        }],
        processingTimeMs: 200,
      })

      const result = await moderationService.moderatePersonPhoto(nsfwImageBuffer, metadata)

      expect(result.approved).toBe(false)
      expect(result.flags).toHaveLength(1)
      expect(result.flags[0].type).toBe(ModerationFlagType.NSFW)
      expect(result.suggestions).toContain('Please use appropriate images that comply with our content guidelines')
    })

    it('should reject person photo with no person detected', async () => {
      const noPersonBuffer = Buffer.from('fake-landscape-image')
      const metadata = {
        filename: 'landscape.jpg',
        contentType: 'image/jpeg',
        size: 30000,
      }

      // Mock person detection to return no person
      jest.spyOn(PersonModerationService.prototype, 'validatePersonPhoto').mockResolvedValue({
        approved: false,
        confidence: 0.8,
        flags: [{
          type: ModerationFlagType.NO_PERSON,
          confidence: 0.8,
          severity: 'high',
          description: 'No person detected in image',
        }],
        processingTimeMs: 300,
        details: { personCount: 0 },
      })

      const result = await moderationService.moderatePersonPhoto(noPersonBuffer, metadata)

      expect(result.approved).toBe(false)
      expect(result.flagsByType.person_detection).toHaveLength(1)
      expect(result.suggestions).toContain('Make sure there is exactly one person clearly visible in the photo')
    })

    it('should provide suggestions for multiple people', async () => {
      const multiplePeopleBuffer = Buffer.from('fake-group-photo')
      
      jest.spyOn(PersonModerationService.prototype, 'validatePersonPhoto').mockResolvedValue({
        approved: false,
        confidence: 0.7,
        flags: [{
          type: ModerationFlagType.MULTIPLE_PEOPLE,
          confidence: 0.7,
          severity: 'medium',
          description: 'Multiple people detected',
        }],
        processingTimeMs: 250,
        details: { personCount: 3 },
      })

      const result = await moderationService.moderatePersonPhoto(multiplePeopleBuffer)

      expect(result.approved).toBe(false)
      expect(result.suggestions).toContain('Use a photo with only one person for best virtual try-on results')
    })
  })

  describe('Product Image Moderation', () => {
    it('should approve a valid product image', async () => {
      const validProductBuffer = Buffer.from('fake-valid-product-image')
      const metadata = {
        filename: 'shirt.jpg',
        contentType: 'image/jpeg',
        size: 40000,
        width: 800,
        height: 800,
      }

      const result = await moderationService.moderateProductImage(validProductBuffer, metadata)

      expect(result.approved).toBe(true)
      expect(result.details.imageType).toBe('product_image')
    })

    it('should reject product image with invalid background', async () => {
      const complexBackgroundBuffer = Buffer.from('fake-complex-background-product')

      jest.spyOn(ProductModerationService.prototype, 'validateProductPhoto').mockResolvedValue({
        approved: false,
        confidence: 0.8,
        flags: [{
          type: ModerationFlagType.INVALID_BACKGROUND,
          confidence: 0.8,
          severity: 'high',
          description: 'Non-white background detected',
        }],
        processingTimeMs: 280,
        details: { backgroundType: 'complex' },
      })

      const result = await moderationService.moderateProductImage(complexBackgroundBuffer)

      expect(result.approved).toBe(false)
      expect(result.flagsByType.product_detection).toHaveLength(1)
      expect(result.suggestions).toContain('Use a plain white background for product images')
    })

    it('should handle no product detected', async () => {
      const noProductBuffer = Buffer.from('fake-empty-image')

      jest.spyOn(ProductModerationService.prototype, 'validateProductPhoto').mockResolvedValue({
        approved: false,
        confidence: 0.9,
        flags: [{
          type: ModerationFlagType.NO_PRODUCT,
          confidence: 0.9,
          severity: 'high',
          description: 'No product detected',
        }],
        processingTimeMs: 200,
        details: { productCount: 0 },
      })

      const result = await moderationService.moderateProductImage(noProductBuffer)

      expect(result.approved).toBe(false)
      expect(result.suggestions).toContain('Make sure the clothing item is clearly visible in the image')
    })
  })

  describe('Batch Moderation', () => {
    it('should process multiple images in batch', async () => {
      const images = [
        {
          buffer: Buffer.from('fake-person-image-1'),
          type: 'person_photo' as const,
          metadata: { filename: 'person1.jpg', contentType: 'image/jpeg', size: 50000 },
        },
        {
          buffer: Buffer.from('fake-product-image-1'),
          type: 'product_image' as const,
          metadata: { filename: 'product1.jpg', contentType: 'image/jpeg', size: 40000 },
        },
      ]

      const results = await moderationService.moderateImageBatch(images)

      expect(results).toHaveLength(2)
      expect(results[0].details.imageType).toBe('person_photo')
      expect(results[1].details.imageType).toBe('product_image')
    })
  })

  describe('Quick Safety Check', () => {
    it('should perform quick NSFW check only', async () => {
      const imageBuffer = Buffer.from('fake-test-image')

      const result = await moderationService.quickSafetyCheck(imageBuffer)

      expect(result).toHaveProperty('approved')
      expect(result).toHaveProperty('confidence')
      expect(result).toHaveProperty('flags')
      expect(result).toHaveProperty('processingTimeMs')
    })
  })

  describe('Error Handling', () => {
    it('should handle processing errors gracefully', async () => {
      const corruptBuffer = Buffer.from('')

      // Mock error in moderation
      jest.spyOn(NSFWModerationService.prototype, 'moderateImage').mockRejectedValue(new Error('Processing failed'))
      jest.spyOn(PersonModerationService.prototype, 'validatePersonPhoto').mockRejectedValue(new Error('Processing failed'))

      const result = await moderationService.moderatePersonPhoto(corruptBuffer)

      expect(result.approved).toBe(false)
      expect(result.flags).toHaveLength(1)
      expect(result.flags[0].type).toBe(ModerationFlagType.PROCESSING_ERROR)
      expect(result.suggestions).toContain('Please try uploading the image again')
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })
})

describe('Individual Moderators', () => {
  describe('NSFWModerationService', () => {
    let nsfwModerator: NSFWModerationService

    beforeEach(() => {
      nsfwModerator = new NSFWModerationService()
    })

    it('should validate image buffer correctly', async () => {
      const validBuffer = Buffer.from('fake-valid-image-content')
      const metadata = {
        filename: 'test.jpg',
        contentType: 'image/jpeg',
        size: 50000,
      }

      const result = await nsfwModerator.moderateImage(validBuffer, metadata)

      expect(result).toHaveProperty('approved')
      expect(result).toHaveProperty('confidence')
      expect(result.processingTimeMs).toBeGreaterThan(0)
    })

    it('should reject oversized images', async () => {
      const oversizedBuffer = Buffer.alloc(15 * 1024 * 1024) // 15MB
      const metadata = {
        filename: 'huge.jpg',
        contentType: 'image/jpeg',
        size: oversizedBuffer.length,
      }

      const result = await nsfwModerator.moderateImage(oversizedBuffer, metadata)

      expect(result.approved).toBe(false)
      expect(result.flags.some(f => f.type === ModerationFlagType.PROCESSING_ERROR)).toBe(true)
    })
  })
})