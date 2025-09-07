import { z } from 'zod'
import { FileType, ProcessingStatus, JobStatus, ProcessingStep } from '@prisma/client'

// Enum validations
export const FileTypeSchema = z.nativeEnum(FileType)
export const ProcessingStatusSchema = z.nativeEnum(ProcessingStatus)
export const JobStatusSchema = z.nativeEnum(JobStatus)
export const ProcessingStepSchema = z.nativeEnum(ProcessingStep)

// User validation schemas
export const CreateUserSchema = z.object({
  deviceId: z.string().min(1, 'Device ID is required'),
  ipAddress: z.string().ip('Valid IP address required'),
})

export const UpdateUserSchema = z.object({
  dailyUsageCount: z.number().int().min(0).optional(),
  lastUsedAt: z.date().optional(),
  isBlocked: z.boolean().optional(),
})

// File validation schemas
export const FileMetadataSchema = z.object({
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  format: z.string().optional(),
  hasAlpha: z.boolean().optional(),
  colorProfile: z.string().optional(),
  exifData: z.record(z.unknown()).optional(),
})

export const CreateFileSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  filename: z.string().min(1, 'Filename is required'),
  originalName: z.string().min(1, 'Original name is required'),
  mimeType: z.string().regex(/^image\/(jpeg|png|webp)$/, 'Invalid image format'),
  size: z.number().int().positive('File size must be positive'),
  url: z.string().url('Valid URL required'),
  fileType: FileTypeSchema,
  metadata: FileMetadataSchema.optional(),
  expiresAt: z.date(),
})

export const UpdateFileSchema = z.object({
  processingStatus: ProcessingStatusSchema.optional(),
  metadata: FileMetadataSchema.optional(),
})

// Try-on job validation schemas
export const CreateTryOnJobSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  personPhotoId: z.string().min(1, 'Person photo ID is required'),
  productImageId: z.string().min(1, 'Product image ID is required'),
})

export const UpdateTryOnJobSchema = z.object({
  status: JobStatusSchema.optional(),
  intermediateResultUrl: z.string().url().optional(),
  finalResultUrls: z.array(z.string().url()).optional(),
  processingStartedAt: z.date().optional(),
  processingCompletedAt: z.date().optional(),
  errorMessage: z.string().optional(),
  errorCode: z.string().optional(),
  costUsd: z.number().min(0).optional(),
})

// Quality metrics validation schema
export const QualityMetricsSchema = z.object({
  jobId: z.string().min(1, 'Job ID is required'),
  lpipsScore: z.number().min(0).max(1, 'LPIPS score must be between 0 and 1'),
  ssimScore: z.number().min(0).max(1, 'SSIM score must be between 0 and 1'),
  arcfaceSimilarity: z.number().min(0).max(1, 'ArcFace similarity must be between 0 and 1'),
  processingTimeMs: z.number().int().positive('Processing time must be positive'),
  seamQualityScore: z.number().min(0).max(1).optional(),
})

// Processing log validation schema
export const ProcessingLogSchema = z.object({
  jobId: z.string().min(1, 'Job ID is required'),
  step: ProcessingStepSchema,
  status: ProcessingStatusSchema,
  message: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
  startTime: z.date(),
  endTime: z.date().optional(),
  duration: z.number().int().min(0).optional(),
})

// Content moderation validation schema
export const ContentModerationSchema = z.object({
  fileId: z.string().min(1, 'File ID is required'),
  userId: z.string().min(1, 'User ID is required'),
  isApproved: z.boolean(),
  flags: z.array(z.string()),
  confidence: z.number().min(0).max(1, 'Confidence must be between 0 and 1'),
  moderatorId: z.string().optional(),
})

// Rate limiting validation schema
export const RateLimitLogSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  action: z.string().min(1, 'Action is required'),
  count: z.number().int().positive(),
  windowStart: z.date(),
  windowEnd: z.date(),
})

// System metrics validation schema
export const SystemMetricsSchema = z.object({
  metricName: z.string().min(1, 'Metric name is required'),
  metricValue: z.number(),
  unit: z.string().optional(),
  tags: z.record(z.unknown()).optional(),
})

// Cost tracking validation schema
export const CostTrackingSchema = z.object({
  jobId: z.string().optional(),
  service: z.string().min(1, 'Service is required'),
  costUsd: z.number().min(0, 'Cost must be non-negative'),
  description: z.string().optional(),
  billingDate: z.date(),
})

// API request validation schemas
export const PaginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(20),
  orderBy: z.record(z.enum(['asc', 'desc'])).optional(),
})

export const DateRangeSchema = z.object({
  from: z.date().optional(),
  to: z.date().optional(),
}).refine(
  (data) => {
    if (data.from && data.to) {
      return data.from <= data.to
    }
    return true
  },
  {
    message: 'From date must be before or equal to to date',
  }
)

export const UserFiltersSchema = z.object({
  deviceId: z.string().optional(),
  ipAddress: z.string().ip().optional(),
  isBlocked: z.boolean().optional(),
  dateRange: DateRangeSchema.optional(),
})

export const FileFiltersSchema = z.object({
  userId: z.string().optional(),
  fileType: FileTypeSchema.optional(),
  processingStatus: ProcessingStatusSchema.optional(),
  mimeType: z.string().optional(),
  dateRange: DateRangeSchema.optional(),
})

export const JobFiltersSchema = z.object({
  userId: z.string().optional(),
  status: JobStatusSchema.optional(),
  dateRange: DateRangeSchema.optional(),
  minCost: z.number().min(0).optional(),
  maxCost: z.number().min(0).optional(),
}).refine(
  (data) => {
    if (data.minCost !== undefined && data.maxCost !== undefined) {
      return data.minCost <= data.maxCost
    }
    return true
  },
  {
    message: 'Minimum cost must be less than or equal to maximum cost',
  }
)

// File upload validation
export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
export const SUPPORTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const FileUploadSchema = z.object({
  file: z.any()
    .refine((file) => file instanceof File, 'Must be a file')
    .refine((file) => file.size <= MAX_FILE_SIZE, 'File too large (max 10MB)')
    .refine(
      (file) => SUPPORTED_MIME_TYPES.includes(file.type),
      'Unsupported file format (use JPEG, PNG, or WebP)'
    ),
  fileType: FileTypeSchema,
})

// Image validation
export const ImageValidationSchema = z.object({
  width: z.number().int().min(512, 'Image width must be at least 512px'),
  height: z.number().int().min(512, 'Image height must be at least 512px'),
  format: z.enum(['jpeg', 'png', 'webp']),
  hasAlpha: z.boolean().optional(),
})

// Processing options validation
export const VTONOptionsSchema = z.object({
  engineType: z.enum(['OutfitAnyone', 'TryOnDiffusion']).default('OutfitAnyone'),
  qualityMode: z.enum(['fast', 'balanced', 'high']).default('balanced'),
  preserveBackground: z.boolean().default(true),
})

export const NanoBananaOptionsSchema = z.object({
  faceConsistency: z.boolean().default(true),
  lightingAdjustment: z.boolean().default(true),
  backgroundPreservation: z.boolean().default(true),
  prompts: z.array(z.string()).min(1, 'At least one prompt required'),
})

// Quality validation
export const QualityThresholdsSchema = z.object({
  lpipsMax: z.number().min(0).max(1).default(0.30),
  ssimMin: z.number().min(0).max(1).default(0.70),
  arcfaceMin: z.number().min(0).max(1).default(0.45),
  seamQualityMin: z.number().min(0).max(1).optional(),
})

// Error validation
export const ProcessingErrorSchema = z.object({
  code: z.string().min(1, 'Error code is required'),
  message: z.string().min(1, 'Error message is required'),
  retryable: z.boolean(),
  suggestions: z.array(z.string()).optional(),
})

// Validation helper functions
export function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean
  data?: T
  errors?: string[]
} {
  try {
    const validData = schema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map(err => err.message),
      }
    }
    return {
      success: false,
      errors: ['Validation failed'],
    }
  }
}

export function validatePartialInput<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean
  data?: Partial<T>
  errors?: string[]
} {
  try {
    const partialSchema = schema.partial()
    const validData = partialSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map(err => err.message),
      }
    }
    return {
      success: false,
      errors: ['Validation failed'],
    }
  }
}