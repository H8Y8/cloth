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
import { JobStatus } from '@prisma/client'

// Validation schemas
const CreateJobSchema = z.object({
  personPhotoId: z.string().min(1, 'Person photo ID is required'),
  productImageId: z.string().min(1, 'Product image ID is required'),
})

const GetJobsSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(20),
  status: z.enum(['QUEUED', 'PREPROCESSING', 'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING', 'COMPLETED', 'FAILED']).optional(),
})

// POST /api/jobs - Create new try-on job
const createJob = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 10, windowMs: 60 * 60 * 1000 }), // 10 per hour
  withAuth(),
  withValidation(CreateJobSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof CreateJobSchema>) => {
  const { personPhotoId, productImageId } = validatedData

  try {
    // Check user's daily usage
    const user = await repositories.users.findById(req.user!.id)
    if (!user || user.dailyUsageCount >= 20) {
      return createErrorResponse(
        'USAGE_LIMIT_EXCEEDED',
        'Daily job limit exceeded',
        429
      )
    }

    // Verify files exist and belong to user
    const [personPhoto, productImage] = await Promise.all([
      repositories.files.findById(personPhotoId),
      repositories.files.findById(productImageId),
    ])

    if (!personPhoto || personPhoto.userId !== req.user!.id) {
      return createErrorResponse(
        'PERSON_PHOTO_NOT_FOUND',
        'Person photo not found or access denied',
        404
      )
    }

    if (!productImage || productImage.userId !== req.user!.id) {
      return createErrorResponse(
        'PRODUCT_IMAGE_NOT_FOUND',
        'Product image not found or access denied',
        404
      )
    }

    // Verify file types
    if (personPhoto.fileType !== 'PERSON_PHOTO') {
      return createErrorResponse(
        'INVALID_PERSON_PHOTO_TYPE',
        'File must be a person photo',
        400
      )
    }

    if (productImage.fileType !== 'PRODUCT_IMAGE') {
      return createErrorResponse(
        'INVALID_PRODUCT_IMAGE_TYPE',
        'File must be a product image',
        400
      )
    }

    // Check if files have expired
    if (personPhoto.expiresAt < new Date() || productImage.expiresAt < new Date()) {
      return createErrorResponse(
        'FILES_EXPIRED',
        'One or more files have expired',
        410
      )
    }

    // Create job
    const job = await repositories.jobs.create({
      user: {
        connect: { id: req.user!.id }
      },
      personPhoto: {
        connect: { id: personPhotoId }
      },
      productImage: {
        connect: { id: productImageId }
      },
      status: 'QUEUED',
      finalResultUrls: [],
      costUsd: 0.0,
    })

    // Increment user's usage count
    await repositories.users.incrementUsageCount(req.user!.id)

    // TODO: Add job to processing queue
    // This will be implemented in the task queue system

    return createSuccessResponse({
      jobId: job.id,
      status: job.status,
      createdAt: job.createdAt.toISOString(),
      estimatedWaitTime: 60, // seconds - to be calculated from queue
    }, 201)
  } catch (error) {
    console.error('Create job failed:', error)
    return createErrorResponse(
      'CREATE_JOB_FAILED',
      'Failed to create job',
      500
    )
  }
})

export { createJob as POST }

// GET /api/jobs - List user's jobs
const getJobs = compose(
  withErrorHandler(),
  withCors(),
  withAuth(),
  withValidation(GetJobsSchema)
)(async (req: AuthenticatedRequest, validatedData: z.infer<typeof GetJobsSchema>) => {
  const { page, limit, status } = validatedData

  try {
    const filters: any = {
      userId: req.user!.id,
    }

    if (status) {
      filters.status = { equals: status }
    }

    const result = await repositories.jobs.findManyWithFilters(
      filters,
      { page, limit }
    )

    const jobs = result.data.map(job => ({
      id: job.id,
      status: job.status,
      processingStartedAt: job.processingStartedAt?.toISOString(),
      processingCompletedAt: job.processingCompletedAt?.toISOString(),
      finalResultUrls: job.finalResultUrls,
      errorMessage: job.errorMessage,
      errorCode: job.errorCode,
      costUsd: job.costUsd,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    }))

    return createSuccessResponse({
      jobs,
      pagination: result.pagination,
    })
  } catch (error) {
    console.error('Get jobs failed:', error)
    return createErrorResponse(
      'GET_JOBS_FAILED',
      'Failed to retrieve jobs',
      500
    )
  }
})

export { getJobs as GET }