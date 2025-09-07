import { NextRequest } from 'next/server'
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

interface RouteContext {
  params: { jobId: string }
}

// GET /api/jobs/[jobId] - Get job details with processing logs
const getJobDetails = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest, { params }: RouteContext) => {
  const { jobId } = params

  try {
    // Find job with details
    const job = await repositories.jobs.findWithDetails(jobId)
    
    if (!job) {
      return createErrorResponse(
        'JOB_NOT_FOUND',
        'Job not found',
        404
      )
    }

    // Check if user owns the job
    if (job.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied',
        403
      )
    }

    // Calculate processing time if completed
    let processingTimeMs: number | undefined
    if (job.processingStartedAt && job.processingCompletedAt) {
      processingTimeMs = job.processingCompletedAt.getTime() - job.processingStartedAt.getTime()
    }

    // Get current processing step and progress
    const latestLog = job.processingLogs?.[job.processingLogs.length - 1]
    const currentStep = latestLog?.step || 'QUEUED'
    
    // Calculate progress based on current step
    const stepOrder = [
      'UPLOAD', 'VALIDATION', 'CONTENT_MODERATION', 'PREPROCESSING',
      'PERSON_SEGMENTATION', 'PRODUCT_SEGMENTATION', 'POSE_DETECTION',
      'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING', 'WATERMARKING', 'FINALIZATION'
    ]
    
    const currentStepIndex = stepOrder.indexOf(currentStep)
    const progress = currentStepIndex >= 0 
      ? Math.round((currentStepIndex / (stepOrder.length - 1)) * 100)
      : 0

    // Estimate remaining time based on current progress and average processing time
    let estimatedTimeRemaining: number | undefined
    if (job.status === 'QUEUED') {
      // Get queue statistics to estimate wait time
      const queueStats = await repositories.jobs.getQueueStats()
      estimatedTimeRemaining = queueStats.avgWaitTime + 8000 // Add processing time estimate
    } else if (job.processingStartedAt && !job.processingCompletedAt) {
      const elapsed = Date.now() - job.processingStartedAt.getTime()
      const estimatedTotal = 8000 // 8 seconds target
      estimatedTimeRemaining = Math.max(0, estimatedTotal - elapsed)
    }

    const response = {
      id: job.id,
      status: job.status,
      progress,
      currentStep: latestLog?.step || 'QUEUED',
      processingStartedAt: job.processingStartedAt?.toISOString(),
      processingCompletedAt: job.processingCompletedAt?.toISOString(),
      processingTimeMs,
      estimatedTimeRemaining,
      finalResultUrls: job.finalResultUrls,
      intermediateResultUrl: job.intermediateResultUrl,
      errorMessage: job.errorMessage,
      errorCode: job.errorCode,
      costUsd: job.costUsd,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
      
      // Include file information
      personPhoto: {
        id: job.personPhoto.id,
        filename: job.personPhoto.filename,
        originalName: job.personPhoto.originalName,
        url: job.personPhoto.url,
        metadata: job.personPhoto.metadata,
      },
      
      productImage: {
        id: job.productImage.id,
        filename: job.productImage.filename,
        originalName: job.productImage.originalName,
        url: job.productImage.url,
        metadata: job.productImage.metadata,
      },

      // Include quality metrics if available
      qualityMetrics: job.qualityMetrics ? {
        lpipsScore: job.qualityMetrics.lpipsScore,
        ssimScore: job.qualityMetrics.ssimScore,
        arcfaceSimilarity: job.qualityMetrics.arcfaceSimilarity,
        processingTimeMs: job.qualityMetrics.processingTimeMs,
        seamQualityScore: job.qualityMetrics.seamQualityScore,
      } : null,

      // Include recent processing logs
      processingLogs: job.processingLogs?.slice(-5).map(log => ({
        step: log.step,
        status: log.status,
        message: log.message,
        startTime: log.startTime.toISOString(),
        endTime: log.endTime?.toISOString(),
        duration: log.duration,
      })) || [],
    }

    return createSuccessResponse(response)
  } catch (error) {
    console.error('Get job details failed:', error)
    return createErrorResponse(
      'GET_JOB_FAILED',
      'Failed to get job details',
      500
    )
  }
})

export { getJobDetails as GET }

// DELETE /api/jobs/[jobId] - Cancel job (only if not completed)
const cancelJob = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest, { params }: RouteContext) => {
  const { jobId } = params

  try {
    // Find job
    const job = await repositories.jobs.findById(jobId)
    
    if (!job) {
      return createErrorResponse(
        'JOB_NOT_FOUND',
        'Job not found',
        404
      )
    }

    // Check if user owns the job
    if (job.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied',
        403
      )
    }

    // Check if job can be cancelled
    if (job.status === 'COMPLETED') {
      return createErrorResponse(
        'JOB_ALREADY_COMPLETED',
        'Job is already completed and cannot be cancelled',
        400
      )
    }

    if (job.status === 'FAILED') {
      return createErrorResponse(
        'JOB_ALREADY_FAILED',
        'Job has already failed',
        400
      )
    }

    // Update job status to failed
    const updatedJob = await repositories.jobs.updateStatus(
      jobId,
      'FAILED',
      'Job cancelled by user',
      'USER_CANCELLED'
    )

    // TODO: Remove job from processing queue
    // This will be implemented in the task queue system

    return createSuccessResponse({
      id: updatedJob.id,
      status: updatedJob.status,
      cancelledAt: updatedJob.updatedAt.toISOString(),
    })
  } catch (error) {
    console.error('Cancel job failed:', error)
    return createErrorResponse(
      'CANCEL_JOB_FAILED',
      'Failed to cancel job',
      500
    )
  }
})

export { cancelJob as DELETE }