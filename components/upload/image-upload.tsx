'use client'

import { useState, useCallback, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { 
  PhotoIcon, 
  XMarkIcon, 
  ExclamationTriangleIcon,
  ArrowUpTrayIcon 
} from '@heroicons/react/24/outline'
import { Button } from '../ui/button'
import { cn, formatFileSize, isValidImageFile, isValidImageSize, getImageDimensions } from '../../lib/utils'
import { useAppStore } from '../../stores/app-state'

interface ImageUploadProps {
  type: 'person' | 'product'
  className?: string
  maxSizeMB?: number
  acceptedFormats?: string[]
  onUpload?: (image: any) => void
  onError?: (error: string) => void
}

export function ImageUpload({
  type,
  className,
  maxSizeMB = 10,
  acceptedFormats = ['image/jpeg', 'image/png', 'image/webp'],
  onUpload,
  onError
}: ImageUploadProps) {
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { addUploadedImage, setCurrentPersonImage, setCurrentProductImage } = useAppStore(
    (state) => ({
      addUploadedImage: state.addUploadedImage,
      setCurrentPersonImage: state.setCurrentPersonImage,
      setCurrentProductImage: state.setCurrentProductImage,
    })
  )

  const processFile = useCallback(async (file: File) => {
    setUploading(true)
    setError(null)

    try {
      // Validate file type
      if (!isValidImageFile(file)) {
        throw new Error('請上傳有效的圖片檔案（JPEG、PNG 或 WebP）')
      }

      // Validate file size
      if (!isValidImageSize(file, maxSizeMB)) {
        throw new Error(`檔案大小必須小於 ${maxSizeMB}MB`)
      }

      // Get image dimensions
      const dimensions = await getImageDimensions(file)
      
      // Validate dimensions for person images
      if (type === 'person' && (dimensions.width < 512 || dimensions.height < 512)) {
        throw new Error('個人照片必須至少 512×512 像素')
      }

      // Create preview URL
      const preview = URL.createObjectURL(file)

      // Create uploaded image object
      const uploadedImage = {
        id: Date.now().toString(),
        file,
        preview,
        type,
        uploadedAt: new Date(),
        metadata: {
          width: dimensions.width,
          height: dimensions.height,
          size: file.size,
          format: file.type,
        }
      }

      // Add to store
      addUploadedImage(uploadedImage)
      
      // Set as current image
      if (type === 'person') {
        setCurrentPersonImage(uploadedImage)
      } else {
        setCurrentProductImage(uploadedImage)
      }

      // Callback
      onUpload?.(uploadedImage)

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '上傳失敗'
      setError(errorMessage)
      onError?.(errorMessage)
    } finally {
      setUploading(false)
    }
  }, [type, maxSizeMB, addUploadedImage, setCurrentPersonImage, setCurrentProductImage, onUpload, onError])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      processFile(acceptedFiles[0])
    }
  }, [processFile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    maxFiles: 1,
    multiple: false,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
    noClick: false, // ✅ Enable dropzone click to make entire area clickable
  })

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      processFile(file)
      // Reset input value to allow selecting the same file again
      event.target.value = ''
    }
  }

  const clearError = () => setError(null)

  const typeLabels = {
    person: {
      title: '上傳您的照片',
      description: '拍攝或上傳清晰的個人照片',
      tips: '光線充足、正面姿勢效果最佳'
    },
    product: {
      title: '上傳服裝單品',
      description: '上傳您想試穿的服裝照片',
      tips: '建議使用簡潔背景'
    }
  }

  const label = typeLabels[type]

  return (
    <div className={cn('w-full', className)}>
      {/* Upload Area - Now entire area is clickable! */}
      <div
        {...getRootProps()}
        className={cn(
          'relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-200 hover:bg-gray-50 active:bg-gray-100 touch-manipulation',
          isDragActive || dragActive
            ? 'border-blue-400 bg-blue-50'
            : error
            ? 'border-red-300 bg-red-50'
            : 'border-gray-300 bg-white',
          uploading && 'pointer-events-none opacity-50'
        )}
        style={{
          WebkitTapHighlightColor: 'transparent',
          touchAction: 'manipulation'
        }}
        onTouchStart={() => setDragActive(true)}
        onTouchEnd={() => setDragActive(false)}
        title="點擊整個區域選擇檔案"
      >
        {/* Dropzone input - now handles both drag & drop AND clicks */}
        <input {...getInputProps()} />

        <div className="flex flex-col items-center justify-center p-8 text-center">
          {uploading ? (
            <>
              <div className="animate-spin h-12 w-12 border-4 border-blue-500 border-t-transparent rounded-full mb-4" />
              <p className="text-sm text-gray-600">處理圖片中...</p>
            </>
          ) : error ? (
            <>
              <ExclamationTriangleIcon className="h-12 w-12 text-red-400 mb-4" />
              <p className="text-sm text-red-600 mb-2">{error}</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={clearError}
                className="text-red-600 border-red-300 hover:bg-red-50"
              >
                重試
              </Button>
            </>
          ) : (
            <>
              <div className={cn(
                'mb-4 p-4 rounded-full',
                type === 'person' ? 'bg-blue-100' : 'bg-purple-100'
              )}>
                <PhotoIcon className={cn(
                  'h-8 w-8',
                  type === 'person' ? 'text-blue-600' : 'text-purple-600'
                )} />
              </div>
              
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {label.title}
              </h3>
              <p className="text-gray-600 mb-1">{label.description}</p>
              <p className="text-xs text-gray-400 mb-4">{label.tips}</p>

              <div className="flex flex-col sm:flex-row gap-3">
                {/* Note: These buttons are now decorative - clicking anywhere in the upload area works */}
                <div className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg shadow-md border border-primary-500">
                  <ArrowUpTrayIcon className="h-4 w-4" />
                  <span className="font-medium">點擊此區域選擇檔案</span>
                </div>
                
                {/* Camera capture hint for mobile */}
                <div className="inline-flex items-center justify-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg sm:hidden">
                  <PhotoIcon className="h-4 w-4" />
                  <span className="text-sm">或拖放檔案到這裡</span>
                </div>
              </div>

              <div className="mt-4 text-xs text-gray-400">
                支援 JPEG、PNG、WebP 格式，最大 {maxSizeMB}MB
              </div>
            </>
          )}
        </div>
      </div>

      {/* Simplified Guidelines */}
      {type === 'person' && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
          <p className="text-sm text-blue-800">
            📸 請保持正面姿勢、光線充足且背景簡潔
          </p>
        </div>
      )}

      {type === 'product' && (
        <div className="mt-4 p-3 bg-purple-50 rounded-lg border border-purple-100">
          <p className="text-sm text-purple-800">
            👕 請選擇光線清晰、背景簡潔的服裝照片
          </p>
        </div>
      )}
    </div>
  )
}

// Image preview component for uploaded images
interface ImagePreviewProps {
  image: any
  onRemove?: () => void
  className?: string
}

export function ImagePreview({ image, onRemove, className }: ImagePreviewProps) {
  return (
    <div className={cn('relative group rounded-xl overflow-hidden bg-gray-100', className)}>
      <img
        src={image.preview}
        alt={`${image.type} image`}
        className="w-full h-full object-cover"
      />
      
      {/* Overlay with info */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors">
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {onRemove && (
            <button
              onClick={onRemove}
              className="p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </div>
        
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          <p className="text-white text-xs font-medium">
            {image.metadata?.width}×{image.metadata?.height} • {formatFileSize(image.metadata?.size || 0)}
          </p>
        </div>
      </div>
    </div>
  )
}