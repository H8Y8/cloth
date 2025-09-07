/**
 * Types and interfaces for watermarking and post-processing services
 * 
 * Handles both visible and invisible watermarking, quality optimization,
 * and result image management for VTON outputs.
 */

// Core watermarking types
export interface WatermarkConfig {
  enabled: boolean
  visibleWatermark: VisibleWatermarkConfig
  invisibleWatermark: InvisibleWatermarkConfig
  outputSettings: OutputSettings
}

export interface VisibleWatermarkConfig {
  enabled: boolean
  text: string
  position: WatermarkPosition
  style: WatermarkStyle
  opacity: number // 0-1
  scale: number // 0.1-2.0
  rotation: number // degrees
  padding: WatermarkPadding
  blendMode: WatermarkBlendMode
}

export interface InvisibleWatermarkConfig {
  enabled: boolean
  type: 'synthid' | 'dct' | 'lsb' | 'frequency'
  payload: string
  strength: number // 0-1
  redundancy: number // 1-10
  keyDerivation?: string
  metadata: WatermarkMetadata
}

export interface WatermarkPosition {
  horizontal: 'left' | 'center' | 'right' | 'custom'
  vertical: 'top' | 'center' | 'bottom' | 'custom'
  customX?: number // 0-1 (percentage)
  customY?: number // 0-1 (percentage)
}

export interface WatermarkStyle {
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold' | 'light'
  color: string // hex color
  strokeColor?: string
  strokeWidth?: number
  shadow: WatermarkShadow
  background?: WatermarkBackground
}

export interface WatermarkShadow {
  enabled: boolean
  offsetX: number
  offsetY: number
  blur: number
  color: string
  opacity: number
}

export interface WatermarkBackground {
  enabled: boolean
  color: string
  opacity: number
  borderRadius: number
  padding: WatermarkPadding
}

export interface WatermarkPadding {
  top: number
  right: number
  bottom: number
  left: number
}

export enum WatermarkBlendMode {
  NORMAL = 'normal',
  MULTIPLY = 'multiply',
  SCREEN = 'screen',
  OVERLAY = 'overlay',
  SOFT_LIGHT = 'soft-light',
  HARD_LIGHT = 'hard-light'
}

export interface WatermarkMetadata {
  creator: string
  timestamp: string
  source: string
  version: string
  processingId: string
  customFields?: Record<string, string>
}

export interface OutputSettings {
  format: 'jpeg' | 'png' | 'webp'
  quality: number // 1-100 for JPEG/WebP, 0-9 for PNG
  compression: 'lossless' | 'lossy'
  progressive: boolean
  metadata: ImageMetadata
  optimization: OptimizationSettings
}

export interface ImageMetadata {
  preserveExif: boolean
  customMetadata: Record<string, string>
  copyright?: string
  artist?: string
  description?: string
}

export interface OptimizationSettings {
  enabled: boolean
  targetSizeKB?: number
  maxDimensions?: { width: number; height: number }
  sharpening: SharpeningSettings
  colorProfile: ColorProfileSettings
  noiseReduction: NoiseReductionSettings
}

export interface SharpeningSettings {
  enabled: boolean
  amount: number // 0-2
  radius: number // 0.1-3
  threshold: number // 0-100
}

export interface ColorProfileSettings {
  profile: 'srgb' | 'adobe-rgb' | 'display-p3' | 'rec2020'
  intent: 'perceptual' | 'relative' | 'saturation' | 'absolute'
  blackPointCompensation: boolean
}

export interface NoiseReductionSettings {
  enabled: boolean
  strength: number // 0-1
  preserveDetails: boolean
}

// Processing request types
export interface WatermarkProcessingRequest {
  requestId: string
  userId: string
  sessionId: string
  inputImage: ImageData
  watermarkConfig: WatermarkConfig
  postProcessingOptions: PostProcessingOptions
  outputVariants: OutputVariant[]
  metadata: ProcessingMetadata
}

export interface ImageData {
  imageId: string
  url: string
  buffer?: Buffer
  format: string
  width: number
  height: number
  size: number
  checksum: string
  metadata?: Record<string, any>
}

export interface PostProcessingOptions {
  qualityEnhancement: QualityEnhancementOptions
  colorCorrection: ColorCorrectionOptions
  resizing: ResizingOptions
  filtering: FilteringOptions
}

export interface QualityEnhancementOptions {
  enabled: boolean
  upscaling: UpscalingOptions
  denoising: DenoisingOptions
  sharpening: SharpeningSettings
  contrast: ContrastSettings
}

export interface UpscalingOptions {
  enabled: boolean
  method: 'bicubic' | 'lanczos' | 'ai-enhanced'
  scaleFactor: number // 1.0-4.0
  preserveAspectRatio: boolean
}

export interface DenoisingOptions {
  enabled: boolean
  strength: number // 0-1
  method: 'gaussian' | 'bilateral' | 'non-local-means'
  preserveEdges: boolean
}

export interface ContrastSettings {
  enabled: boolean
  brightness: number // -100 to 100
  contrast: number // -100 to 100
  gamma: number // 0.1 to 3.0
  highlights: number // -100 to 100
  shadows: number // -100 to 100
}

export interface ColorCorrectionOptions {
  enabled: boolean
  whiteBalance: WhiteBalanceSettings
  saturation: number // -100 to 100
  vibrance: number // -100 to 100
  hue: number // -180 to 180
  temperature: number // -100 to 100
  tint: number // -100 to 100
}

export interface WhiteBalanceSettings {
  enabled: boolean
  method: 'auto' | 'manual' | 'preset'
  preset?: 'daylight' | 'cloudy' | 'shade' | 'tungsten' | 'fluorescent'
  temperature?: number // 2000-10000K
  tint?: number // -100 to 100
}

export interface ResizingOptions {
  enabled: boolean
  targetWidth?: number
  targetHeight?: number
  method: 'fit' | 'fill' | 'crop' | 'pad'
  position: 'center' | 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  backgroundColor?: string
}

export interface FilteringOptions {
  enabled: boolean
  blur: BlurSettings
  effects: EffectSettings[]
}

export interface BlurSettings {
  enabled: boolean
  radius: number // 0-10
  type: 'gaussian' | 'motion' | 'radial'
  mask?: BlurMask
}

export interface BlurMask {
  type: 'circular' | 'linear' | 'custom'
  centerX?: number // 0-1
  centerY?: number // 0-1
  radius?: number // 0-1
  feather?: number // 0-1
}

export interface EffectSettings {
  type: 'sepia' | 'grayscale' | 'vintage' | 'vignette' | 'glow'
  strength: number // 0-1
  parameters?: Record<string, number>
}

export interface OutputVariant {
  id: string
  name: string
  description: string
  settings: OutputSettings
  watermarkOverrides?: Partial<WatermarkConfig>
  postProcessingOverrides?: Partial<PostProcessingOptions>
  enabled: boolean
}

export interface ProcessingMetadata {
  priority: 'low' | 'normal' | 'high'
  timeout: number
  retryCount: number
  tags: string[]
  customData: Record<string, any>
}

// Processing response types
export interface WatermarkProcessingResponse {
  success: boolean
  requestId: string
  result?: WatermarkProcessingResult
  error?: WatermarkProcessingError
  metadata: ProcessingResponseMetadata
}

export interface WatermarkProcessingResult {
  processedImages: ProcessedImage[]
  primaryImage: ProcessedImage
  watermarkInfo: AppliedWatermarkInfo
  qualityMetrics: QualityMetrics
  processingMetrics: ProcessingMetrics
  outputSummary: OutputSummary
}

export interface ProcessedImage {
  imageId: string
  variantId: string
  variantName: string
  url: string
  format: string
  width: number
  height: number
  size: number
  checksum: string
  watermarked: boolean
  optimized: boolean
  metadata: Record<string, any>
}

export interface AppliedWatermarkInfo {
  visibleWatermark: AppliedVisibleWatermark
  invisibleWatermark: AppliedInvisibleWatermark
  verificationData: WatermarkVerificationData
}

export interface AppliedVisibleWatermark {
  applied: boolean
  text: string
  position: { x: number; y: number }
  dimensions: { width: number; height: number }
  opacity: number
  detectionConfidence?: number
}

export interface AppliedInvisibleWatermark {
  applied: boolean
  type: string
  payload: string
  strength: number
  verificationKey: string
  embeddingLocations?: EmbeddingLocation[]
}

export interface EmbeddingLocation {
  region: { x: number; y: number; width: number; height: number }
  strength: number
  redundancy: number
}

export interface WatermarkVerificationData {
  verificationKey: string
  checksum: string
  timestamp: string
  metadata: Record<string, any>
}

export interface QualityMetrics {
  originalMetrics: ImageQualityMetrics
  processedMetrics: ImageQualityMetrics
  improvementScore: number
  degradationScore: number
  perceptualScore: number
}

export interface ImageQualityMetrics {
  psnr: number // Peak Signal-to-Noise Ratio
  ssim: number // Structural Similarity Index
  msssim: number // Multi-Scale SSIM
  lpips: number // Learned Perceptual Image Patch Similarity
  brisque: number // Blind/Referenceless Image Spatial Quality Evaluator
  niqe: number // Natural Image Quality Evaluator
  sharpness: number
  contrast: number
  brightness: number
  colorfulness: number
}

export interface ProcessingMetrics {
  processingTimeMs: number
  watermarkingTimeMs: number
  optimizationTimeMs: number
  totalSizeReduction: number
  compressionRatio: number
  cpuUsage: number
  memoryUsage: number
  gpuUsage?: number
}

export interface OutputSummary {
  totalVariants: number
  totalSizeBytes: number
  averageCompressionRatio: number
  recommendedVariant: string
  warnings: string[]
  optimizationApplied: string[]
}

export interface WatermarkProcessingError {
  code: string
  message: string
  details: any
  retryable: boolean
  suggestions: string[]
}

export interface ProcessingResponseMetadata {
  processingId: string
  timestamp: string
  processingTimeMs: number
  version: string
  configuration: WatermarkConfig
}

// Service interfaces
export interface IWatermarkingService {
  processImage(request: WatermarkProcessingRequest): Promise<WatermarkProcessingResponse>
  processImageBatch(requests: WatermarkProcessingRequest[]): Promise<WatermarkProcessingResponse[]>
  verifyWatermark(imageData: ImageData, verificationKey: string): Promise<WatermarkVerificationResult>
  removeWatermark(imageData: ImageData, removalOptions: WatermarkRemovalOptions): Promise<WatermarkRemovalResult>
  getWatermarkInfo(imageData: ImageData): Promise<WatermarkDetectionResult>
  optimizeImage(imageData: ImageData, options: OptimizationSettings): Promise<ImageOptimizationResult>
}

export interface IVisibleWatermarkService {
  addWatermark(imageData: ImageData, config: VisibleWatermarkConfig): Promise<ImageData>
  removeWatermark(imageData: ImageData): Promise<ImageData>
  detectWatermark(imageData: ImageData): Promise<VisibleWatermarkDetection>
}

export interface IInvisibleWatermarkService {
  embedWatermark(imageData: ImageData, config: InvisibleWatermarkConfig): Promise<ImageData>
  extractWatermark(imageData: ImageData, key?: string): Promise<InvisibleWatermarkExtraction>
  verifyWatermark(imageData: ImageData, expectedPayload: string, key?: string): Promise<WatermarkVerificationResult>
}

export interface IImageOptimizationService {
  optimizeImage(imageData: ImageData, options: OptimizationSettings): Promise<ImageOptimizationResult>
  analyzeQuality(imageData: ImageData): Promise<ImageQualityMetrics>
  suggestOptimizations(imageData: ImageData): Promise<OptimizationSuggestion[]>
}

// Detection and verification types
export interface VisibleWatermarkDetection {
  detected: boolean
  confidence: number
  boundingBoxes: BoundingBox[]
  text?: string
  position?: WatermarkPosition
  style?: Partial<WatermarkStyle>
}

export interface InvisibleWatermarkExtraction {
  detected: boolean
  payload?: string
  confidence: number
  type?: string
  strength?: number
  locations: EmbeddingLocation[]
}

export interface WatermarkVerificationResult {
  verified: boolean
  confidence: number
  payload?: string
  metadata?: WatermarkMetadata
  integrityScore: number
  tampering: TamperingDetection
}

export interface TamperingDetection {
  detected: boolean
  confidence: number
  regions: TamperedRegion[]
  methods: string[]
}

export interface TamperedRegion {
  boundingBox: BoundingBox
  severity: number
  method: string
  confidence: number
}

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface WatermarkRemovalOptions {
  method: 'inpainting' | 'segmentation' | 'ai-removal'
  strength: number // 0-1
  preserveQuality: boolean
  iterations?: number
}

export interface WatermarkRemovalResult {
  success: boolean
  processedImage: ImageData
  qualityLoss: number
  confidence: number
  artifacts: ArtifactDetection[]
}

export interface ArtifactDetection {
  type: string
  severity: number
  locations: BoundingBox[]
  description: string
}

export interface ImageOptimizationResult {
  optimizedImage: ImageData
  originalSize: number
  optimizedSize: number
  compressionRatio: number
  qualityLoss: number
  optimizationsApplied: string[]
  recommendations: string[]
}

export interface OptimizationSuggestion {
  type: 'compression' | 'resizing' | 'format-change' | 'quality-reduction'
  description: string
  expectedSizeReduction: number
  expectedQualityLoss: number
  priority: 'low' | 'medium' | 'high'
  parameters: Record<string, any>
}

// Task integration types
export interface WatermarkProcessingTaskData {
  userId: string
  sessionId: string
  requestId: string
  priority: 'low' | 'normal' | 'high'
  maxRetries: number
  timeout: number
  
  // Source data
  sourceImageId: string
  sourceType: 'vton_result' | 'nano_banana_result' | 'upload'
  sourceTaskId?: string
  
  // Processing configuration
  watermarkConfig: WatermarkConfig
  postProcessingOptions: PostProcessingOptions
  outputVariants: OutputVariant[]
  
  // Quality and cost constraints
  maxProcessingTime: number
  maxOutputSize: number
  targetQuality: number
  
  metadata: {
    originalImageMetadata?: Record<string, any>
    processingChain: string[]
    customData: Record<string, any>
  }
}

// Performance monitoring types
export interface WatermarkPerformanceMetrics {
  timestamp: Date
  processingMetrics: ProcessingPerformanceMetrics
  qualityMetrics: QualityPerformanceMetrics
  systemMetrics: SystemPerformanceMetrics
  errorMetrics: ErrorPerformanceMetrics
}

export interface ProcessingPerformanceMetrics {
  averageProcessingTime: number
  medianProcessingTime: number
  p95ProcessingTime: number
  throughputPerMinute: number
  totalProcessed: number
  successRate: number
}

export interface QualityPerformanceMetrics {
  averageQualityScore: number
  qualityDistribution: Record<string, number>
  degradationRate: number
  optimizationEffectiveness: number
}

export interface SystemPerformanceMetrics {
  cpuUsage: number
  memoryUsage: number
  diskUsage: number
  networkIO: { bytesIn: number; bytesOut: number }
  queueLength: number
  activeWorkers: number
}

export interface ErrorPerformanceMetrics {
  errorRate: number
  errorTypes: Record<string, number>
  retryRate: number
  criticalErrors: number
}

// Configuration and presets
export interface WatermarkPreset {
  id: string
  name: string
  description: string
  category: 'photography' | 'artwork' | 'document' | 'social-media' | 'commercial'
  config: WatermarkConfig
  preview?: string
  usageCount: number
  rating: number
}

export interface PostProcessingPreset {
  id: string
  name: string
  description: string
  category: 'enhancement' | 'artistic' | 'correction' | 'optimization'
  options: PostProcessingOptions
  preview?: string
  usageCount: number
  rating: number
}