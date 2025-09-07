import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  withAuth,
  withValidation,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
  AuthenticatedRequest,
} from '../../../lib/api/middleware'
import { repositories } from '../../../lib/repositories'

// Validation schema
const GetStatsSchema = z.object({
  period: z.enum(['day', 'week', 'month']).default('day'),
})

// GET /api/stats - Get user statistics
const getStats = compose(
  withErrorHandler(),
  withCors(),
  withAuth(),
  withValidation(GetStatsSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof GetStatsSchema>) => {
  const { period } = validatedData

  try {
    // Calculate date range based on period
    const now = new Date()
    const from = new Date()
    
    switch (period) {
      case 'day':
        from.setHours(0, 0, 0, 0)
        break
      case 'week':
        from.setDate(now.getDate() - 7)
        from.setHours(0, 0, 0, 0)
        break
      case 'month':
        from.setMonth(now.getMonth() - 1)
        from.setHours(0, 0, 0, 0)
        break
    }

    const dateRange = { from, to: now }

    // Get user's statistics
    const [
      userFiles,
      userJobs,
      jobStats,
    ] = await Promise.all([
      repositories.files.findManyWithFilters(
        { userId: req.user!.id, dateRange },
        { page: 1, limit: 1000 }
      ),
      repositories.jobs.findManyWithFilters(
        { userId: req.user!.id, dateRange },
        { page: 1, limit: 1000 }
      ),
      repositories.jobs.getProcessingStats(dateRange),
    ])

    // Calculate user-specific stats
    const userJobStats = userJobs.data.reduce((acc, job) => {
      acc.totalCost += job.costUsd
      
      if (job.status === 'COMPLETED') {
        acc.completedJobs++
        
        if (job.processingStartedAt && job.processingCompletedAt) {
          const processingTime = job.processingCompletedAt.getTime() - job.processingStartedAt.getTime()
          acc.totalProcessingTime += processingTime
          acc.processedJobsCount++
        }
      } else if (job.status === 'FAILED') {
        acc.failedJobs++
      }
      
      return acc
    }, {
      totalCost: 0,
      completedJobs: 0,
      failedJobs: 0,
      totalProcessingTime: 0,
      processedJobsCount: 0,
    })

    const avgProcessingTime = userJobStats.processedJobsCount > 0
      ? Math.round(userJobStats.totalProcessingTime / userJobStats.processedJobsCount)
      : 0

    // File type breakdown
    const fileTypeBreakdown = userFiles.data.reduce((acc, file) => {
      acc[file.fileType] = (acc[file.fileType] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // Job status breakdown
    const jobStatusBreakdown = userJobs.data.reduce((acc, job) => {
      acc[job.status] = (acc[job.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const stats = {
      period,
      dateRange: {
        from: from.toISOString(),
        to: now.toISOString(),
      },
      
      // File statistics
      files: {
        total: userFiles.pagination.total,
        byType: fileTypeBreakdown,
      },
      
      // Job statistics
      jobs: {
        total: userJobs.pagination.total,
        completed: userJobStats.completedJobs,
        failed: userJobStats.failedJobs,
        byStatus: jobStatusBreakdown,
      },
      
      // Performance metrics
      performance: {
        averageProcessingTime: avgProcessingTime,
        totalProcessingTime: userJobStats.totalProcessingTime,
        successRate: userJobs.pagination.total > 0 
          ? Math.round((userJobStats.completedJobs / userJobs.pagination.total) * 100)
          : 0,
      },
      
      // Cost tracking
      costs: {
        totalSpent: userJobStats.totalCost,
        averagePerJob: userJobs.pagination.total > 0
          ? userJobStats.totalCost / userJobs.pagination.total
          : 0,
      },
    }

    return createSuccessResponse(stats)
  } catch (error) {
    console.error('Get stats failed:', error)
    return createErrorResponse(
      'GET_STATS_FAILED',
      'Failed to get statistics',
      500
    )
  }
})

export { getStats as GET }