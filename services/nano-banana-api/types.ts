/**
 * Types and interfaces for Google Nano Banana API integration
 * 
 * Handles semantic editing and enhancement of VTON results using
 * Google's Gemini 2.5 Flash model through the Nano Banana API.
 */

// Core API types
export interface NanoBananaConfig {
  apiKey: string
  baseUrl: string
  model: string
  maxRetries: number
  timeout: number
  rateLimitPerMinute: number
  costTrackingEnabled: boolean
}

export interface NanoBananaCredentials {
  apiKey: string
  projectId?: string
  region?: string
}

// Request and response types
export interface NanoBananaRequest {
  requestId: string
  userId: string
  sessionId: string
  input: NanoBananaInput
  options: NanoBananaOptions
  metadata?: Record<string, any>
}

export interface NanoBananaInput {
  originalImage: ImageData
  vtonResult: ImageData
  personImage: ImageData
  garmentImage: ImageData
  editingPrompt: string
  context: EditingContext
}

export interface ImageData {
  imageId: string
  url: string
  buffer?: Buffer
  metadata: ImageMetadata
}

export interface ImageMetadata {
  width: number
  height: number
  format: string
  size: number
  checksum: string
}

export interface EditingContext {
  originalVTONMetrics?: {
    lpips: number
    ssim: number
    arcface: number
  }
  preservationAreas: PreservationArea[]
  enhancementTargets: EnhancementTarget[]
  stylePreferences: StylePreferences
}

export interface PreservationArea {
  type: 'face' | 'hands' | 'skin_tone' | 'background' | 'accessories'
  region?: BoundingBox
  importance: number // 0-1
  description?: string
}

export interface EnhancementTarget {
  type: 'lighting' | 'shadows' | 'fabric_texture' | 'wrinkles' | 'color_match' | 'blend_edges'
  region?: BoundingBox
  strength: number // 0-1
  description?: string
}

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface StylePreferences {
  lightingStyle: 'natural' | 'studio' | 'outdoor' | 'dramatic' | 'soft'
  colorTone: 'warm' | 'cool' | 'neutral' | 'vibrant' | 'muted'
  contrastLevel: 'low' | 'medium' | 'high'
  saturationLevel: 'low' | 'medium' | 'high'
}

export interface NanoBananaOptions {
  enhancementLevel: 'subtle' | 'moderate' | 'aggressive'
  preserveFaceConsistency: boolean
  optimizeLighting: boolean
  enhanceFabricTexture: boolean
  colorCorrection: boolean
  seedValue?: number
  temperature: number
  topP: number
  maxTokens: number
  customInstructions?: string[]
}

// Response types
export interface NanoBananaResponse {
  success: boolean
  requestId: string
  result?: NanoBananaResult
  error?: NanoBananaError
  metadata: NanoBananaResponseMetadata
}

export interface NanoBananaResult {
  enhancedImage: ImageData
  qualityMetrics: EnhancedQualityMetrics
  editingApplied: EditingApplied[]
  processingMetrics: NanoBananaProcessingMetrics
  alternatives?: AlternativeResult[]
}

export interface EnhancedQualityMetrics {
  lpips: number
  ssim: number
  arcface: number
  lightingScore: number
  fabricRealismScore: number
  blendingScore: number
  overallScore: number
  improvementRatio: number
}

export interface EditingApplied {
  type: string
  region?: BoundingBox
  strength: number
  description: string
  confidence: number
}

export interface NanoBananaProcessingMetrics {
  processingTimeMs: number
  tokensUsed: number
  costEstimate: number
  modelVersion: string
  retryCount: number
  cacheHit: boolean
}

export interface AlternativeResult {
  imageData: ImageData
  qualityMetrics: EnhancedQualityMetrics
  variantDescription: string
}

export interface NanoBananaError {
  code: string
  message: string
  details?: Record<string, any>
  retryable: boolean
  suggestedAction?: string
}

export interface NanoBananaResponseMetadata {
  timestamp: Date
  processingTimeMs: number
  tokensUsed: number
  costIncurred: number
  modelVersion: string
  requestFingerprint: string
}

// Template and prompt types
export interface EditingPromptTemplate {
  id: string
  name: string
  category: EditingCategory
  description: string
  template: string
  parameters: TemplateParameter[]
  previewImage?: string
  usageCount: number
  averageScore: number
}

export enum EditingCategory {
  LIGHTING = 'lighting',
  COLOR_CORRECTION = 'color_correction',
  FABRIC_ENHANCEMENT = 'fabric_enhancement',
  FACE_PRESERVATION = 'face_preservation',
  BACKGROUND_ADJUSTMENT = 'background_adjustment',
  OVERALL_ENHANCEMENT = 'overall_enhancement',
  CUSTOM = 'custom'
}

export interface TemplateParameter {
  name: string
  type: 'string' | 'number' | 'boolean' | 'select'
  required: boolean
  defaultValue?: any
  options?: string[]
  description: string
}

export interface CompiledPrompt {
  prompt: string
  metadata: {
    templateId: string
    parameters: Record<string, any>
    compiledAt: Date
    fingerprint: string
  }
}

// Batch processing types
export interface BatchNanoBananaRequest {
  batchId: string
  userId: string
  requests: NanoBananaRequest[]
  options: BatchProcessingOptions
  callback?: BatchCallback
}

export interface BatchProcessingOptions {
  maxConcurrent: number
  failFast: boolean
  retryFailedItems: boolean
  costLimit?: number
  timeoutMs?: number
}

export interface BatchCallback {
  onProgress?: (completed: number, total: number, results: BatchResult[]) => void
  onComplete?: (results: BatchResult[]) => void
  onError?: (error: Error, context: any) => void
}

export interface BatchResult {
  requestId: string
  success: boolean
  result?: NanoBananaResult
  error?: NanoBananaError
  processingOrder: number
  completedAt: Date
}

export interface BatchNanoBananaResponse {
  batchId: string
  success: boolean
  results: BatchResult[]
  summary: BatchSummary
  metadata: BatchResponseMetadata
}

export interface BatchSummary {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  totalCost: number
  totalProcessingTime: number
  averageQualityScore: number
}

export interface BatchResponseMetadata {
  batchStartedAt: Date
  batchCompletedAt: Date
  processingTimeMs: number
  peakConcurrency: number
  totalTokensUsed: number
  errorSummary: Record<string, number>
}

// Service interface types
export interface INanoBananaAPIService {
  processImage(request: NanoBananaRequest): Promise<NanoBananaResponse>
  processBatch(request: BatchNanoBananaRequest): Promise<BatchNanoBananaResponse>
  getPromptTemplates(category?: EditingCategory): Promise<EditingPromptTemplate[]>
  compilePrompt(templateId: string, parameters: Record<string, any>): Promise<CompiledPrompt>
  validateRequest(request: NanoBananaRequest): Promise<ValidationResult>
  estimateCost(request: NanoBananaRequest | BatchNanoBananaRequest): Promise<CostEstimate>
  getUsageStats(timeframe: 'hour' | 'day' | 'week' | 'month'): Promise<UsageStats>
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
  warnings: ValidationWarning[]
  estimatedCost: number
  estimatedProcessingTime: number
}

export interface ValidationError {
  field: string
  code: string
  message: string
  suggestion?: string
}

export interface ValidationWarning {
  field: string
  code: string
  message: string
  impact: 'low' | 'medium' | 'high'
}

export interface CostEstimate {
  tokensEstimate: number
  costEstimate: number
  processingTimeEstimate: number
  factorsConsidered: string[]
  costBreakdown: CostBreakdown
}

export interface CostBreakdown {
  inputTokens: number
  outputTokens: number
  imageProcessing: number
  modelUsage: number
  total: number
}

export interface UsageStats {
  period: string
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  totalCost: number
  totalTokens: number
  averageProcessingTime: number
  topTemplates: Array<{
    templateId: string
    usageCount: number
    averageScore: number
  }>
  errorDistribution: Record<string, number>
  costTrend: Array<{
    timestamp: Date
    cost: number
    requests: number
  }>
}

// Performance monitoring types
export interface NanoBananaPerformanceMetrics {
  timestamp: Date
  requestMetrics: RequestMetrics
  costMetrics: CostMetrics
  qualityMetrics: AggregatedQualityMetrics
  errorMetrics: ErrorMetrics
  systemMetrics: SystemMetrics
}

export interface RequestMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  medianResponseTime: number
  p95ResponseTime: number
  p99ResponseTime: number
  throughputPerMinute: number
}

export interface CostMetrics {
  totalCost: number
  costPerRequest: number
  tokenUsage: number
  costPerToken: number
  budgetUtilization: number
  projectedMonthlyCost: number
}

export interface AggregatedQualityMetrics {
  averageLpips: number
  averageSsim: number
  averageArcface: number
  averageOverallScore: number
  qualityDistribution: Record<string, number>
  improvementRate: number
}

export interface ErrorMetrics {
  errorRate: number
  errorTypes: Record<string, number>
  retryRate: number
  averageRetryCount: number
  criticalErrors: number
  recoverableErrors: number
}

export interface SystemMetrics {
  apiHealth: 'healthy' | 'degraded' | 'down'
  responseLatency: number
  availability: number
  rateLimitUtilization: number
  queueLength: number
  activeConnections: number
}

// Cache and optimization types
export interface NananaBananaCacheConfig {
  enabled: boolean
  ttl: number
  maxSize: number
  compressionEnabled: boolean
  encryptionEnabled: boolean
}

export interface CachedResult {
  key: string
  result: NanoBananaResult
  metadata: CacheMetadata
  hits: number
  lastAccessed: Date
}

export interface CacheMetadata {
  createdAt: Date
  expiresAt: Date
  size: number
  version: string
  tags: string[]
}

// Event types for monitoring and analytics
export type NanoBananaEvent = 
  | NanoBananaRequestEvent
  | NanoBananaResponseEvent
  | NanoBananaErrorEvent
  | NanoBananaPerformanceEvent

export interface NanoBananaRequestEvent {
  type: 'request_started'
  requestId: string
  userId: string
  timestamp: Date
  metadata: {
    templateUsed?: string
    batchSize?: number
    estimatedCost: number
  }
}

export interface NanoBananaResponseEvent {
  type: 'request_completed'
  requestId: string
  userId: string
  timestamp: Date
  success: boolean
  processingTimeMs: number
  qualityScore?: number
  cost: number
}

export interface NanoBananaErrorEvent {
  type: 'request_failed'
  requestId: string
  userId: string
  timestamp: Date
  error: NanoBananaError
  retryCount: number
  willRetry: boolean
}

export interface NanoBananaPerformanceEvent {
  type: 'performance_alert'
  metric: string
  threshold: number
  actualValue: number
  severity: 'warning' | 'critical'
  timestamp: Date
  affectedRequests?: string[]
}

// Integration types with existing services
export interface VTONToNanoBananaTask {
  vtonTaskId: string
  vtonResult: any // From VTON service
  editingInstructions: EditingInstructions
  priority: 'low' | 'normal' | 'high'
  deadline?: Date
}

export interface EditingInstructions {
  primaryGoals: string[]
  preservationRequirements: string[]
  enhancementTargets: string[]
  customPrompt?: string
  referenceImages?: string[]
}