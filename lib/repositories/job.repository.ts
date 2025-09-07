import { Prisma } from '@prisma/client'
import { BaseRepository } from './base.repository'
import {
  TryOnJob,
  TryOnJobWithDetails,
  CreateJobInput,
  UpdateJobInput,
  JobWhereInput,
  JobFilters,
  PaginationInput,
  PaginatedResult,
} from '../models'

export interface IJobRepository {
  create(data: CreateJobInput): Promise<TryOnJob>
  findById(id: string): Promise<TryOnJob | null>
  findWithDetails(id: string): Promise<TryOnJobWithDetails | null>
  findByUserId(userId: string, pagination?: PaginationInput): Promise<PaginatedResult<TryOnJob>>
  findByStatus(status: Prisma.JobStatus, pagination?: PaginationInput): Promise<PaginatedResult<TryOnJob>>
  updateStatus(id: string, status: Prisma.JobStatus, errorMessage?: string, errorCode?: string): Promise<TryOnJob>
  addResult(id: string, resultUrl: string): Promise<TryOnJob>
  setResults(id: string, resultUrls: string[]): Promise<TryOnJob>
  getProcessingStats(dateRange?: { from: Date; to: Date }): Promise<{
    totalJobs: number
    completedJobs: number
    failedJobs: number
    averageProcessingTime: number
    totalCost: number
    byStatus: Record<string, number>
  }>
  findStuckJobs(timeoutMinutes?: number): Promise<TryOnJob[]>
  findJobsForCleanup(daysOld?: number): Promise<TryOnJob[]>
}

export class JobRepository 
  extends BaseRepository<TryOnJob, CreateJobInput, UpdateJobInput, JobWhereInput>
  implements IJobRepository {
  
  protected modelName = 'TryOnJob' as Prisma.ModelName

  async findWithDetails(id: string): Promise<TryOnJobWithDetails | null> {
    return await this.model.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            deviceId: true,
            dailyUsageCount: true,
            lastUsedAt: true,
          },
        },
        personPhoto: {
          select: {
            id: true,
            filename: true,
            originalName: true,
            url: true,
            fileType: true,
            metadata: true,
          },
        },
        productImage: {
          select: {
            id: true,
            filename: true,
            originalName: true,
            url: true,
            fileType: true,
            metadata: true,
          },
        },
        qualityMetrics: true,
        processingLogs: {
          orderBy: { startTime: 'asc' },
        },
      },
    })
  }

  async findByUserId(
    userId: string,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<TryOnJob>> {
    return await this.findMany({
      where: { userId },
      pagination,
      orderBy: { createdAt: 'desc' },
    })
  }

  async findByStatus(
    status: Prisma.JobStatus,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<TryOnJob>> {
    return await this.findMany({
      where: { status },
      pagination,
      orderBy: { createdAt: 'asc' }, // Oldest first for processing queue
    })
  }

  async updateStatus(
    id: string,
    status: Prisma.JobStatus,
    errorMessage?: string,
    errorCode?: string
  ): Promise<TryOnJob> {
    const updateData: Prisma.TryOnJobUpdateInput = {
      status,
      updatedAt: new Date(),
    }

    if (status === 'PREPROCESSING' && !errorMessage) {
      updateData.processingStartedAt = new Date()
    }

    if (status === 'COMPLETED' || status === 'FAILED') {
      updateData.processingCompletedAt = new Date()
    }

    if (errorMessage) {
      updateData.errorMessage = errorMessage
    }

    if (errorCode) {
      updateData.errorCode = errorCode
    }

    return await this.model.update({
      where: { id },
      data: updateData,
    })
  }

  async addResult(id: string, resultUrl: string): Promise<TryOnJob> {
    const job = await this.findById(id)
    if (!job) throw new Error('Job not found')

    const updatedUrls = [...job.finalResultUrls, resultUrl]

    return await this.model.update({
      where: { id },
      data: {
        finalResultUrls: updatedUrls,
        updatedAt: new Date(),
      },
    })
  }

  async setResults(id: string, resultUrls: string[]): Promise<TryOnJob> {
    return await this.model.update({
      where: { id },
      data: {
        finalResultUrls: resultUrls,
        updatedAt: new Date(),
      },
    })
  }

  async getProcessingStats(dateRange?: { from: Date; to: Date }): Promise<{
    totalJobs: number
    completedJobs: number
    failedJobs: number
    averageProcessingTime: number
    totalCost: number
    byStatus: Record<string, number>
  }> {
    const where: JobWhereInput = {}
    
    if (dateRange) {
      where.createdAt = {
        gte: dateRange.from,
        lte: dateRange.to,
      }
    }

    const [
      totalJobs,
      completedJobs,
      failedJobs,
      costStats,
      processingTimes,
      statusCounts,
    ] = await Promise.all([
      this.model.count({ where }),
      this.model.count({
        where: { ...where, status: 'COMPLETED' },
      }),
      this.model.count({
        where: { ...where, status: 'FAILED' },
      }),
      this.model.aggregate({
        where,
        _sum: { costUsd: true },
      }),
      this.model.findMany({
        where: {
          ...where,
          processingStartedAt: { not: null },
          processingCompletedAt: { not: null },
        },
        select: {
          processingStartedAt: true,
          processingCompletedAt: true,
        },
      }),
      this.model.groupBy({
        where,
        by: ['status'],
        _count: { _all: true },
      }),
    ])

    // Calculate average processing time
    const processingTimesMs = processingTimes
      .filter(job => job.processingStartedAt && job.processingCompletedAt)
      .map(job => 
        job.processingCompletedAt!.getTime() - job.processingStartedAt!.getTime()
      )
    
    const averageProcessingTime = processingTimesMs.length > 0
      ? Math.round(processingTimesMs.reduce((a, b) => a + b, 0) / processingTimesMs.length)
      : 0

    // Convert status counts to object
    const byStatus: Record<string, number> = {}
    statusCounts.forEach(stat => {
      byStatus[stat.status] = stat._count._all
    })

    return {
      totalJobs,
      completedJobs,
      failedJobs,
      averageProcessingTime,
      totalCost: costStats._sum.costUsd || 0,
      byStatus,
    }
  }

  async findStuckJobs(timeoutMinutes: number = 30): Promise<TryOnJob[]> {
    const cutoffTime = new Date()
    cutoffTime.setMinutes(cutoffTime.getMinutes() - timeoutMinutes)

    return await this.model.findMany({
      where: {
        status: {
          in: ['PREPROCESSING', 'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING'],
        },
        processingStartedAt: {
          lt: cutoffTime,
        },
      },
      orderBy: { processingStartedAt: 'asc' },
    })
  }

  async findJobsForCleanup(daysOld: number = 7): Promise<TryOnJob[]> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysOld)

    return await this.model.findMany({
      where: {
        status: { in: ['COMPLETED', 'FAILED'] },
        processingCompletedAt: { lt: cutoffDate },
      },
      orderBy: { processingCompletedAt: 'asc' },
    })
  }

  // Advanced filtering
  async findManyWithFilters(
    filters: JobFilters,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<TryOnJob>> {
    const where: JobWhereInput = {}

    if (filters.userId) {
      where.userId = filters.userId
    }

    if (filters.status) {
      where.status = filters.status
    }

    if (filters.minCost !== undefined || filters.maxCost !== undefined) {
      where.costUsd = {}
      if (filters.minCost !== undefined) {
        where.costUsd.gte = filters.minCost
      }
      if (filters.maxCost !== undefined) {
        where.costUsd.lte = filters.maxCost
      }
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

  // Find jobs by processing time range
  async findJobsByProcessingTime(
    minMs: number,
    maxMs?: number,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<TryOnJob>> {
    const jobs = await this.model.findMany({
      where: {
        processingStartedAt: { not: null },
        processingCompletedAt: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Filter by processing time in JavaScript (since Prisma doesn't support computed fields in where)
    const filteredJobs = jobs.filter(job => {
      if (!job.processingStartedAt || !job.processingCompletedAt) return false
      
      const processingTime = job.processingCompletedAt.getTime() - job.processingStartedAt.getTime()
      if (processingTime < minMs) return false
      if (maxMs && processingTime > maxMs) return false
      
      return true
    })

    const { page = 1, limit = 20 } = pagination || {}
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedData = filteredJobs.slice(startIndex, endIndex)

    return {
      data: paginatedData,
      pagination: {
        page,
        limit,
        total: filteredJobs.length,
        totalPages: Math.ceil(filteredJobs.length / limit),
        hasNextPage: endIndex < filteredJobs.length,
        hasPreviousPage: page > 1,
      },
    }
  }

  // Find expensive jobs
  async findExpensiveJobs(
    minCost: number = 0.15,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<TryOnJob>> {
    return await this.findMany({
      where: {
        costUsd: { gte: minCost },
      },
      pagination,
      orderBy: { costUsd: 'desc' },
    })
  }

  // Update job cost
  async updateCost(id: string, costUsd: number): Promise<TryOnJob> {
    return await this.model.update({
      where: { id },
      data: { costUsd },
    })
  }

  // Set intermediate result
  async setIntermediateResult(id: string, resultUrl: string): Promise<TryOnJob> {
    return await this.model.update({
      where: { id },
      data: {
        intermediateResultUrl: resultUrl,
        updatedAt: new Date(),
      },
    })
  }

  // Get queue statistics
  async getQueueStats(): Promise<{
    queued: number
    processing: number
    completed: number
    failed: number
    avgWaitTime: number
  }> {
    const [counts, waitTimes] = await Promise.all([
      this.model.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.model.findMany({
        where: {
          processingStartedAt: { not: null },
        },
        select: {
          createdAt: true,
          processingStartedAt: true,
        },
      }),
    ])

    const countsByStatus = counts.reduce((acc, count) => {
      acc[count.status] = count._count._all
      return acc
    }, {} as Record<string, number>)

    const avgWaitTime = waitTimes.length > 0
      ? waitTimes.reduce((sum, job) => {
          return sum + (job.processingStartedAt!.getTime() - job.createdAt.getTime())
        }, 0) / waitTimes.length
      : 0

    return {
      queued: countsByStatus.QUEUED || 0,
      processing: (countsByStatus.PREPROCESSING || 0) + 
                 (countsByStatus.VTON_PROCESSING || 0) + 
                 (countsByStatus.POSTPROCESSING || 0) + 
                 (countsByStatus.BEAUTIFYING || 0),
      completed: countsByStatus.COMPLETED || 0,
      failed: countsByStatus.FAILED || 0,
      avgWaitTime: Math.round(avgWaitTime),
    }
  }
}