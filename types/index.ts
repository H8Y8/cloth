// Core type definitions for Virtual Try-On MVP

export interface User {
  id: string
  deviceId: string
  ipAddress: string
  dailyUsageCount: number
  lastUsedAt: Date
  isBlocked: boolean
  createdAt: Date
  updatedAt: Date
}

export interface TryOnJob {
  id: string
  userId: string
  status: JobStatus
  personPhotoId: string
  productImageId: string
  intermediateResultUrl?: string
  finalResultUrls: string[]
  processingStartedAt: Date
  processingCompletedAt?: Date
  errorMessage?: string
  errorCode?: string
  qualityMetrics?: QualityMetrics
  costUsd: number
  createdAt: Date
  updatedAt: Date
}

export interface QualityMetrics {
  lpipsScore: number
  ssimScore: number
  arcfaceSimilarity: number
  processingTimeMs: number
  seamQualityScore?: number
}

export interface UploadedFile {
  id: string
  userId: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  url: string
  fileType: FileType
  processingStatus: ProcessingStatus
  metadata?: FileMetadata
  expiresAt: Date
  createdAt: Date
}

export interface FileMetadata {
  width?: number
  height?: number
  format?: string
  hasAlpha?: boolean
  colorProfile?: string
  exifData?: Record<string, unknown>
}

export interface ContentModerationResult {
  id: string
  fileId: string
  isApproved: boolean
  flags: string[]
  confidence: number
  reviewedAt: Date
  moderatorId?: string
}

// Enums
export enum JobStatus {
  QUEUED = 'queued',
  PREPROCESSING = 'preprocessing',
  VTON_PROCESSING = 'vton_processing',
  POSTPROCESSING = 'postprocessing',
  BEAUTIFYING = 'beautifying',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

export enum FileType {
  PERSON_PHOTO = 'person_photo',
  PRODUCT_IMAGE = 'product_image'
}

export enum ProcessingStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

// API Types
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  code?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

// Processing Pipeline Types
export interface PreprocessingResult {
  personMask: string
  productMask: string
  keypoints: Keypoint[]
  qualityScore: number
  suggestions: string[]
}

export interface Keypoint {
  x: number
  y: number
  confidence: number
  label: string
}

export interface VTONProcessingOptions {
  engineType: 'OutfitAnyone' | 'TryOnDiffusion'
  qualityMode: 'fast' | 'balanced' | 'high'
  preserveBackground: boolean
}

export interface NanoBananaOptions {
  faceConsistency: boolean
  lightingAdjustment: boolean
  backgroundPreservation: boolean
  prompts: string[]
}

// Error Types
export interface ProcessingError {
  code: string
  message: string
  retryable: boolean
  suggestions?: string[]
}

// Configuration Types
export interface AppConfig {
  maxFileSize: number
  supportedFormats: string[]
  maxImageDimension: number
  maxCostPerSession: number
  rateLimits: RateLimitConfig
}

export interface RateLimitConfig {
  maxRequests: number
  windowMs: number
  skipSuccessfulRequests: boolean
}

// Frontend Component Props
export interface PhotoUploadProps {
  onUpload: (file: File) => void
  onError: (error: string) => void
  accept: string
  maxSize: number
  disabled?: boolean
}

export interface ProcessingStatusProps {
  jobId: string
  status: JobStatus
  progress: number
  currentStep: string
  estimatedTimeRemaining?: number
  error?: ProcessingError
}

export interface ResultViewerProps {
  results: string[]
  originalPhoto: string
  productImage: string
  onDownload: (url: string) => void
  onEdit: () => void
}

// Memory Monitoring Types
export interface MemoryInfo {
  usedJSHeapSize: number
  totalJSHeapSize: number
  jsHeapSizeLimit: number
  usedPercent: number
  availableMemory: number
}

export interface MemoryThresholds {
  warning: number // percentage
  critical: number // percentage
  emergency: number // percentage
}

export interface MemoryAlert {
  level: 'info' | 'warning' | 'critical' | 'emergency'
  message: string
  usedMemory: number
  totalMemory: number
  usedPercent: number
  timestamp: Date
  suggestions: string[]
}

export interface MemoryPattern {
  timestamp: Date
  usedMemory: number
  totalMemory: number
  usedPercent: number
  trend: 'increasing' | 'stable' | 'decreasing'
  leakDetected: boolean
}

export interface MemoryCleanupOptions {
  clearImageCache: boolean
  clearResultsCache: boolean
  clearTempData: boolean
  clearEventListeners: boolean
  forceGarbageCollection: boolean
}

export interface MemoryMonitoringConfig {
  thresholds: MemoryThresholds
  monitoringInterval: number // milliseconds
  patternDetectionWindow: number // number of samples
  autoCleanup: boolean
  enableAlerts: boolean
  enableLogging: boolean
}