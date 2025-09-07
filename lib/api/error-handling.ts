/**
 * Enhanced Error Handling and Response Formatting
 * 
 * Provides comprehensive error handling, logging, and standardized
 * response formatting for the VTON API system.
 */

import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'

// Error code definitions
export const ERROR_CODES = {
  // Validation errors (400-409)
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_JSON: 'INVALID_JSON',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_FORMAT: 'INVALID_FORMAT',
  DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
  
  // Authentication and authorization errors (401-403)
  MISSING_DEVICE_ID: 'MISSING_DEVICE_ID',
  INVALID_DEVICE_ID: 'INVALID_DEVICE_ID',
  DEVICE_BLOCKED: 'DEVICE_BLOCKED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  
  // Resource errors (404-410)
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  TASK_NOT_FOUND: 'TASK_NOT_FOUND',
  IMAGE_NOT_FOUND: 'IMAGE_NOT_FOUND',
  TEMPLATE_NOT_FOUND: 'TEMPLATE_NOT_FOUND',
  
  // Rate limiting and usage errors (429-431)
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  DAILY_LIMIT_EXCEEDED: 'DAILY_LIMIT_EXCEEDED',
  CONCURRENT_LIMIT_EXCEEDED: 'CONCURRENT_LIMIT_EXCEEDED',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  
  // Processing errors (422-426)
  PROCESSING_ERROR: 'PROCESSING_ERROR',
  INVALID_IMAGE_FORMAT: 'INVALID_IMAGE_FORMAT',
  IMAGE_TOO_LARGE: 'IMAGE_TOO_LARGE',
  UNSUPPORTED_OPERATION: 'UNSUPPORTED_OPERATION',
  CONTENT_MODERATION_FAILED: 'CONTENT_MODERATION_FAILED',
  PROCESSING_TIMEOUT: 'PROCESSING_TIMEOUT',
  
  // Service availability errors (500-511)
  SYSTEM_UNAVAILABLE: 'SYSTEM_UNAVAILABLE',
  DATABASE_ERROR: 'DATABASE_ERROR',
  STORAGE_ERROR: 'STORAGE_ERROR',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  CONFIGURATION_ERROR: 'CONFIGURATION_ERROR',
  MAINTENANCE_MODE: 'MAINTENANCE_MODE',
  
  // Cost and billing errors (402, 513-515)
  INSUFFICIENT_CREDITS: 'INSUFFICIENT_CREDITS',
  COST_LIMIT_EXCEEDED: 'COST_LIMIT_EXCEEDED',
  PAYMENT_REQUIRED: 'PAYMENT_REQUIRED',
  
  // Specific VTON errors (550-559)
  VTON_MODEL_UNAVAILABLE: 'VTON_MODEL_UNAVAILABLE',
  GPU_RESOURCES_UNAVAILABLE: 'GPU_RESOURCES_UNAVAILABLE',
  VTON_PROCESSING_FAILED: 'VTON_PROCESSING_FAILED',
  NANO_BANANA_API_ERROR: 'NANO_BANANA_API_ERROR',
  QUALITY_ASSESSMENT_FAILED: 'QUALITY_ASSESSMENT_FAILED',
} as const

export type ErrorCode = keyof typeof ERROR_CODES

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Enhanced API error interface
export interface ApiError {
  code: string
  message: string
  details?: unknown
  field?: string
  severity: ErrorSeverity
  retryable: boolean
  retryAfter?: number
  correlationId: string
  timestamp: string
  suggestions?: string[]
  documentation?: string
}

// Response metadata interface
export interface ResponseMetadata {
  requestId: string
  timestamp: string
  processingTimeMs: number
  version: string
  rateLimit?: {
    remaining: number
    resetTime: number
    limit: number
  }
  warnings?: string[]
}

// Enhanced API response interface
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: ApiError
  metadata: ResponseMetadata
}

// Error context interface
export interface ErrorContext {
  requestId: string
  userId?: string
  deviceId?: string
  ipAddress: string
  userAgent: string
  endpoint: string
  method: string
  timestamp: Date
  processingTimeMs: number
  additionalData?: Record<string, unknown>
}

// Error handling service
export class ErrorHandlingService {
  private static instance: ErrorHandlingService
  
  static getInstance(): ErrorHandlingService {
    if (!ErrorHandlingService.instance) {
      ErrorHandlingService.instance = new ErrorHandlingService()
    }
    return ErrorHandlingService.instance
  }

  /**
   * Generate a correlation ID for error tracking
   */
  generateCorrelationId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(7)}`
  }

  /**
   * Extract error context from request
   */
  extractErrorContext(req: NextRequest, startTime: number): ErrorContext {
    return {
      requestId: this.generateCorrelationId(),
      deviceId: req.headers.get('x-device-id') || undefined,
      ipAddress: req.headers.get('x-forwarded-for') || 
                req.headers.get('x-real-ip') || 
                '127.0.0.1',
      userAgent: req.headers.get('user-agent') || 'unknown',
      endpoint: req.nextUrl.pathname,
      method: req.method,
      timestamp: new Date(),
      processingTimeMs: Date.now() - startTime
    }
  }

  /**
   * Create standardized error response
   */
  createErrorResponse(
    errorCode: string,
    message?: string,
    status?: number,
    details?: unknown,
    context?: Partial<ErrorContext>
  ): NextResponse {
    const correlationId = context?.requestId || this.generateCorrelationId()
    const severity = this.getErrorSeverity(errorCode)
    const retryable = this.isRetryableError(errorCode)
    const suggestions = this.getErrorSuggestions(errorCode)
    const documentation = this.getErrorDocumentation(errorCode)

    const error: ApiError = {
      code: errorCode,
      message: message || this.getDefaultErrorMessage(errorCode),
      details,
      severity,
      retryable,
      retryAfter: retryable ? this.getRetryAfter(errorCode) : undefined,
      correlationId,
      timestamp: new Date().toISOString(),
      suggestions,
      documentation
    }

    const metadata: ResponseMetadata = {
      requestId: correlationId,
      timestamp: new Date().toISOString(),
      processingTimeMs: context?.processingTimeMs || 0,
      version: process.env.API_VERSION || '1.0.0'
    }

    const response: ApiResponse = {
      success: false,
      error,
      metadata
    }

    const httpStatus = status || this.getHttpStatus(errorCode)

    // Log error for monitoring
    this.logError(error, context, httpStatus)

    return NextResponse.json(response, { status: httpStatus })
  }

  /**
   * Create standardized success response
   */
  createSuccessResponse<T>(
    data: T,
    status: number = 200,
    context?: Partial<ErrorContext>,
    warnings?: string[]
  ): NextResponse {
    const metadata: ResponseMetadata = {
      requestId: context?.requestId || this.generateCorrelationId(),
      timestamp: new Date().toISOString(),
      processingTimeMs: context?.processingTimeMs || 0,
      version: process.env.API_VERSION || '1.0.0',
      warnings
    }

    const response: ApiResponse<T> = {
      success: true,
      data,
      metadata
    }

    return NextResponse.json(response, { status })
  }

  /**
   * Handle Zod validation errors
   */
  handleValidationError(error: ZodError, context?: Partial<ErrorContext>): NextResponse {
    const fieldErrors = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code
    }))

    return this.createErrorResponse(
      ERROR_CODES.VALIDATION_ERROR,
      'Request validation failed',
      400,
      { fieldErrors },
      context
    )
  }

  /**
   * Handle database errors
   */
  handleDatabaseError(error: Error, context?: Partial<ErrorContext>): NextResponse {
    let errorCode = ERROR_CODES.DATABASE_ERROR
    let message = 'Database operation failed'
    let details: any = undefined

    // Prisma-specific error handling
    if ('code' in error) {
      const prismaError = error as any
      switch (prismaError.code) {
        case 'P2002':
          errorCode = ERROR_CODES.DUPLICATE_RESOURCE
          message = 'Resource already exists'
          details = { constraint: prismaError.meta?.target }
          break
        case 'P2025':
          errorCode = ERROR_CODES.RESOURCE_NOT_FOUND
          message = 'Resource not found'
          break
        case 'P2003':
          errorCode = ERROR_CODES.VALIDATION_ERROR
          message = 'Foreign key constraint violation'
          break
        default:
          details = { prismaCode: prismaError.code }
      }
    }

    return this.createErrorResponse(errorCode, message, undefined, details, context)
  }

  /**
   * Handle external service errors
   */
  handleExternalServiceError(
    serviceName: string,
    error: Error,
    context?: Partial<ErrorContext>
  ): NextResponse {
    const message = `${serviceName} service error: ${error.message}`
    
    return this.createErrorResponse(
      ERROR_CODES.EXTERNAL_SERVICE_ERROR,
      message,
      502,
      { serviceName, originalError: error.message },
      context
    )
  }

  /**
   * Handle processing errors
   */
  handleProcessingError(
    processingType: string,
    error: Error,
    context?: Partial<ErrorContext>
  ): NextResponse {
    let errorCode = ERROR_CODES.PROCESSING_ERROR
    let httpStatus = 422

    // Specific processing error types
    if (error.message.includes('timeout')) {
      errorCode = ERROR_CODES.PROCESSING_TIMEOUT
      httpStatus = 408
    } else if (error.message.includes('format')) {
      errorCode = ERROR_CODES.INVALID_IMAGE_FORMAT
    } else if (error.message.includes('size')) {
      errorCode = ERROR_CODES.IMAGE_TOO_LARGE
      httpStatus = 413
    }

    return this.createErrorResponse(
      errorCode,
      `${processingType} processing failed: ${error.message}`,
      httpStatus,
      { processingType, originalError: error.message },
      context
    )
  }

  // Private helper methods

  private getErrorSeverity(errorCode: string): ErrorSeverity {
    const highSeverityErrors = [
      ERROR_CODES.SYSTEM_UNAVAILABLE,
      ERROR_CODES.DATABASE_ERROR,
      ERROR_CODES.CONFIGURATION_ERROR
    ]

    const mediumSeverityErrors = [
      ERROR_CODES.PROCESSING_ERROR,
      ERROR_CODES.EXTERNAL_SERVICE_ERROR,
      ERROR_CODES.RATE_LIMIT_EXCEEDED
    ]

    if (highSeverityErrors.includes(errorCode as any)) return ErrorSeverity.HIGH
    if (mediumSeverityErrors.includes(errorCode as any)) return ErrorSeverity.MEDIUM
    return ErrorSeverity.LOW
  }

  private isRetryableError(errorCode: string): boolean {
    const retryableErrors = [
      ERROR_CODES.SYSTEM_UNAVAILABLE,
      ERROR_CODES.EXTERNAL_SERVICE_ERROR,
      ERROR_CODES.PROCESSING_TIMEOUT,
      ERROR_CODES.GPU_RESOURCES_UNAVAILABLE,
      ERROR_CODES.RATE_LIMIT_EXCEEDED
    ]

    return retryableErrors.includes(errorCode as any)
  }

  private getRetryAfter(errorCode: string): number {
    switch (errorCode) {
      case ERROR_CODES.RATE_LIMIT_EXCEEDED:
        return 60 // 1 minute
      case ERROR_CODES.SYSTEM_UNAVAILABLE:
        return 300 // 5 minutes
      case ERROR_CODES.GPU_RESOURCES_UNAVAILABLE:
        return 120 // 2 minutes
      default:
        return 30 // 30 seconds
    }
  }

  private getHttpStatus(errorCode: string): number {
    const statusMap: Record<string, number> = {
      [ERROR_CODES.VALIDATION_ERROR]: 400,
      [ERROR_CODES.INVALID_JSON]: 400,
      [ERROR_CODES.MISSING_REQUIRED_FIELD]: 400,
      [ERROR_CODES.INVALID_FORMAT]: 400,
      [ERROR_CODES.MISSING_DEVICE_ID]: 401,
      [ERROR_CODES.INVALID_DEVICE_ID]: 401,
      [ERROR_CODES.ACCESS_DENIED]: 403,
      [ERROR_CODES.DEVICE_BLOCKED]: 403,
      [ERROR_CODES.RESOURCE_NOT_FOUND]: 404,
      [ERROR_CODES.USER_NOT_FOUND]: 404,
      [ERROR_CODES.TASK_NOT_FOUND]: 404,
      [ERROR_CODES.IMAGE_NOT_FOUND]: 404,
      [ERROR_CODES.DUPLICATE_RESOURCE]: 409,
      [ERROR_CODES.PROCESSING_TIMEOUT]: 408,
      [ERROR_CODES.IMAGE_TOO_LARGE]: 413,
      [ERROR_CODES.PROCESSING_ERROR]: 422,
      [ERROR_CODES.INVALID_IMAGE_FORMAT]: 422,
      [ERROR_CODES.RATE_LIMIT_EXCEEDED]: 429,
      [ERROR_CODES.DAILY_LIMIT_EXCEEDED]: 429,
      [ERROR_CODES.SYSTEM_UNAVAILABLE]: 503,
      [ERROR_CODES.DATABASE_ERROR]: 503,
      [ERROR_CODES.EXTERNAL_SERVICE_ERROR]: 502,
      [ERROR_CODES.GPU_RESOURCES_UNAVAILABLE]: 503
    }

    return statusMap[errorCode] || 500
  }

  private getDefaultErrorMessage(errorCode: string): string {
    const messageMap: Record<string, string> = {
      [ERROR_CODES.VALIDATION_ERROR]: 'Request validation failed',
      [ERROR_CODES.INVALID_JSON]: 'Invalid JSON in request body',
      [ERROR_CODES.MISSING_DEVICE_ID]: 'Device ID is required',
      [ERROR_CODES.DEVICE_BLOCKED]: 'Device access is temporarily blocked',
      [ERROR_CODES.RESOURCE_NOT_FOUND]: 'Requested resource not found',
      [ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Rate limit exceeded, please try again later',
      [ERROR_CODES.PROCESSING_ERROR]: 'Processing failed due to an error',
      [ERROR_CODES.SYSTEM_UNAVAILABLE]: 'System is temporarily unavailable',
      [ERROR_CODES.GPU_RESOURCES_UNAVAILABLE]: 'GPU resources are currently unavailable'
    }

    return messageMap[errorCode] || 'An unexpected error occurred'
  }

  private getErrorSuggestions(errorCode: string): string[] {
    const suggestionMap: Record<string, string[]> = {
      [ERROR_CODES.MISSING_DEVICE_ID]: [
        'Include X-Device-ID header in your request',
        'Generate a unique device ID for your client'
      ],
      [ERROR_CODES.RATE_LIMIT_EXCEEDED]: [
        'Reduce request frequency',
        'Implement exponential backoff',
        'Check rate limit headers in response'
      ],
      [ERROR_CODES.IMAGE_TOO_LARGE]: [
        'Reduce image file size before upload',
        'Use image compression',
        'Maximum file size is 10MB'
      ],
      [ERROR_CODES.INVALID_IMAGE_FORMAT]: [
        'Use supported formats: JPEG, PNG, WebP',
        'Ensure image is not corrupted',
        'Check image headers and metadata'
      ],
      [ERROR_CODES.GPU_RESOURCES_UNAVAILABLE]: [
        'Try again in a few minutes',
        'Consider using lower quality settings',
        'Check system status page'
      ]
    }

    return suggestionMap[errorCode] || []
  }

  private getErrorDocumentation(errorCode: string): string {
    const baseDocsUrl = process.env.DOCS_BASE_URL || 'https://docs.vton.example.com'
    
    const docMap: Record<string, string> = {
      [ERROR_CODES.RATE_LIMIT_EXCEEDED]: `${baseDocsUrl}/api/rate-limits`,
      [ERROR_CODES.VALIDATION_ERROR]: `${baseDocsUrl}/api/validation`,
      [ERROR_CODES.PROCESSING_ERROR]: `${baseDocsUrl}/api/processing`,
      [ERROR_CODES.MISSING_DEVICE_ID]: `${baseDocsUrl}/api/authentication`
    }

    return docMap[errorCode] || `${baseDocsUrl}/api/errors`
  }

  private logError(error: ApiError, context?: Partial<ErrorContext>, httpStatus?: number): void {
    const logData = {
      correlationId: error.correlationId,
      errorCode: error.code,
      httpStatus,
      severity: error.severity,
      message: error.message,
      retryable: error.retryable,
      context,
      timestamp: error.timestamp
    }

    // Log based on severity
    switch (error.severity) {
      case ErrorSeverity.CRITICAL:
        console.error('CRITICAL ERROR:', logData)
        // In production: send to alerting system
        break
      case ErrorSeverity.HIGH:
        console.error('HIGH SEVERITY ERROR:', logData)
        break
      case ErrorSeverity.MEDIUM:
        console.warn('MEDIUM SEVERITY ERROR:', logData)
        break
      default:
        console.info('LOW SEVERITY ERROR:', logData)
    }

    // In production: send to monitoring service (e.g., Sentry, DataDog)
    // this.sendToMonitoring(logData)
  }
}

// Export singleton instance and helper functions
export const errorHandler = ErrorHandlingService.getInstance()

export function createErrorResponse(...args: Parameters<ErrorHandlingService['createErrorResponse']>) {
  return errorHandler.createErrorResponse(...args)
}

export function createSuccessResponse(...args: Parameters<ErrorHandlingService['createSuccessResponse']>) {
  return errorHandler.createSuccessResponse(...args)
}

export function handleValidationError(...args: Parameters<ErrorHandlingService['handleValidationError']>) {
  return errorHandler.handleValidationError(...args)
}

export function handleDatabaseError(...args: Parameters<ErrorHandlingService['handleDatabaseError']>) {
  return errorHandler.handleDatabaseError(...args)
}

export function handleExternalServiceError(...args: Parameters<ErrorHandlingService['handleExternalServiceError']>) {
  return errorHandler.handleExternalServiceError(...args)
}

export function handleProcessingError(...args: Parameters<ErrorHandlingService['handleProcessingError']>) {
  return errorHandler.handleProcessingError(...args)
}