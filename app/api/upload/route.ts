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
import { getStorageService } from '../../../lib/storage'
import { repositories } from '../../../lib/repositories'
import { FileType } from '@prisma/client'

// Validation schemas
const GetUploadUrlSchema = z.object({
  filename: z.string().min(1, 'Filename is required'),
  fileType: z.enum(['person_photo', 'product_image']),
  contentType: z.string().regex(/^image\/(jpeg|jpg|png|webp)$/, 'Invalid content type'),
  size: z.number().min(1).max(10 * 1024 * 1024, 'File size must be between 1B and 10MB'),
})

// GET /api/upload - Get signed upload URL
const getUploadUrl = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 50, windowMs: 60 * 60 * 1000 }), // 50 per hour
  withAuth(),
  withValidation(GetUploadUrlSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof GetUploadUrlSchema>) => {
  const { filename, fileType, contentType, size } = validatedData

  // Check file size limits
  const maxSize = 10 * 1024 * 1024 // 10MB
  if (size > maxSize) {
    return createErrorResponse(
      'FILE_TOO_LARGE',
      'File size exceeds 10MB limit',
      400
    )
  }

  // Check user's daily usage
  const user = await repositories.users.findById(req.user!.id)
  if (!user || user.dailyUsageCount >= 50) {
    return createErrorResponse(
      'USAGE_LIMIT_EXCEEDED',
      'Daily upload limit exceeded',
      429
    )
  }

  try {
    const storageService = await getStorageService()
    
    // Generate upload URL
    const { key, uploadUrl, expiresAt } = await storageService.getUploadUrl(
      filename,
      fileType as 'person_photo' | 'product_image',
      15 // 15 minutes
    )

    // Create file record in database
    const fileRecord = await repositories.files.create({
      userId: req.user!.id,
      filename: key.split('/').pop() || filename,
      originalName: filename,
      mimeType: contentType,
      size,
      url: '', // Will be updated after upload
      fileType: fileType.toUpperCase() as FileType,
      processingStatus: 'PENDING',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      metadata: {
        originalFilename: filename,
        uploadMethod: 'signed_url',
      },
    })

    return createSuccessResponse({
      uploadUrl,
      fileId: fileRecord.id,
      key,
      expiresAt: expiresAt.toISOString(),
    })
  } catch (error) {
    console.error('Upload URL generation failed:', error)
    return createErrorResponse(
      'UPLOAD_URL_FAILED',
      'Failed to generate upload URL',
      500
    )
  }
})

export { getUploadUrl as GET }

// POST /api/upload - Direct file upload
const PostUploadSchema = z.object({
  fileType: z.enum(['person_photo', 'product_image']),
})

const directUpload = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 20, windowMs: 60 * 60 * 1000 }), // 20 per hour
  withAuth()
)(async (req: AuthenticatedRequest) => {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File
    const fileType = formData.get('fileType') as string

    if (!file) {
      return createErrorResponse(
        'MISSING_FILE',
        'File is required',
        400
      )
    }

    if (!fileType || !['person_photo', 'product_image'].includes(fileType)) {
      return createErrorResponse(
        'INVALID_FILE_TYPE',
        'Valid fileType is required',
        400
      )
    }

    // Validate file
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return createErrorResponse(
        'FILE_TOO_LARGE',
        'File size exceeds 10MB limit',
        400
      )
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
    if (!allowedTypes.includes(file.type)) {
      return createErrorResponse(
        'INVALID_FILE_FORMAT',
        'Only JPEG, PNG, and WebP images are allowed',
        400
      )
    }

    // Check user's daily usage
    const user = await repositories.users.findById(req.user!.id)
    if (!user || user.dailyUsageCount >= 50) {
      return createErrorResponse(
        'USAGE_LIMIT_EXCEEDED',
        'Daily upload limit exceeded',
        429
      )
    }

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer())

    // Upload to storage
    const storageService = await getStorageService()
    const uploadResult = await storageService.uploadFile(
      buffer,
      file.name,
      fileType as 'person_photo' | 'product_image',
      {
        publicRead: false,
        metadata: {
          uploadMethod: 'direct',
          originalSize: file.size.toString(),
        },
      }
    )

    // Create file record in database
    const fileRecord = await repositories.files.create({
      userId: req.user!.id,
      filename: uploadResult.key.split('/').pop() || file.name,
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      url: uploadResult.url,
      fileType: fileType.toUpperCase() as FileType,
      processingStatus: 'COMPLETED',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      metadata: {
        originalFilename: file.name,
        uploadMethod: 'direct',
        storageKey: uploadResult.key,
      },
    })

    // Increment user's daily usage
    await repositories.users.incrementUsageCount(req.user!.id)

    return createSuccessResponse({
      fileId: fileRecord.id,
      filename: fileRecord.filename,
      url: uploadResult.url,
      size: file.size,
      contentType: file.type,
    }, 201)
  } catch (error) {
    console.error('Direct upload failed:', error)
    return createErrorResponse(
      'UPLOAD_FAILED',
      'File upload failed',
      500
    )
  }
})

export { directUpload as POST }