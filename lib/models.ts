// Re-export Prisma types with additional utilities
export type {
  User,
  UploadedFile,
  TryOnJob,
  QualityMetrics,
  ProcessingLog,
  ContentModerationResult,
  RateLimitLog,
  SystemMetrics,
  CostTracking,
  FileType,
  ProcessingStatus,
  JobStatus,
  ProcessingStep,
  Prisma,
} from '@prisma/client'

import { Prisma } from '@prisma/client'

// Extended types with relations
export type UserWithFiles = Prisma.UserGetPayload<{
  include: { files: true; jobs: true }
}>

export type TryOnJobWithDetails = Prisma.TryOnJobGetPayload<{
  include: {
    user: true
    personPhoto: true
    productImage: true
    qualityMetrics: true
    processingLogs: true
  }
}>

export type UploadedFileWithModeration = Prisma.UploadedFileGetPayload<{
  include: { moderationResults: true }
}>

// Create input types
export type CreateUserInput = Prisma.UserCreateInput
export type CreateFileInput = Prisma.UploadedFileCreateInput
export type CreateJobInput = Prisma.TryOnJobCreateInput
export type CreateQualityMetricsInput = Prisma.QualityMetricsCreateInput
export type CreateModerationResultInput = Prisma.ContentModerationResultCreateInput

// Update input types
export type UpdateUserInput = Prisma.UserUpdateInput
export type UpdateFileInput = Prisma.UploadedFileUpdateInput
export type UpdateJobInput = Prisma.TryOnJobUpdateInput

// Where clauses
export type UserWhereInput = Prisma.UserWhereInput
export type FileWhereInput = Prisma.UploadedFileWhereInput
export type JobWhereInput = Prisma.TryOnJobWhereInput

// Select types for optimized queries
export const userSelectBasic = {
  id: true,
  deviceId: true,
  dailyUsageCount: true,
  lastUsedAt: true,
  isBlocked: true,
} satisfies Prisma.UserSelect

export const fileSelectBasic = {
  id: true,
  filename: true,
  originalName: true,
  mimeType: true,
  size: true,
  url: true,
  fileType: true,
  processingStatus: true,
  createdAt: true,
} satisfies Prisma.UploadedFileSelect

export const jobSelectBasic = {
  id: true,
  status: true,
  processingStartedAt: true,
  processingCompletedAt: true,
  errorMessage: true,
  errorCode: true,
  costUsd: true,
  createdAt: true,
} satisfies Prisma.TryOnJobSelect

export const jobSelectWithDetails = {
  id: true,
  status: true,
  processingStartedAt: true,
  processingCompletedAt: true,
  errorMessage: true,
  errorCode: true,
  finalResultUrls: true,
  costUsd: true,
  createdAt: true,
  user: {
    select: userSelectBasic,
  },
  personPhoto: {
    select: fileSelectBasic,
  },
  productImage: {
    select: fileSelectBasic,
  },
  qualityMetrics: true,
} satisfies Prisma.TryOnJobSelect

// Ordering options
export const defaultUserOrdering: Prisma.UserOrderByWithRelationInput = {
  lastUsedAt: 'desc',
}

export const defaultFileOrdering: Prisma.UploadedFileOrderByWithRelationInput = {
  createdAt: 'desc',
}

export const defaultJobOrdering: Prisma.TryOnJobOrderByWithRelationInput = {
  createdAt: 'desc',
}

// Pagination types
export interface PaginationInput {
  page?: number
  limit?: number
  orderBy?: Record<string, 'asc' | 'desc'>
}

export interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

// Common filter types
export interface DateRangeFilter {
  from?: Date
  to?: Date
}

export interface UserFilters {
  deviceId?: string
  ipAddress?: string
  isBlocked?: boolean
  dateRange?: DateRangeFilter
}

export interface FileFilters {
  userId?: string
  fileType?: Prisma.EnumFileTypeFilter
  processingStatus?: Prisma.EnumProcessingStatusFilter
  mimeType?: string
  dateRange?: DateRangeFilter
}

export interface JobFilters {
  userId?: string
  status?: Prisma.EnumJobStatusFilter
  dateRange?: DateRangeFilter
  minCost?: number
  maxCost?: number
}

// Quality metrics thresholds
export interface QualityThresholds {
  lpipsMax: number
  ssimMin: number
  arcfaceMin: number
  seamQualityMin?: number
}

export const DEFAULT_QUALITY_THRESHOLDS: QualityThresholds = {
  lpipsMax: 0.30,
  ssimMin: 0.70,
  arcfaceMin: 0.45,
  seamQualityMin: 0.80,
}

// Status transition helpers
export const JOB_STATUS_TRANSITIONS: Record<
  Prisma.JobStatus,
  Prisma.JobStatus[]
> = {
  QUEUED: ['PREPROCESSING', 'FAILED'],
  PREPROCESSING: ['VTON_PROCESSING', 'FAILED'],
  VTON_PROCESSING: ['POSTPROCESSING', 'FAILED'],
  POSTPROCESSING: ['BEAUTIFYING', 'COMPLETED', 'FAILED'],
  BEAUTIFYING: ['COMPLETED', 'FAILED'],
  COMPLETED: [],
  FAILED: ['QUEUED'], // Allow retry
}

export function canTransitionJobStatus(
  from: Prisma.JobStatus,
  to: Prisma.JobStatus
): boolean {
  return JOB_STATUS_TRANSITIONS[from].includes(to)
}

// Processing step helpers
export const PROCESSING_STEP_ORDER: Prisma.ProcessingStep[] = [
  'UPLOAD',
  'VALIDATION',
  'CONTENT_MODERATION',
  'PREPROCESSING',
  'PERSON_SEGMENTATION',
  'PRODUCT_SEGMENTATION',
  'POSE_DETECTION',
  'VTON_PROCESSING',
  'POSTPROCESSING',
  'BEAUTIFYING',
  'WATERMARKING',
  'FINALIZATION',
]

export function getStepProgress(step: Prisma.ProcessingStep): number {
  const index = PROCESSING_STEP_ORDER.indexOf(step)
  return index === -1 ? 0 : Math.round((index / (PROCESSING_STEP_ORDER.length - 1)) * 100)
}