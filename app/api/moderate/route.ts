import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  withAuth,
  withValidation,
  withRateLimit,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
  AuthenticatedRequest,
} from '../../../lib/api/middleware'
import { repositories } from '../../../lib/repositories'
import { createContentModerationService } from '../../../services/content-moderation'
import { getStorageService } from '../../../lib/storage'
import { prisma } from '../../../lib/database'

// Validation schema
const ModerateImageSchema = z.object({
  fileId: z.string().min(1, 'File ID is required'),
  fileType: z.enum(['person_photo', 'product_image']),
  skipCache: z.boolean().optional().default(false),
})

// POST /api/moderate - Moderate uploaded image
const moderateImage = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 30, windowMs: 60 * 60 * 1000 }), // 30 per hour
  withAuth(),
  withValidation(ModerateImageSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof ModerateImageSchema>) => {
  const { fileId, fileType, skipCache } = validatedData

  try {
    // Find file record
    const file = await repositories.files.findById(fileId)
    
    if (!file) {
      return createErrorResponse(
        'FILE_NOT_FOUND',
        'File not found',
        404
      )
    }

    // Check if user owns the file
    if (file.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied',
        403
      )
    }

    // Check if file has expired
    if (file.expiresAt < new Date()) {
      return createErrorResponse(
        'FILE_EXPIRED',
        'File has expired',
        410
      )
    }

    // Check if we already have moderation results and skipCache is false
    if (!skipCache) {
      const existingModeration = await repositories.files.findWithModeration(fileId)
      if (existingModeration && existingModeration.moderationResults.length > 0) {
        const latestResult = existingModeration.moderationResults[0]
        
        return createSuccessResponse({
          fileId,
          moderationId: latestResult.id,
          approved: latestResult.isApproved,
          flags: latestResult.flags,
          confidence: latestResult.confidence,
          cached: true,
          reviewedAt: latestResult.reviewedAt.toISOString(),
        })
      }
    }

    // Download file for moderation
    const storageService = await getStorageService()
    let imageBuffer: Buffer

    try {
      if (file.metadata && (file.metadata as any).storageKey) {
        // Download from storage using key
        imageBuffer = await storageService.downloadFile((file.metadata as any).storageKey)
      } else if (file.url && file.url.startsWith('http')) {
        // Download from URL
        const response = await fetch(file.url)
        if (!response.ok) {
          throw new Error(`Failed to download file: ${response.statusText}`)
        }
        imageBuffer = Buffer.from(await response.arrayBuffer())
      } else {
        throw new Error('Cannot download file: no valid storage key or URL')
      }
    } catch (downloadError) {
      console.error('File download failed:', downloadError)
      return createErrorResponse(
        'FILE_DOWNLOAD_FAILED',
        'Failed to download file for moderation',
        500
      )
    }

    // Create moderation service
    const moderationService = createContentModerationService()

    // Moderate the image based on type
    const moderationResult = fileType === 'person_photo'
      ? await moderationService.moderatePersonPhoto(imageBuffer, {
          filename: file.originalName,
          contentType: file.mimeType,
          size: file.size,
          width: (file.metadata as any)?.width,
          height: (file.metadata as any)?.height,
        })
      : await moderationService.moderateProductImage(imageBuffer, {
          filename: file.originalName,
          contentType: file.mimeType,
          size: file.size,
          width: (file.metadata as any)?.width,
          height: (file.metadata as any)?.height,
        })

    // Save moderation result to database
    const moderationRecord = await prisma.contentModerationResult.create({
      data: {
        fileId,
        userId: req.user!.id,
        isApproved: moderationResult.approved,
        flags: moderationResult.flags.map(flag => flag.type),
        confidence: moderationResult.confidence,
      },
    })

    // Update file processing status based on moderation result
    if (moderationResult.approved) {
      await repositories.files.updateProcessingStatus(fileId, 'COMPLETED')
    } else {
      await repositories.files.updateProcessingStatus(fileId, 'FAILED')
    }

    return createSuccessResponse({
      fileId,
      moderationId: moderationRecord.id,
      approved: moderationResult.approved,
      confidence: moderationResult.confidence,
      flags: moderationResult.flags.map(flag => ({
        type: flag.type,
        severity: flag.severity,
        confidence: flag.confidence,
        description: flag.description,
      })),
      flagsByType: Object.keys(moderationResult.flagsByType).reduce((acc, category) => {
        acc[category] = moderationResult.flagsByType[category].length
        return acc
      }, {} as Record<string, number>),
      suggestions: moderationResult.suggestions,
      processingTimeMs: moderationResult.totalProcessingTimeMs,
      details: moderationResult.details,
      cached: false,
      reviewedAt: moderationRecord.reviewedAt.toISOString(),
    }, 201)
  } catch (error) {
    console.error('Image moderation failed:', error)
    return createErrorResponse(
      'MODERATION_FAILED',
      'Image moderation failed',
      500
    )
  }
})

export { moderateImage as POST }