// Image preprocessing service types

export interface ImageDimensions {
  width: number
  height: number
}

export interface Point2D {
  x: number
  y: number
}

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
  confidence?: number
}

export interface ImageQualityMetrics {
  sharpness: number // 0-1, higher is sharper
  brightness: number // 0-1, 0.5 is neutral
  contrast: number // 0-1, higher is more contrast
  noise: number // 0-1, higher is more noise
  resolution: ImageDimensions
  aspectRatio: number
  fileSize: number
}

export interface ImageQualityAssessment {
  score: number // 0-100, overall quality score
  metrics: ImageQualityMetrics
  issues: QualityIssue[]
  recommendations: string[]
  passesMinRequirements: boolean
}

export interface QualityIssue {
  type: QualityIssueType
  severity: 'low' | 'medium' | 'high'
  description: string
  affectedArea?: BoundingBox
  confidence: number
}

export enum QualityIssueType {
  BLURRY = 'blurry',
  DARK = 'dark',
  OVEREXPOSED = 'overexposed',
  NOISY = 'noisy',
  LOW_RESOLUTION = 'low_resolution',
  POOR_COMPOSITION = 'poor_composition',
  COMPRESSION_ARTIFACTS = 'compression_artifacts',
  MOTION_BLUR = 'motion_blur',
  OUT_OF_FOCUS = 'out_of_focus',
}

// Person pose detection
export interface PoseKeypoint {
  name: string
  position: Point2D
  confidence: number
  visible: boolean
}

export interface PersonPose {
  keypoints: PoseKeypoint[]
  boundingBox: BoundingBox
  confidence: number
  poseType: PoseType
}

export enum PoseType {
  FRONT_FACING = 'front_facing',
  SIDE_PROFILE = 'side_profile',
  BACK_VIEW = 'back_view',
  THREE_QUARTER = 'three_quarter',
  SEATED = 'seated',
  LYING_DOWN = 'lying_down',
  INVALID = 'invalid',
}

export interface PoseAnalysis {
  poses: PersonPose[]
  primaryPose?: PersonPose
  poseQuality: number // 0-100
  suitableForVTON: boolean
  issues: PoseIssue[]
  recommendations: string[]
}

export interface PoseIssue {
  type: PoseIssueType
  severity: 'low' | 'medium' | 'high'
  description: string
  affectedKeypoints?: string[]
  confidence: number
}

export enum PoseIssueType {
  MULTIPLE_PEOPLE = 'multiple_people',
  NO_PERSON = 'no_person',
  OBSCURED_KEYPOINTS = 'obscured_keypoints',
  INVALID_POSE = 'invalid_pose',
  ARMS_NOT_VISIBLE = 'arms_not_visible',
  TORSO_OBSCURED = 'torso_obscured',
  SIDE_VIEW = 'side_view',
  BACK_VIEW = 'back_view',
}

// Product segmentation
export interface ProductSegmentation {
  mask: Buffer // Binary mask as image buffer
  boundingBox: BoundingBox
  confidence: number
  productType: ProductType
  maskQuality: number // 0-100
}

export enum ProductType {
  SHIRT = 'shirt',
  DRESS = 'dress',
  JACKET = 'jacket',
  SWEATER = 'sweater',
  BLOUSE = 'blouse',
  TANK_TOP = 'tank_top',
  HOODIE = 'hoodie',
  CARDIGAN = 'cardigan',
  UNKNOWN = 'unknown',
}

export interface SegmentationAnalysis {
  segments: ProductSegmentation[]
  primarySegment?: ProductSegmentation
  backgroundRemoved: boolean
  segmentationQuality: number // 0-100
  issues: SegmentationIssue[]
  recommendations: string[]
}

export interface SegmentationIssue {
  type: SegmentationIssueType
  severity: 'low' | 'medium' | 'high'
  description: string
  affectedArea?: BoundingBox
  confidence: number
}

export enum SegmentationIssueType {
  NO_PRODUCT = 'no_product',
  MULTIPLE_PRODUCTS = 'multiple_products',
  POOR_SEGMENTATION = 'poor_segmentation',
  COMPLEX_BACKGROUND = 'complex_background',
  PRODUCT_CUTOFF = 'product_cutoff',
  LOW_CONTRAST = 'low_contrast',
}

// EXIF and metadata processing
export interface ExifData {
  orientation?: number
  width?: number
  height?: number
  colorSpace?: string
  dateTime?: string
  camera?: {
    make?: string
    model?: string
    software?: string
  }
  settings?: {
    iso?: number
    focalLength?: number
    aperture?: number
    shutterSpeed?: string
    flash?: boolean
  }
  location?: {
    latitude?: number
    longitude?: number
    altitude?: number
  }
}

export interface ProcessedImageMetadata {
  original: {
    dimensions: ImageDimensions
    fileSize: number
    format: string
    colorSpace?: string
    orientation?: number
  }
  processed: {
    dimensions: ImageDimensions
    fileSize: number
    format: string
    compressionQuality?: number
    rotationApplied?: number
  }
  transformations: ImageTransformation[]
}

export interface ImageTransformation {
  type: TransformationType
  parameters: Record<string, any>
  appliedAt: Date
}

export enum TransformationType {
  RESIZE = 'resize',
  ROTATE = 'rotate',
  CROP = 'crop',
  COMPRESS = 'compress',
  FORMAT_CONVERT = 'format_convert',
  COLOR_CORRECT = 'color_correct',
  ENHANCE = 'enhance',
}

// Main preprocessing result
export interface ImagePreprocessingResult {
  originalImage: {
    buffer: Buffer
    metadata: ProcessedImageMetadata
    exif?: ExifData
  }
  processedImage: {
    buffer: Buffer
    metadata: ProcessedImageMetadata
  }
  qualityAssessment: ImageQualityAssessment
  poseAnalysis?: PoseAnalysis // For person photos
  segmentationAnalysis?: SegmentationAnalysis // For product images
  processingTime: number
  success: boolean
  errors?: string[]
  warnings?: string[]
}

// Configuration types
export interface PreprocessingConfig {
  targetDimensions: ImageDimensions
  maxFileSize: number // bytes
  outputFormat: 'jpeg' | 'png' | 'webp'
  compressionQuality: number // 0-100
  enableQualityCheck: boolean
  enablePoseDetection: boolean
  enableSegmentation: boolean
  enableExifProcessing: boolean
  minQualityScore: number
  timeoutMs: number
}

export interface SAM2Config {
  modelPath?: string
  deviceType: 'cpu' | 'cuda' | 'mps'
  confidenceThreshold: number
  maxSegments: number
}

export interface MediaPipeConfig {
  modelComplexity: 0 | 1 | 2
  minDetectionConfidence: number
  minTrackingConfidence: number
  enableSegmentation: boolean
  smoothLandmarks: boolean
}

// Service interfaces
export interface IImageQualityAnalyzer {
  analyzeQuality(imageBuffer: Buffer): Promise<ImageQualityAssessment>
}

export interface IPoseDetectionService {
  detectPose(imageBuffer: Buffer): Promise<PoseAnalysis>
}

export interface ISegmentationService {
  segmentProduct(imageBuffer: Buffer): Promise<SegmentationAnalysis>
}

export interface IImageProcessor {
  processImage(
    imageBuffer: Buffer, 
    config: PreprocessingConfig
  ): Promise<{
    processedBuffer: Buffer
    metadata: ProcessedImageMetadata
    transformations: ImageTransformation[]
  }>
}