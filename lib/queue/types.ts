// Task queue type definitions

export enum TaskType {
  UPLOAD_PROCESSING = 'upload_processing',
  CONTENT_MODERATION = 'content_moderation',
  IMAGE_PREPROCESSING = 'image_preprocessing',
  VTON_PROCESSING = 'vton_processing',
  NANO_BANANA_PROCESSING = 'nano_banana_processing',
  WATERMARK_PROCESSING = 'watermark_processing',
  CLEANUP = 'cleanup',
}

export enum TaskStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  RETRY = 'retry',
}

export enum TaskPriority {
  LOW = 1,
  NORMAL = 5,
  HIGH = 10,
  CRITICAL = 20,
}

export interface BaseTaskData {
  userId: string
  sessionId: string
  requestId: string
  priority: TaskPriority
  maxRetries: number
  timeout: number // milliseconds
  metadata?: Record<string, any>
}

export interface UploadProcessingTaskData extends BaseTaskData {
  fileId: string
  fileUrl: string
  fileType: 'person_photo' | 'product_image'
  originalMetadata: {
    filename: string
    contentType: string
    size: number
    width?: number
    height?: number
  }
}

export interface ContentModerationTaskData extends BaseTaskData {
  fileId: string
  fileType: 'person_photo' | 'product_image'
  skipCache: boolean
}

export interface ImagePreprocessingTaskData extends BaseTaskData {
  personPhotoId: string
  productImageId: string
}

export interface VTONProcessingTaskData extends BaseTaskData {
  personPhotoId: string
  productImageId: string
  preprocessedDataId: string
  model: string
  parameters: Record<string, any>
}

export interface NanoBananaProcessingTaskData extends BaseTaskData {
  vtonResultId: string
  editingPrompt: string
  parameters: Record<string, any>
}

export interface WatermarkProcessingTaskData extends BaseTaskData {
  imageId: string
  watermarkType: 'visible' | 'invisible' | 'both'
  parameters: Record<string, any>
}

export interface CleanupTaskData extends BaseTaskData {
  targetType: 'file' | 'task' | 'session'
  targetIds: string[]
  cleanupType: 'soft' | 'hard'
}

export type TaskData = 
  | UploadProcessingTaskData
  | ContentModerationTaskData
  | ImagePreprocessingTaskData
  | VTONProcessingTaskData
  | NanoBananaProcessingTaskData
  | WatermarkProcessingTaskData
  | CleanupTaskData

export interface Task {
  id: string
  type: TaskType
  status: TaskStatus
  priority: TaskPriority
  data: TaskData
  progress: number
  maxRetries: number
  currentRetry: number
  error?: string
  result?: any
  createdAt: Date
  updatedAt: Date
  startedAt?: Date
  completedAt?: Date
  timeout: number
}

export interface TaskProgress {
  taskId: string
  progress: number
  stage: string
  message: string
  timestamp: Date
}

export interface TaskResult {
  taskId: string
  status: TaskStatus
  result?: any
  error?: string
  metrics?: {
    processingTimeMs: number
    retryCount: number
    queueWaitTimeMs: number
  }
}

export interface QueueStats {
  pending: number
  processing: number
  completed: number
  failed: number
  totalProcessingTime: number
  averageProcessingTime: number
  throughput: number
}

export interface TaskFilter {
  type?: TaskType
  status?: TaskStatus
  userId?: string
  sessionId?: string
  priority?: TaskPriority
  createdAfter?: Date
  createdBefore?: Date
}