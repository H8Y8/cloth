'use client'

import { useState, useCallback, useRef } from 'react'
import { 
  PhotoIcon, 
  XMarkIcon, 
  ExclamationTriangleIcon,
  ArrowUpTrayIcon
} from '@heroicons/react/24/outline'
import { Button } from '../ui/button'
import { cn, formatFileSize, isValidImageFile, isValidImageSize, getImageDimensions } from '../../lib/utils'
import { useAppStore } from '../../stores/app-state'

interface TouchImageUploadProps {
  type: 'person' | 'product'
  className?: string
  maxSizeMB?: number
  acceptedFormats?: string[]
  onUpload?: (image: any) => void
  onError?: (error: string) => void
}

export function TouchImageUpload({
  type,
  className,
  maxSizeMB = 10,
  acceptedFormats = ['image/jpeg', 'image/png', 'image/webp'],
  onUpload,
  onError
}: TouchImageUploadProps) {
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const { 
    addUploadedImage, 
    setCurrentPersonImage, 
    setCurrentProductImage,
    currentPersonImage,
    currentProductImage
  } = useAppStore(
    (state) => ({
      addUploadedImage: state.addUploadedImage,
      setCurrentPersonImage: state.setCurrentPersonImage,
      setCurrentProductImage: state.setCurrentProductImage,
      currentPersonImage: state.currentPersonImage,
      currentProductImage: state.currentProductImage,
    })
  )

  const currentImage = type === 'person' ? currentPersonImage : currentProductImage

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

      onUpload?.(uploadedImage)

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '上傳失敗'
      setError(errorMessage)
      onError?.(errorMessage)
    } finally {
      setUploading(false)
    }
  }, [type, maxSizeMB, addUploadedImage, setCurrentPersonImage, setCurrentProductImage, onUpload, onError])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!uploading) {
      setDragActive(true)
    }
  }, [uploading])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (uploading) return
    
    const files = Array.from(e.dataTransfer.files)
    const imageFile = files.find(file => file.type.startsWith('image/'))
    
    if (imageFile) {
      processFile(imageFile)
    }
  }, [uploading, processFile])

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      processFile(file)
    }
    // Reset the input so the same file can be selected again
    event.target.value = ''
  }


  const handleFileUpload = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    if (uploading) return
    if (fileInputRef.current) {
      fileInputRef.current.removeAttribute('capture')
      fileInputRef.current.click()
    }
  }, [uploading])

  const clearError = () => setError(null)

  const removeImage = useCallback(() => {
    if (currentImage?.preview) {
      URL.revokeObjectURL(currentImage.preview)
    }
    
    if (type === 'person') {
      setCurrentPersonImage(null)
    } else {
      setCurrentProductImage(null)
    }
  }, [currentImage, type, setCurrentPersonImage, setCurrentProductImage])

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

  // If image is uploaded, show preview
  if (currentImage) {
    return (
      <div className={cn('w-full space-y-4', className)}>
        <div className="relative group">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100">
            <img
              src={currentImage.preview}
              alt={`${type} image`}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Remove button */}
          <Button
            type="button"
            variant="outline"
            size="md"
            className="absolute top-2 right-2 opacity-100 transition-all duration-200 touch-manipulation active:scale-95 shadow-lg hover:shadow-xl hover:scale-110 bg-black/80 border-2 border-black text-white hover:bg-black hover:border-black"
            style={{
              WebkitTapHighlightColor: 'transparent',
              WebkitUserSelect: 'none',
              userSelect: 'none'
            }}
            onClick={removeImage}
            onMouseDown={(e) => e.preventDefault()}
          >
            <XMarkIcon className="w-5 h-5" />
          </Button>
          
          {/* Image info badge */}
          <div className="absolute bottom-3 left-3">
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-black/50 text-white backdrop-blur-sm">
              <PhotoIcon className="w-3 h-3" />
              {currentImage.metadata.width}×{currentImage.metadata.height}
            </span>
          </div>
        </div>

        {/* Replace button removed */}
      </div>
    )
  }

  // Upload interface
  return (
    <div className={cn('w-full space-y-4', className)}>
      {/* Error banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearError}
              className="text-red-600 hover:text-red-700"
            >
              <XMarkIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Upload area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleFileUpload}
        className={cn(
          'relative border-2 border-dashed rounded-2xl p-8',
          'transition-all duration-200 cursor-pointer',
          'hover:border-blue-400 hover:bg-blue-50',
          
          // Default state
          dragActive
            ? 'border-blue-400 bg-blue-50'
            : error
            ? 'border-red-300 bg-red-50'
            : 'border-gray-300 bg-white',
          
          // Disabled state
          uploading && 'opacity-50 cursor-not-allowed'
        )}
        style={{
          WebkitTapHighlightColor: 'transparent',
          touchAction: 'auto'  // Allow normal scrolling
        }}
      >
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleFileSelect}
          multiple={false}
        />

        {/* Upload content */}
        <div className="text-center space-y-4">
          {uploading ? (
            <>
              <div className="animate-spin h-12 w-12 border-4 border-blue-500 border-t-transparent rounded-full mb-4 mx-auto" />
              <p className="text-sm text-gray-600">處理圖片中...</p>
            </>
          ) : (
            <>
              <div className={cn(
                'mb-4 p-4 rounded-full mx-auto w-fit',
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

              <div className="flex justify-center">
                <div className="flex items-center gap-2 text-blue-600 font-medium">
                  <ArrowUpTrayIcon className="h-5 w-5" />
                  點擊此區域選擇檔案
                </div>
              </div>

              <div className="mt-4 text-xs text-gray-400">
                支援 JPEG、PNG、WebP 格式，最大 {maxSizeMB}MB
              </div>
            </>
          )}
        </div>

        {/* Drag overlay */}
        {dragActive && (
          <div className="absolute inset-0 bg-blue-500/10 border-2 border-blue-400 rounded-2xl flex items-center justify-center">
            <div className="text-center">
              <ArrowUpTrayIcon className="w-12 h-12 text-blue-600 mx-auto mb-2" />
              <p className="text-lg font-medium text-blue-700">釋放圖片到這裡</p>
            </div>
          </div>
        )}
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
