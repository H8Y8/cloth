'use client'

import { forwardRef, useState, useRef, useEffect } from 'react'
import { cn } from '../../lib/utils'
import { useImageGestures, ImageGestureOptions } from '../../hooks/useImageGestures'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { LoadingSpinner } from './loading-spinner'

export interface TouchImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError'> {
  // Gesture options
  enableZoom?: boolean
  enablePan?: boolean
  enableRotation?: boolean
  minScale?: number
  maxScale?: number
  
  // Container styling
  containerClassName?: string
  
  // Event handlers
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void
  onError?: (event: React.SyntheticEvent<HTMLImageElement>) => void
  onTransformChange?: (transform: { scale: number; translateX: number; translateY: number; rotation: number }) => void
  onDoubleTap?: () => void
  
  // Loading state
  showLoader?: boolean
  loaderComponent?: React.ReactNode
  
  // Accessibility
  alt: string
}

export const TouchImage = forwardRef<HTMLImageElement, TouchImageProps>(
  ({
    src,
    alt,
    className,
    containerClassName,
    enableZoom = true,
    enablePan = true,
    enableRotation = false,
    minScale = 0.5,
    maxScale = 3.0,
    onLoad,
    onError,
    onTransformChange,
    onDoubleTap,
    showLoader = true,
    loaderComponent,
    style,
    ...props
  }, ref) => {
    const [isLoading, setIsLoading] = useState(true)
    const [hasError, setHasError] = useState(false)
    const imageElementRef = useRef<HTMLImageElement>(null)
    const { isIOSSafari, withSafeArea } = useIOSSafari()

    const gestureOptions: ImageGestureOptions = {
      minScale: enableZoom ? minScale : 1,
      maxScale: enableZoom ? maxScale : 1,
      enableRotation,
      enablePan: enableZoom ? enablePan : false,
      onTransformChange,
      onDoubleTap,
    }

    const {
      transformStyle,
      gestureState,
      touchHandlers,
      resetTransform,
      setContainerRef,
      setImageRef,
    } = useImageGestures(gestureOptions)

    const handleImageLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
      setIsLoading(false)
      setHasError(false)
      onLoad?.(event)
    }

    const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
      setIsLoading(false)
      setHasError(true)
      onError?.(event)
    }

    // Setup refs
    useEffect(() => {
      if (imageElementRef.current) {
        setImageRef(imageElementRef.current)
        
        if (typeof ref === 'function') {
          ref(imageElementRef.current)
        } else if (ref) {
          ref.current = imageElementRef.current
        }
      }
    }, [ref, setImageRef])

    const renderLoader = () => {
      if (loaderComponent) {
        return loaderComponent
      }
      
      return (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <LoadingSpinner size="lg" />
        </div>
      )
    }

    const renderError = () => (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100 text-gray-500">
        <div className="text-4xl mb-2">🖼️</div>
        <p className="text-sm">Failed to load image</p>
      </div>
    )

    return (
      <div
        ref={setContainerRef}
        className={cn(
          'relative overflow-hidden bg-gray-50 touch-none',
          'select-none -webkit-user-select-none',
          containerClassName
        )}
        style={{
          touchAction: enableZoom || enablePan ? 'none' : 'auto',
        }}
      >
        {/* Loading state */}
        {isLoading && showLoader && renderLoader()}
        
        {/* Error state */}
        {hasError && renderError()}
        
        {/* Image */}
        <img
          ref={imageElementRef}
          src={src}
          alt={alt}
          className={cn(
            'block w-full h-full object-contain transition-transform',
            gestureState.isGesturing ? 'duration-0' : 'duration-200',
            isLoading && 'opacity-0',
            hasError && 'hidden',
            className
          )}
          style={{
            transform: transformStyle,
            transformOrigin: 'center',
            ...style,
          }}
          onLoad={handleImageLoad}
          onError={handleImageError}
          draggable={false}
          {...props}
        />
        
        {/* Reset button for zoomed images */}
        {enableZoom && gestureState.scale > 1.1 && !gestureState.isGesturing && (
          <button
            onClick={() => resetTransform()}
            className={cn(
              'absolute top-4 right-4 z-10',
              'px-3 py-2 bg-black/80 text-white text-sm rounded-lg',
              'hover:bg-black/90 active:bg-black transition-colors',
              'touch-manipulation min-h-[44px]',
              withSafeArea('', 'top'),
              withSafeArea('', 'right')
            )}
            aria-label="Reset zoom"
          >
            Reset
          </button>
        )}
        
        {/* Gesture indicators */}
        {enableZoom && (
          <div 
            className={cn(
              'absolute bottom-4 left-4 z-10',
              'px-2 py-1 bg-black/60 text-white text-xs rounded',
              'transition-opacity pointer-events-none',
              gestureState.scale > 1.1 ? 'opacity-100' : 'opacity-0',
              withSafeArea('', 'bottom'),
              withSafeArea('', 'left')
            )}
          >
            {Math.round(gestureState.scale * 100)}%
          </div>
        )}
      </div>
    )
  }
)

TouchImage.displayName = 'TouchImage'

// Image viewer component with full-screen capability
export interface ImageViewerProps extends TouchImageProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
}

export const ImageViewer = ({
  isOpen,
  onClose,
  title,
  description,
  src,
  alt,
  ...imageProps
}: ImageViewerProps) => {
  const { isIOSSafari, withSafeArea, getViewportHeightCSS } = useIOSSafari()

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      
      // Prevent iOS Safari bounce
      if (isIOSSafari) {
        document.body.style.position = 'fixed'
        document.body.style.width = '100%'
        document.body.style.height = getViewportHeightCSS()
      }
    } else {
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.width = ''
      document.body.style.height = ''
    }

    return () => {
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.width = ''
      document.body.style.height = ''
    }
  }, [isOpen, isIOSSafari, getViewportHeightCSS])

  if (!isOpen) return null

  return (
    <div 
      className={cn(
        'fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm',
        'flex flex-col touch-manipulation'
      )}
      style={{
        height: getViewportHeightCSS(),
        paddingTop: withSafeArea('0px', 'top'),
        paddingBottom: withSafeArea('0px', 'bottom'),
      }}
    >
      {/* Header */}
      <div className={cn(
        'flex items-center justify-between p-4 text-white',
        withSafeArea('', 'top'),
        withSafeArea('', 'left'),
        withSafeArea('', 'right')
      )}>
        <div className="flex-1 min-w-0">
          {title && (
            <h2 className="text-lg font-semibold truncate">{title}</h2>
          )}
          {description && (
            <p className="text-sm text-gray-300 truncate">{description}</p>
          )}
        </div>
        
        <button
          onClick={onClose}
          className={cn(
            'ml-4 p-2 rounded-full bg-white/20 hover:bg-white/30',
            'transition-colors touch-manipulation min-h-[44px] min-w-[44px]'
          )}
          aria-label="Close image viewer"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Image container */}
      <div className="flex-1 min-h-0">
        <TouchImage
          src={src}
          alt={alt}
          containerClassName="w-full h-full"
          className="max-w-none max-h-none"
          enableZoom={true}
          enablePan={true}
          minScale={0.1}
          maxScale={5.0}
          {...imageProps}
        />
      </div>
    </div>
  )
}