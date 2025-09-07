import { Prisma } from '@prisma/client'
import { BaseRepository } from './base.repository'
import {
  UploadedFile,
  UploadedFileWithModeration,
  CreateFileInput,
  UpdateFileInput,
  FileWhereInput,
  FileFilters,
  PaginationInput,
  PaginatedResult,
} from '../models'

export interface IFileRepository {
  create(data: CreateFileInput): Promise<UploadedFile>
  findById(id: string): Promise<UploadedFile | null>
  findWithModeration(id: string): Promise<UploadedFileWithModeration | null>
  findByUserId(userId: string, pagination?: PaginationInput): Promise<PaginatedResult<UploadedFile>>
  findExpiredFiles(cutoffDate?: Date): Promise<UploadedFile[]>
  updateProcessingStatus(id: string, status: Prisma.ProcessingStatus): Promise<UploadedFile>
  cleanupExpiredFiles(cutoffDate?: Date): Promise<{ count: number }>
  getStorageStats(): Promise<{
    totalFiles: number
    totalSize: number
    byFileType: Record<string, { count: number; size: number }>
    byProcessingStatus: Record<string, number>
  }>
}

export class FileRepository 
  extends BaseRepository<UploadedFile, CreateFileInput, UpdateFileInput, FileWhereInput>
  implements IFileRepository {
  
  protected modelName = 'UploadedFile' as Prisma.ModelName

  async findWithModeration(id: string): Promise<UploadedFileWithModeration | null> {
    return await this.model.findUnique({
      where: { id },
      include: {
        moderationResults: {
          orderBy: { reviewedAt: 'desc' },
          take: 1,
        },
      },
    })
  }

  async findByUserId(
    userId: string,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<UploadedFile>> {
    return await this.findMany({
      where: { userId },
      pagination,
      orderBy: { createdAt: 'desc' },
    })
  }

  async findExpiredFiles(cutoffDate?: Date): Promise<UploadedFile[]> {
    const expiredBefore = cutoffDate || new Date()
    
    return await this.model.findMany({
      where: {
        expiresAt: { lt: expiredBefore },
      },
      orderBy: { expiresAt: 'asc' },
    })
  }

  async updateProcessingStatus(
    id: string,
    status: Prisma.ProcessingStatus
  ): Promise<UploadedFile> {
    return await this.model.update({
      where: { id },
      data: {
        processingStatus: status,
        updatedAt: new Date(),
      },
    })
  }

  async cleanupExpiredFiles(cutoffDate?: Date): Promise<{ count: number }> {
    const expiredBefore = cutoffDate || new Date()
    
    return await this.model.deleteMany({
      where: {
        expiresAt: { lt: expiredBefore },
        // Only delete files that are not being used in active jobs
        personPhotoJobs: { none: { status: { in: ['QUEUED', 'PREPROCESSING', 'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING'] } } },
        productImageJobs: { none: { status: { in: ['QUEUED', 'PREPROCESSING', 'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING'] } } },
      },
    })
  }

  async getStorageStats(): Promise<{
    totalFiles: number
    totalSize: number
    byFileType: Record<string, { count: number; size: number }>
    byProcessingStatus: Record<string, number>
  }> {
    const [
      totalFiles,
      fileSizes,
      fileTypeStats,
      processingStatusStats,
    ] = await Promise.all([
      this.model.count(),
      this.model.aggregate({
        _sum: { size: true },
      }),
      this.model.groupBy({
        by: ['fileType'],
        _count: { _all: true },
        _sum: { size: true },
      }),
      this.model.groupBy({
        by: ['processingStatus'],
        _count: { _all: true },
      }),
    ])

    const byFileType: Record<string, { count: number; size: number }> = {}
    fileTypeStats.forEach(stat => {
      byFileType[stat.fileType] = {
        count: stat._count._all,
        size: stat._sum.size || 0,
      }
    })

    const byProcessingStatus: Record<string, number> = {}
    processingStatusStats.forEach(stat => {
      byProcessingStatus[stat.processingStatus] = stat._count._all
    })

    return {
      totalFiles,
      totalSize: fileSizes._sum.size || 0,
      byFileType,
      byProcessingStatus,
    }
  }

  // Advanced filtering
  async findManyWithFilters(
    filters: FileFilters,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<UploadedFile>> {
    const where: FileWhereInput = {}

    if (filters.userId) {
      where.userId = filters.userId
    }

    if (filters.fileType) {
      where.fileType = filters.fileType
    }

    if (filters.processingStatus) {
      where.processingStatus = filters.processingStatus
    }

    if (filters.mimeType) {
      where.mimeType = filters.mimeType
    }

    if (filters.dateRange) {
      where.createdAt = {}
      if (filters.dateRange.from) {
        where.createdAt.gte = filters.dateRange.from
      }
      if (filters.dateRange.to) {
        where.createdAt.lte = filters.dateRange.to
      }
    }

    return await this.findMany({
      where,
      pagination,
      orderBy: { createdAt: 'desc' },
    })
  }

  // Find files by processing status
  async findByProcessingStatus(
    status: Prisma.ProcessingStatus,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<UploadedFile>> {
    return await this.findMany({
      where: { processingStatus: status },
      pagination,
      orderBy: { createdAt: 'desc' },
    })
  }

  // Find files by file type
  async findByFileType(
    fileType: Prisma.FileType,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<UploadedFile>> {
    return await this.findMany({
      where: { fileType },
      pagination,
      orderBy: { createdAt: 'desc' },
    })
  }

  // Find large files
  async findLargeFiles(
    minSizeBytes: number = 5 * 1024 * 1024, // 5MB
    pagination?: PaginationInput
  ): Promise<PaginatedResult<UploadedFile>> {
    return await this.findMany({
      where: {
        size: { gte: minSizeBytes },
      },
      pagination,
      orderBy: { size: 'desc' },
    })
  }

  // Find files that failed processing
  async findFailedFiles(pagination?: PaginationInput): Promise<PaginatedResult<UploadedFile>> {
    return await this.findMany({
      where: {
        processingStatus: 'FAILED',
      },
      pagination,
      orderBy: { updatedAt: 'desc' },
    })
  }

  // Get file usage in jobs
  async getFileUsage(fileId: string): Promise<{
    asPersonPhoto: number
    asProductImage: number
    activeJobs: number
  }> {
    const [asPersonPhoto, asProductImage, activeJobs] = await Promise.all([
      this.db.tryOnJob.count({
        where: { personPhotoId: fileId },
      }),
      this.db.tryOnJob.count({
        where: { productImageId: fileId },
      }),
      this.db.tryOnJob.count({
        where: {
          OR: [
            { personPhotoId: fileId },
            { productImageId: fileId },
          ],
          status: {
            in: ['QUEUED', 'PREPROCESSING', 'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING'],
          },
        },
      }),
    ])

    return {
      asPersonPhoto,
      asProductImage,
      activeJobs,
    }
  }

  // Update file metadata
  async updateMetadata(
    id: string,
    metadata: Prisma.InputJsonValue
  ): Promise<UploadedFile> {
    return await this.model.update({
      where: { id },
      data: { metadata },
    })
  }

  // Batch update expiration times
  async extendExpirationTime(
    fileIds: string[],
    newExpiresAt: Date
  ): Promise<{ count: number }> {
    return await this.model.updateMany({
      where: {
        id: { in: fileIds },
      },
      data: {
        expiresAt: newExpiresAt,
      },
    })
  }
}