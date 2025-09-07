// Application constants for Virtual Try-On MVP

export const APP_CONFIG = {
  // File processing limits
  MAX_FILE_SIZE_MB: 10,
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024,
  MAX_IMAGE_DIMENSION: 1280,
  SUPPORTED_FORMATS: ['image/jpeg', 'image/png', 'image/webp'] as const,
  
  // Processing timeouts
  PREPROCESSING_TIMEOUT_MS: 30000,
  VTON_PROCESSING_TIMEOUT_MS: 60000,
  POSTPROCESSING_TIMEOUT_MS: 30000,
  
  // Quality standards
  QUALITY_THRESHOLDS: {
    LPIPS_MAX: 0.30,
    SSIM_MIN: 0.70,
    ARCFACE_MIN: 0.45,
  },
  
  // Performance targets
  PERFORMANCE_TARGETS: {
    FIRST_RESULT_MAX_SECONDS: 8,
    EDIT_RESULT_MAX_SECONDS: 3,
    MAX_COST_USD: 0.20,
  },
  
  // Rate limiting
  RATE_LIMITS: {
    UPLOADS_PER_HOUR: 50,
    PROCESSING_PER_DAY: 20,
    API_REQUESTS_PER_MINUTE: 100,
  },
  
  // File retention
  RETENTION_PERIODS: {
    ORIGINAL_FILES_HOURS: 24,
    INTERMEDIATE_FILES_HOURS: 1,
    FINAL_RESULTS_DAYS: 7,
    SIGNED_URL_MINUTES: 15,
  },
} as const

export const ERROR_CODES = {
  // File validation errors (1000-1099)
  UNSUPPORTED_FORMAT: '1001',
  FILE_TOO_LARGE: '1002',
  RESOLUTION_TOO_LOW: '1003',
  NO_PERSON_DETECTED: '1004',
  INVALID_POSE: '1005',
  POOR_LIGHTING: '1006',
  SEGMENTATION_FAILED: '1007',
  
  // Processing errors (2000-2099)
  VTON_PROCESSING_FAILED: '2001',
  FACE_DETECTION_FAILED: '2002',
  POSTPROCESSING_TIMEOUT: '2003',
  GPU_MEMORY_ERROR: '2004',
  
  // Content moderation errors (3000-3099)
  CONTENT_REJECTED: '3001',
  MINOR_DETECTED: '3002',
  CELEBRITY_DETECTED: '3003',
  NSFW_CONTENT: '3004',
  
  // Rate limiting errors (4000-4099)
  USAGE_LIMIT_EXCEEDED: '4001',
  IP_BLOCKED: '4002',
  CONCURRENT_LIMIT_EXCEEDED: '4003',
  
  // System errors (5000-5099)
  SYSTEM_UNAVAILABLE: '5001',
  DATABASE_ERROR: '5002',
  STORAGE_ERROR: '5003',
  QUEUE_FULL: '5004',
} as const

export const ERROR_MESSAGES: Record<string, string> = {
  [ERROR_CODES.UNSUPPORTED_FORMAT]: 'File format not supported. Please use JPEG, PNG, or WebP.',
  [ERROR_CODES.FILE_TOO_LARGE]: 'File too large. Maximum size is 10MB.',
  [ERROR_CODES.RESOLUTION_TOO_LOW]: 'Image resolution too low. Minimum 512x512 pixels required.',
  [ERROR_CODES.NO_PERSON_DETECTED]: 'No person detected in the image. Please upload a clear photo.',
  [ERROR_CODES.INVALID_POSE]: 'Pose not suitable for try-on. Please use a front-facing photo.',
  [ERROR_CODES.POOR_LIGHTING]: 'Image too dark or overexposed. Please use better lighting.',
  [ERROR_CODES.SEGMENTATION_FAILED]: 'Product segmentation failed. Please use a white background.',
  [ERROR_CODES.VTON_PROCESSING_FAILED]: 'Virtual try-on processing failed. Please try again.',
  [ERROR_CODES.FACE_DETECTION_FAILED]: 'Face detection failed. Please ensure face is clearly visible.',
  [ERROR_CODES.POSTPROCESSING_TIMEOUT]: 'Processing took too long. Please try again.',
  [ERROR_CODES.GPU_MEMORY_ERROR]: 'System resource error. Please try again later.',
  [ERROR_CODES.CONTENT_REJECTED]: 'Content violates our guidelines.',
  [ERROR_CODES.MINOR_DETECTED]: 'Images of minors are not allowed.',
  [ERROR_CODES.CELEBRITY_DETECTED]: 'Celebrity images are not permitted.',
  [ERROR_CODES.NSFW_CONTENT]: 'Inappropriate content detected.',
  [ERROR_CODES.USAGE_LIMIT_EXCEEDED]: 'Daily usage limit exceeded. Try again tomorrow.',
  [ERROR_CODES.IP_BLOCKED]: 'Access temporarily blocked. Contact support if needed.',
  [ERROR_CODES.CONCURRENT_LIMIT_EXCEEDED]: 'Too many concurrent requests. Please wait.',
  [ERROR_CODES.SYSTEM_UNAVAILABLE]: 'Service temporarily unavailable. Please try again later.',
  [ERROR_CODES.DATABASE_ERROR]: 'Database error. Please try again.',
  [ERROR_CODES.STORAGE_ERROR]: 'Storage error. Please try again.',
  [ERROR_CODES.QUEUE_FULL]: 'System busy. Please try again in a few minutes.',
}

export const PROCESSING_STEPS = {
  UPLOAD: 'Uploading files',
  VALIDATE: 'Validating content',
  PREPROCESS: 'Analyzing images',
  VTON: 'Generating try-on result',
  BEAUTIFY: 'Enhancing quality',
  FINALIZE: 'Finalizing results',
} as const

export const NANO_BANANA_PROMPTS = {
  FACE_CONSISTENCY: '保留同一張臉與髮際線',
  NATURAL_SEAMS: '讓衣領與手臂交界自然並補上陰影',
  PRESERVE_BACKGROUND: '背景保持原樣',
  LIGHTING_ADJUSTMENT: '調整光影使其自然融合',
  TEXTURE_PRESERVATION: '保持布料紋理和質感',
} as const

export const WATERMARK_CONFIG = {
  VISIBLE: {
    text: 'Virtual Try-On',
    position: 'bottom-right' as const,
    opacity: 0.7,
    fontSize: 14,
  },
  INVISIBLE: {
    enabled: true,
    synthIdKey: process.env.SYNTHID_API_KEY || '',
  },
} as const