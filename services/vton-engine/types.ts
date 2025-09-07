// VTON Engine Service Types

export interface Point2D {
  x: number
  y: number
}

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

// VTON Processing Input
export interface VTONInput {
  personImage: {
    buffer: Buffer
    url?: string
    metadata: {
      width: number
      height: number
      format: string
      preprocessing?: {
        poseQuality: number
        suitableForVTON: boolean
        keypoints?: any[]
      }
    }
  }
  garmentImage: {
    buffer: Buffer
    url?: string
    metadata: {
      width: number
      height: number
      format: string
      segmentationMask?: Buffer
      productType: string
      preprocessing?: {
        segmentationQuality: number
        backgroundRemoved: boolean
      }
    }
  }
  options: VTONProcessingOptions
}

export interface VTONProcessingOptions {
  model: VTONModel
  outputResolution: {
    width: number
    height: number
  }
  quality: VTONQuality
  preserveFaceDetails: boolean
  blendingStrength: number // 0.0 - 1.0
  generateMultipleVariants: boolean
  variantCount: number
  seed?: number
  guidanceScale?: number
  inferenceSteps?: number
  enableSafetyFilter: boolean
  metadata?: Record<string, any>
}

export enum VTONModel {
  OUTFIT_ANYONE_V1 = 'outfit_anyone_v1',
  OUTFIT_ANYONE_V2 = 'outfit_anyone_v2',
  TRY_ON_DIFFUSION = 'try_on_diffusion',
  VITON_HD = 'viton_hd',
  CUSTOM = 'custom',
}

export enum VTONQuality {
  FAST = 'fast',        // Lower quality, faster processing
  BALANCED = 'balanced', // Default quality/speed balance
  HIGH = 'high',        // Higher quality, slower processing
  ULTRA = 'ultra',      // Maximum quality, slowest
}

// VTON Processing Result
export interface VTONResult {
  success: boolean
  results: VTONGenerationResult[]
  primaryResult?: VTONGenerationResult
  processingMetrics: VTONProcessingMetrics
  qualityAssessment: VTONQualityAssessment
  errors?: string[]
  warnings?: string[]
}

export interface VTONGenerationResult {
  id: string
  image: {
    buffer: Buffer
    url?: string
    metadata: {
      width: number
      height: number
      format: string
      fileSize: number
    }
  }
  confidence: number
  variant: number
  seed: number
  processingTimeMs: number
  qualityScore: number
  boundingBoxes?: {
    person: BoundingBox
    garment: BoundingBox
    blendingRegion: BoundingBox
  }
}

export interface VTONProcessingMetrics {
  totalProcessingTimeMs: number
  modelInferenceTimeMs: number
  preprocessingTimeMs: number
  postprocessingTimeMs: number
  gpuUtilization?: number
  memoryUsageMB?: number
  queueWaitTimeMs: number
  retryCount: number
  modelVersion: string
  processingStage: VTONProcessingStage
}

export enum VTONProcessingStage {
  QUEUED = 'queued',
  PREPROCESSING = 'preprocessing',
  MODEL_INFERENCE = 'model_inference',
  POSTPROCESSING = 'postprocessing',
  QUALITY_CHECK = 'quality_check',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface VTONQualityAssessment {
  overallScore: number // 0-100
  metrics: {
    realism: number // How realistic the result looks
    seamBlending: number // Quality of garment blending
    facePreservation: number // How well face details are preserved
    proportionAccuracy: number // Garment size/fit accuracy
    colorConsistency: number // Color matching and consistency
    artifactLevel: number // Presence of visual artifacts (lower is better)
  }
  issues: VTONQualityIssue[]
  recommendations: string[]
  passesQualityThreshold: boolean
  lpipsScore?: number // Learned Perceptual Image Patch Similarity
  ssimScore?: number // Structural Similarity Index
  arcfaceScore?: number // Face similarity score
}

export interface VTONQualityIssue {
  type: VTONQualityIssueType
  severity: 'low' | 'medium' | 'high'
  description: string
  affectedArea?: BoundingBox
  confidence: number
  suggestedFix?: string
}

export enum VTONQualityIssueType {
  POOR_BLENDING = 'poor_blending',
  FACE_DISTORTION = 'face_distortion',
  SIZE_MISMATCH = 'size_mismatch',
  COLOR_INCONSISTENCY = 'color_inconsistency',
  VISUAL_ARTIFACTS = 'visual_artifacts',
  GARMENT_DEFORMATION = 'garment_deformation',
  BACKGROUND_CORRUPTION = 'background_corruption',
  LIGHTING_MISMATCH = 'lighting_mismatch',
  POSE_INCOMPATIBILITY = 'pose_incompatibility',
}

// GPU Resource Management
export interface GPUResource {
  id: string
  name: string
  memoryTotal: number // MB
  memoryUsed: number // MB
  memoryFree: number // MB
  utilization: number // 0-100%
  temperature: number // Celsius
  powerUsage: number // Watts
  isAvailable: boolean
  currentTask?: string
  lastUsed: Date
}

export interface GPUAllocation {
  resourceId: string
  taskId: string
  allocatedAt: Date
  estimatedDurationMs: number
  priority: number
  modelLoaded?: string
}

// Service Configuration
export interface VTONEngineConfig {
  models: {
    [key in VTONModel]?: VTONModelConfig
  }
  gpu: GPUConfig
  processing: ProcessingConfig
  quality: QualityConfig
  fallback: FallbackConfig
}

export interface VTONModelConfig {
  enabled: boolean
  dockerImage: string
  dockerTag: string
  modelPath: string
  configPath?: string
  maxConcurrency: number
  warmupImages?: string[]
  resourceRequirements: {
    gpuMemoryMB: number
    cpuCores: number
    ramMB: number
  }
  defaultOptions: Partial<VTONProcessingOptions>
}

export interface GPUConfig {
  enabled: boolean
  autoDetect: boolean
  devices: string[] // GPU device IDs
  maxConcurrency: number
  memoryReservationMB: number
  enableMonitoring: boolean
  healthCheckInterval: number
}

export interface ProcessingConfig {
  maxRetries: number
  retryDelayMs: number
  timeoutMs: number
  batchSize: number
  enablePreprocessing: boolean
  enablePostprocessing: boolean
  cacheResults: boolean
  cacheTTL: number
}

export interface QualityConfig {
  enabled: boolean
  minScore: number
  enableLPIPS: boolean
  enableSSIM: boolean
  enableArcFace: boolean
  thresholds: {
    lpips: number
    ssim: number
    arcface: number
  }
  autoRejectBelowThreshold: boolean
}

export interface FallbackConfig {
  enabled: boolean
  fallbackModel: VTONModel
  fallbackQuality: VTONQuality
  maxFallbackAttempts: number
  fallbackTriggers: FallbackTrigger[]
}

export enum FallbackTrigger {
  GPU_OUT_OF_MEMORY = 'gpu_out_of_memory',
  MODEL_TIMEOUT = 'model_timeout',
  QUALITY_TOO_LOW = 'quality_too_low',
  MODEL_ERROR = 'model_error',
  RESOURCE_UNAVAILABLE = 'resource_unavailable',
}

// Service Interfaces
export interface IVTONEngine {
  processVTON(input: VTONInput): Promise<VTONResult>
  getAvailableModels(): VTONModel[]
  getModelStatus(model: VTONModel): Promise<VTONModelStatus>
  warmupModel(model: VTONModel): Promise<void>
  unloadModel(model: VTONModel): Promise<void>
}

export interface IGPUResourceManager {
  getAllocatedResources(): Promise<GPUResource[]>
  allocateResource(requirements: GPURequirements): Promise<GPUAllocation>
  releaseResource(allocationId: string): Promise<void>
  getResourceHealth(): Promise<GPUHealthStatus>
}

export interface IVTONQualityAssessor {
  assessQuality(
    originalPerson: Buffer,
    originalGarment: Buffer,
    result: Buffer
  ): Promise<VTONQualityAssessment>
}

export interface VTONModelStatus {
  model: VTONModel
  loaded: boolean
  ready: boolean
  memoryUsage: number
  lastUsed?: Date
  version: string
  performance: {
    averageProcessingTime: number
    successRate: number
    errorRate: number
  }
}

export interface GPURequirements {
  memoryMB: number
  priority: number
  estimatedDurationMs: number
  taskId: string
}

export interface GPUHealthStatus {
  overallHealth: 'healthy' | 'warning' | 'critical'
  resources: GPUResource[]
  issues: string[]
  recommendations: string[]
}

// Docker Integration
export interface DockerContainerConfig {
  image: string
  tag: string
  name: string
  ports: { [containerPort: string]: number }
  volumes: { [hostPath: string]: string }
  environment: { [key: string]: string }
  gpuAccess: boolean
  memoryLimit?: string
  cpuLimit?: number
  healthcheck?: {
    test: string
    interval: string
    timeout: string
    retries: number
  }
}

export interface DockerContainerStatus {
  id: string
  name: string
  status: 'running' | 'stopped' | 'error' | 'starting' | 'stopping'
  created: Date
  started?: Date
  ports: { [port: string]: number }
  health: 'healthy' | 'unhealthy' | 'starting' | 'none'
  logs?: string[]
}

// Task Queue Integration
export interface VTONTaskData {
  userId: string
  sessionId: string
  requestId: string
  personImageId: string
  garmentImageId: string
  preprocessingResultId: string
  options: VTONProcessingOptions
  priority: number
  maxRetries: number
  timeout: number
  metadata?: Record<string, any>
}

export interface VTONTaskProgress {
  stage: VTONProcessingStage
  progress: number // 0-100
  message: string
  metrics?: Partial<VTONProcessingMetrics>
  estimatedRemainingMs?: number
}

// Performance Monitoring
export interface VTONPerformanceMetrics {
  timestamp: Date
  modelMetrics: {
    [model in VTONModel]?: ModelPerformanceMetrics
  }
  systemMetrics: SystemPerformanceMetrics
  queueMetrics: QueuePerformanceMetrics
}

export interface ModelPerformanceMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageProcessingTime: number
  medianProcessingTime: number
  p95ProcessingTime: number
  averageQualityScore: number
  gpuUtilization: number
  memoryUtilization: number
  errorRates: { [error: string]: number }
}

export interface SystemPerformanceMetrics {
  gpuMetrics: GPUResource[]
  memoryUsage: {
    total: number
    used: number
    free: number
  }
  diskUsage: {
    total: number
    used: number
    free: number
  }
  networkIO: {
    bytesIn: number
    bytesOut: number
  }
}

export interface QueuePerformanceMetrics {
  queueLength: number
  averageWaitTime: number
  throughputPerMinute: number
  activeWorkers: number
  pendingTasks: number
}