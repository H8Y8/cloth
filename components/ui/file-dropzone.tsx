'use client'

import { forwardRef, useCallback, useState, useRef, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { cn, formatFileSize, isValidImageFile, isValidImageSize, getImageDimensions } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'
import Image from 'next/image'

const dropzoneVariants = cva(
  [
    'relative w-full border-2 border-dashed rounded-lg transition-all duration-moderate',
    'touch-target-large min-h-32 p-6',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
    'cursor-pointer hover:border-primary-400 hover:bg-primary-50/50',
    'dark:hover:bg-primary-950/20',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-border bg-surface text-foreground',
          'hover:border-primary-300 hover:bg-primary-50/30',
        ],
        glass: [
          'glass-card border-glass-border bg-glass-secondary',
          'hover:border-primary-300 backdrop-blur-sm',
        ],
        dashed: [
          'border-neutral-300 bg-neutral-50 text-neutral-600',
          'hover:border-primary-400 hover:bg-primary-50',
          'dark:border-neutral-600 dark:bg-neutral-900/50 dark:text-neutral-400',
        ],
      },
      state: {
        idle: '',
        dragActive: [
          'border-primary-500 bg-primary-50 text-primary-700 scale-[1.02]',
          'dark:bg-primary-950/30 dark:text-primary-300',
        ],
        dragReject: [
          'border-danger bg-danger-50 text-danger-700 animate-shake',
          'dark:bg-danger-950/30 dark:text-danger-300',
        ],
        uploading: 'pointer-events-none opacity-75',
        success: [
          'border-success bg-success-50 text-success-700',
          'dark:bg-success-950/30 dark:text-success-300',
        ],
        error: [
          'border-danger bg-danger-50 text-danger-700',
          'dark:bg-danger-950/30 dark:text-danger-300',
        ],
      },
      size: {
        sm: 'min-h-24 p-4',
        md: 'min-h-32 p-6',
        lg: 'min-h-40 p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      state: 'idle',
      size: 'md',
    },
  }
)

interface FileDropzoneProps extends VariantProps<typeof dropzoneVariants> {
  /** Callback when files are uploaded */
  onUpload: (files: File[]) => void
  /** Callback when upload fails */
  onError?: (error: string) => void
  /** Maximum file size in MB */
  maxSize?: number
  /** Maximum number of files */
  maxFiles?: number
  /** Accepted file types */
  accept?: Record<string, string[]>
  /** Show camera capture option */
  enableCamera?: boolean
  /** Show file preview */
  showPreview?: boolean
  /** Custom upload icon */
  uploadIcon?: React.ReactNode
  /** Custom camera icon */
  cameraIcon?: React.ReactNode
  /** Loading state */
  loading?: boolean
  /** Disabled state */
  disabled?: boolean
  /** Custom validation function */
  validator?: (file: File) => Promise<string | null>
  /** Progress percentage for upload */
  progress?: number
  /** Show quality requirements */
  showRequirements?: boolean
  className?: string
}

const FileDropzone = forwardRef<HTMLDivElement, FileDropzoneProps>(
  ({
    onUpload,
    onError,
    maxSize = 10,
    maxFiles = 1,
    accept = {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    enableCamera = true,
    showPreview = true,
    uploadIcon,
    cameraIcon,
    loading = false,
    disabled = false,
    validator,
    progress,
    showRequirements = true,
    variant,
    size,
    className,
    ...props
  }, ref) => {
    const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle')
    const [previewFiles, setPreviewFiles] = useState<File[]>([])
    const [errorMessage, setErrorMessage] = useState<string>('')
    const [cameraSupported, setCameraSupported] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const cameraInputRef = useRef<HTMLInputElement>(null)

    // Check camera support on mount
    useEffect(() => {
      const checkCameraSupport = async () => {
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true })
            stream.getTracks().forEach(track => track.stop())
            setCameraSupported(true)
          }
        } catch {
          setCameraSupported(false)
        }
      }

      if (enableCamera) {
        checkCameraSupport()
      }
    }, [enableCamera])

    const validateFile = useCallback(async (file: File): Promise<string | null> => {
      // File type validation
      if (!isValidImageFile(file)) {
        return 'Please upload a valid image file (JPEG, PNG, WebP)'
      }

      // File size validation
      if (!isValidImageSize(file, maxSize)) {
        return `File size must be less than ${maxSize}MB`
      }

      // Image dimension validation
      try {
        const dimensions = await getImageDimensions(file)
        
        if (dimensions.width < 512 || dimensions.height < 512) {
          return 'Image must be at least 512×512 pixels for best results'
        }
        
        if (dimensions.width > 2048 || dimensions.height > 2048) {
          return 'Image must be smaller than 2048×2048 pixels'
        }

        // Check aspect ratio for person photos
        const aspectRatio = dimensions.width / dimensions.height
        if (aspectRatio < 0.5 || aspectRatio > 2) {
          return 'Please use a more standard photo aspect ratio'
        }
      } catch (error) {
        return 'Unable to process image file'
      }

      // Custom validation
      if (validator) {
        const customError = await validator(file)
        if (customError) return customError
      }

      return null
    }, [maxSize, validator])

    const processFiles = useCallback(async (files: File[]) => {
      if (files.length === 0) return

      setUploadState('uploading')
      setErrorMessage('')

      try {
        // Validate all files
        const validationResults = await Promise.all(
          files.map(file => validateFile(file))
        )

        const errors = validationResults.filter(result => result !== null)
        if (errors.length > 0) {
          throw new Error(errors[0])
        }

        // Show preview
        if (showPreview) {
          setPreviewFiles(files)
        }

        setUploadState('success')
        onUpload(files)

        // Auto-clear success state after delay
        setTimeout(() => {
          setUploadState('idle')
          if (!showPreview) {
            setPreviewFiles([])
          }
        }, 2000)

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Upload failed'
        setErrorMessage(errorMsg)
        setUploadState('error')
        onError?.(errorMsg)

        // Auto-clear error state after delay
        setTimeout(() => {
          setUploadState('idle')
          setErrorMessage('')
        }, 5000)
      }
    }, [validateFile, showPreview, onUpload, onError])

    const onDrop = useCallback((acceptedFiles: File[]) => {
      processFiles(acceptedFiles)
    }, [processFiles])

    const {
      getRootProps,
      getInputProps,
      isDragActive,
      isDragReject,
      isDragAccept,
      open: openFilePicker
    } = useDropzone({
      onDrop,
      accept,
      maxFiles,
      maxSize: maxSize * 1024 * 1024, // Convert MB to bytes
      disabled: disabled || loading,
      noClick: false,
      multiple: maxFiles > 1,
    })

    const handleCameraCapture = async () => {
      if (!cameraSupported) {
        onError?.('Camera not available on this device')
        return
      }

      try {
        // Use file input with camera capture
        cameraInputRef.current?.click()
      } catch (error) {
        onError?.('Failed to open camera')
      }
    }

    const handleCameraFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || [])
      if (files.length > 0) {
        processFiles(files)
      }
    }

    const currentState = loading || uploadState === 'uploading' 
      ? 'uploading'
      : isDragReject 
        ? 'dragReject'
        : isDragActive 
          ? 'dragActive'
          : uploadState

    const getStateIcon = () => {
      if (loading || uploadState === 'uploading') {
        return (
          <div className="w-8 h-8 animate-spin text-primary-500">
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="32" strokeDashoffset="32" />
            </svg>
          </div>
        )
      }

      if (uploadState === 'success') {
        return (
          <div className="w-8 h-8 text-success">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.236 4.53L7.53 10.06a.75.75 0 00-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
            </svg>
          </div>
        )
      }

      if (uploadState === 'error') {
        return (
          <div className="w-8 h-8 text-danger">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
          </div>
        )
      }

      if (uploadIcon) {
        return <div className="w-8 h-8 text-muted">{uploadIcon}</div>
      }

      return (
        <div className="w-8 h-8 text-muted">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17,8 12,3 7,8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {/* Main Dropzone */}
        <div
          ref={ref}
          {...getRootProps()}
          className={cn(
            dropzoneVariants({ variant, state: currentState, size }),
            className
          )}
          {...props}
        >
          <input {...getInputProps()} ref={fileInputRef} />
          
          {/* Hidden camera input */}
          {enableCamera && cameraSupported && (
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCameraFileChange}
              className="hidden"
              multiple={maxFiles > 1}
            />
          )}

          {/* Progress Bar */}
          {progress !== undefined && progress > 0 && progress < 100 && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-neutral-200 rounded-t-lg overflow-hidden">
              <div 
                className="h-full bg-primary-500 transition-all duration-moderate"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          <div className="flex flex-col items-center justify-center text-center space-y-4">
            {getStateIcon()}

            <div className="space-y-2">
              {uploadState === 'success' ? (
                <p className="font-medium text-success">
                  Upload successful!
                </p>
              ) : uploadState === 'error' ? (
                <p className="font-medium text-danger">
                  {errorMessage || 'Upload failed'}
                </p>
              ) : isDragActive ? (
                <p className="font-medium">
                  {isDragReject ? 'File type not supported' : 'Drop files here'}
                </p>
              ) : loading ? (
                <p className="font-medium">Processing...</p>
              ) : (
                <>
                  <p className="font-medium">
                    Drag & drop your photo here, or{' '}
                    <button
                      type="button"
                      onClick={openFilePicker}
                      className="text-primary-600 hover:text-primary-700 underline focus:outline-none"
                    >
                      browse
                    </button>
                  </p>
                  
                  {enableCamera && cameraSupported && (
                    <button
                      type="button"
                      onClick={handleCameraCapture}
                      className={cn(
                        'inline-flex items-center gap-2 px-4 py-2 rounded-lg',
                        'bg-primary-600 text-white hover:bg-primary-700',
                        'transition-colors duration-fast touch-target',
                        'focus:outline-none focus:ring-2 focus:ring-primary-500'
                      )}
                    >
                      <div className="w-4 h-4">
                        {cameraIcon || (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                          </svg>
                        )}
                      </div>
                      Take Photo
                    </button>
                  )}
                </>
              )}
            </div>

            {showRequirements && uploadState === 'idle' && (
              <div className="text-xs text-muted space-y-1">
                <p>Requirements:</p>
                <ul className="space-y-0.5">
                  <li>• Image formats: JPEG, PNG, WebP</li>
                  <li>• Size: 512×512 to 2048×2048 pixels</li>
                  <li>• File size: Under {maxSize}MB</li>
                  <li>• Clear, well-lit photo recommended</li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* File Preview */}
        {showPreview && previewFiles.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Preview:</h4>
            <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(previewFiles.length, 3)}, 1fr)` }}>
              {previewFiles.map((file, index) => (
                <div key={index} className="space-y-2">
                  <div className="aspect-square rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                    <Image
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${index + 1}`}
                      width={200}
                      height={200}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-xs text-muted space-y-1">
                    <p className="font-medium truncate">{file.name}</p>
                    <p>{formatFileSize(file.size)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }
)

FileDropzone.displayName = 'FileDropzone'

export { FileDropzone, dropzoneVariants }
export type { FileDropzoneProps }