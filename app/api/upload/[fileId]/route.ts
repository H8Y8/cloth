import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  withAuth,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
  AuthenticatedRequest,
} from '../../../../lib/api/middleware'
import { repositories } from '../../../../lib/repositories'
import { getStorageService } from '../../../../lib/storage'

interface RouteContext {
  params: { fileId: string }
}

// GET /api/upload/[fileId] - Get file information and download URL
const getFileInfo = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest, { params }: RouteContext) => {
  const { fileId } = params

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

    // Generate signed download URL if needed
    let downloadUrl = file.url
    if (file.metadata && (file.metadata as any).storageKey && !file.url.startsWith('http')) {
      const storageService = await getStorageService()
      downloadUrl = await storageService.getDownloadUrl((file.metadata as any).storageKey)
    }

    return createSuccessResponse({
      id: file.id,
      filename: file.filename,
      originalName: file.originalName,
      contentType: file.mimeType,
      size: file.size,
      fileType: file.fileType,
      processingStatus: file.processingStatus,
      downloadUrl,
      expiresAt: file.expiresAt.toISOString(),
      createdAt: file.createdAt.toISOString(),
      metadata: file.metadata,
    })
  } catch (error) {
    console.error('Get file info failed:', error)
    return createErrorResponse(
      'GET_FILE_INFO_FAILED',
      'Failed to get file information',
      500
    )
  }
})

export { getFileInfo as GET }

// PATCH /api/upload/[fileId] - Update file status after upload
const UpdateFileSchema = z.object({
  processingStatus: z.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']).optional(),
  metadata: z.record(z.any()).optional(),
})

const updateFile = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest, { params }: RouteContext) => {
  const { fileId } = params

  try {
    const body = await req.json()
    const validation = UpdateFileSchema.safeParse(body)
    
    if (!validation.success) {
      return createErrorResponse(
        'VALIDATION_ERROR',
        'Invalid request data',
        400,
        validation.error.errors
      )
    }

    const { processingStatus, metadata } = validation.data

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

    // Update file
    const updateData: any = {}
    if (processingStatus) {
      updateData.processingStatus = processingStatus
    }
    if (metadata) {
      updateData.metadata = {
        ...(file.metadata as object || {}),
        ...metadata,
      }
    }

    const updatedFile = await repositories.files.update(fileId, updateData)

    return createSuccessResponse({
      id: updatedFile.id,
      processingStatus: updatedFile.processingStatus,
      metadata: updatedFile.metadata,
      updatedAt: updatedFile.updatedAt.toISOString(),
    })
  } catch (error) {
    console.error('Update file failed:', error)
    return createErrorResponse(
      'UPDATE_FILE_FAILED',
      'Failed to update file',
      500
    )
  }
})

export { updateFile as PATCH }

// DELETE /api/upload/[fileId] - Delete file
const deleteFile = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest, { params }: RouteContext) => {
  const { fileId } = params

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

    // Check if file is being used in active jobs
    const fileUsage = await repositories.files.getFileUsage(fileId)
    if (fileUsage.activeJobs > 0) {
      return createErrorResponse(
        'FILE_IN_USE',
        'File is currently being used in processing jobs',
        409
      )
    }

    // Delete from storage if storage key exists
    if (file.metadata && (file.metadata as any).storageKey) {
      try {
        const storageService = await getStorageService()
        const storage = await storageService.storage
        await storage.delete((file.metadata as any).storageKey)
      } catch (storageError) {
        console.error('Storage deletion failed:', storageError)
        // Continue with database deletion even if storage deletion fails
      }
    }

    // Delete from database
    await repositories.files.delete(fileId)

    return createSuccessResponse({ deleted: true })
  } catch (error) {
    console.error('Delete file failed:', error)
    return createErrorResponse(
      'DELETE_FILE_FAILED',
      'Failed to delete file',
      500
    )
  }
})

export { deleteFile as DELETE }