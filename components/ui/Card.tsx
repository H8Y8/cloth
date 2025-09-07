'use client'

import { forwardRef, HTMLAttributes, ReactNode, useState, useRef, useEffect } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { Button } from './Button'
import { 
  Upload, Camera, Link as LinkIcon, Download, Share, Save, 
  Eye, EyeOff, RotateCcw, Trash2, Star, StarOff,
  CheckCircle, AlertCircle, Clock, Zap, Heart,
  ChevronRight, ChevronLeft, ArrowUpRight, Copy,
  Maximize2, Minimize2, MoreHorizontal
} from 'lucide-react'

// Card Base Variants
const cardVariants = cva([
  'relative rounded-xl overflow-hidden transition-all duration-300',
  'touch-manipulation select-none no-select',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
  'group', // Enable group hover states
], {
  variants: {
    variant: {
      default: [
        'bg-surface border border-border shadow-md',
        'hover:shadow-lg hover:border-neutral-300 hover:-translate-y-0.5',
        'dark:bg-neutral-800 dark:border-neutral-700',
        'dark:hover:border-neutral-600'
      ],
      glass: [
        'glass-card backdrop-blur-xl border border-glass-border',
        'hover:bg-glass-secondary hover:shadow-xl hover:-translate-y-0.5',
        'hover:border-glass-border/60',
        'transition-[background-color,box-shadow,transform,backdrop-filter] duration-300'
      ],
      elevated: [
        'bg-surface border border-border shadow-lg',
        'hover:shadow-xl hover:-translate-y-1',
        'dark:bg-neutral-800 dark:border-neutral-700'
      ],
      flat: [
        'bg-surface border-0',
        'hover:bg-neutral-50',
        'dark:bg-neutral-800 dark:hover:bg-neutral-750'
      ],
      interactive: [
        'bg-surface border border-border shadow-md cursor-pointer',
        'hover:shadow-lg hover:border-primary-300 hover:-translate-y-0.5',
        'active:translate-y-0 active:shadow-md',
        'dark:bg-neutral-800 dark:border-neutral-700',
        'dark:hover:border-primary-400'
      ],
      result: [
        'glass-card backdrop-blur-xl border-2 border-success-300/50',
        'shadow-xl shadow-success-100/20',
        'hover:border-success-400/60 hover:shadow-2xl hover:-translate-y-0.5',
        'dark:border-success-400/30 dark:shadow-success-900/10'
      ],
      upload: [
        'border-2 border-dashed border-neutral-300',
        'bg-neutral-50/50 hover:bg-neutral-100/80',
        'hover:border-primary-400 hover:-translate-y-0.5',
        'focus:border-primary-500 focus:ring-2 focus:ring-primary-200',
        'dark:border-neutral-600 dark:bg-neutral-800/50',
        'dark:hover:bg-neutral-700/80 dark:hover:border-primary-400'
      ],
      error: [
        'border border-danger-200 bg-danger-50/50',
        'hover:border-danger-300 hover:bg-danger-100/50',
        'dark:border-danger-800/50 dark:bg-danger-950/30'
      ],
      success: [
        'border border-success-200 bg-success-50/50',
        'hover:border-success-300 hover:bg-success-100/50',
        'dark:border-success-800/50 dark:bg-success-950/30'
      ]
    },
    size: {
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
      xl: 'p-10',
      none: 'p-0'
    },
    rounded: {
      sm: 'rounded-lg',
      md: 'rounded-xl',
      lg: 'rounded-2xl',
      full: 'rounded-3xl',
      none: 'rounded-none'
    }
  },
  defaultVariants: {
    variant: 'default',
    size: 'md',
    rounded: 'md'
  }
})

// Card Component Props
export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  /** Enable hover lift effect */
  hoverable?: boolean
  /** Loading state with shimmer effect */
  loading?: boolean
  /** Interactive click handler */
  interactive?: boolean
  /** Custom aspect ratio */
  aspectRatio?: 'square' | 'video' | 'photo' | 'portrait' | 'card' | string
}

// Base Card Component
const Card = forwardRef<HTMLDivElement, CardProps>(({
  className,
  variant,
  size,
  rounded,
  hoverable = false,
  loading = false,
  interactive = false,
  aspectRatio,
  children,
  onClick,
  ...props
}, ref) => {
  const isInteractive = interactive || !!onClick

  return (
    <div
      ref={ref}
      className={cn(
        cardVariants({ variant: isInteractive ? 'interactive' : variant, size, rounded }),
        hoverable && 'hover:-translate-y-0.5 hover:shadow-lg',
        loading && 'pwa-loading animate-pulse',
        aspectRatio && `aspect-${aspectRatio}`,
        isInteractive && 'cursor-pointer',
        className
      )}
      onClick={onClick}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      {...props}
    >
      {children}
    </div>
  )
})
Card.displayName = 'Card'

// Card Header Component
export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  badge?: ReactNode
}

const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(({
  className,
  title,
  subtitle,
  action,
  badge,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex items-start justify-between gap-4 pb-4',
      'border-b border-border/60 mb-4',
      className
    )}
    {...props}
  >
    <div className="flex-1 min-w-0">
      {(title || subtitle) && (
        <div className="space-y-1">
          {title && (
            <h3 className="font-semibold text-lg text-foreground truncate">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-sm text-muted-foreground truncate">
              {subtitle}
            </p>
          )}
        </div>
      )}
      {children}
    </div>
    
    <div className="flex items-center gap-2 flex-shrink-0">
      {badge}
      {action}
    </div>
  </div>
))
CardHeader.displayName = 'CardHeader'

// Card Content Component
const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(({
  className,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cn('flex-1', className)}
    {...props}
  />
))
CardContent.displayName = 'CardContent'

// Card Footer Component
export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Show divider line above footer */
  divided?: boolean
}

const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(({
  className,
  divided = false,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cn(
      'pt-4 mt-auto',
      divided && 'border-t border-border/60',
      className
    )}
    {...props}
  />
))
CardFooter.displayName = 'CardFooter'

// Image Card Component - Upload placeholder, preview, error states
export interface ImageCardProps extends Omit<CardProps, 'children'> {
  /** Image source URL */
  src?: string
  /** Image alt text */
  alt?: string
  /** Placeholder content when no image */
  placeholder?: ReactNode
  /** Error state content */
  error?: string | ReactNode
  /** Upload handler */
  onUpload?: (files: FileList) => void
  /** Camera capture handler */
  onCamera?: () => void
  /** Remove image handler */
  onRemove?: () => void
  /** Loading state for image processing */
  processing?: boolean
  /** Image metadata */
  metadata?: {
    size?: string
    dimensions?: string
    quality?: 'excellent' | 'good' | 'fair' | 'poor'
  }
}

const ImageCard = forwardRef<HTMLDivElement, ImageCardProps>(({
  className,
  src,
  alt = 'Uploaded image',
  placeholder,
  error,
  onUpload,
  onCamera,
  onRemove,
  processing = false,
  metadata,
  ...props
}, ref) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0] && onUpload) {
      onUpload(e.dataTransfer.files)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && onUpload) {
      onUpload(e.target.files)
    }
  }

  const qualityColors = {
    excellent: 'text-success-600 bg-success-50 border-success-200',
    good: 'text-info-600 bg-info-50 border-info-200',
    fair: 'text-warning-600 bg-warning-50 border-warning-200',
    poor: 'text-danger-600 bg-danger-50 border-danger-200'
  }

  return (
    <Card
      ref={ref}
      variant={error ? 'error' : src ? 'default' : 'upload'}
      className={cn(
        'min-h-[300px] flex flex-col',
        dragActive && 'border-primary-500 bg-primary-50/50',
        className
      )}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      {...props}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />
      
      {/* Image Display */}
      {src && !error && (
        <div className="relative flex-1 group">
          <div className="relative w-full h-full min-h-[200px] bg-neutral-100 rounded-lg overflow-hidden">
            <img
              src={src}
              alt={alt}
              className={cn(
                'w-full h-full object-cover transition-all duration-300',
                processing && 'blur-sm opacity-50'
              )}
            />
            
            {/* Processing Overlay */}
            {processing && (
              <div className="absolute inset-0 bg-glass-primary backdrop-blur-sm flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Processing image...</p>
                </div>
              </div>
            )}

            {/* Hover Actions */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
              {onRemove && (
                <Button
                  variant="glass"
                  size="icon-md"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemove()
                  }}
                  tooltip="Remove image"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="glass"
                size="icon-md"
                onClick={(e) => {
                  e.stopPropagation()
                  window.open(src, '_blank')
                }}
                tooltip="View full size"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Image Metadata */}
          {metadata && (
            <div className="absolute bottom-2 left-2 right-2">
              <div className="glass-card p-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {metadata.size && (
                    <span className="text-muted-foreground">{metadata.size}</span>
                  )}
                  {metadata.dimensions && (
                    <span className="text-muted-foreground">{metadata.dimensions}</span>
                  )}
                </div>
                {metadata.quality && (
                  <span className={cn(
                    'px-2 py-1 rounded-md border text-xs font-medium',
                    qualityColors[metadata.quality]
                  )}>
                    {metadata.quality}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          <AlertCircle className="h-12 w-12 text-danger-500 mb-4" />
          <h3 className="font-medium text-foreground mb-2">Upload Failed</h3>
          <div className="text-sm text-muted-foreground mb-4">
            {typeof error === 'string' ? error : error}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            tryOnVariant="upload"
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Upload State */}
      {!src && !error && (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          {placeholder || (
            <>
              <div className="mb-4">
                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <h3 className="font-medium text-foreground mb-2">Upload Photo</h3>
                <p className="text-sm text-muted-foreground">
                  Drag and drop your photo here, or click to select
                </p>
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  tryOnVariant="upload"
                >
                  Choose File
                </Button>
                {onCamera && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onCamera}
                    tryOnVariant="camera"
                  >
                    Camera
                  </Button>
                )}
              </div>
              
              <p className="text-xs text-muted-foreground mt-4">
                Supports JPG, PNG, WebP up to 10MB
              </p>
            </>
          )}
        </div>
      )}
    </Card>
  )
})
ImageCard.displayName = 'ImageCard'

// Result Card Component - Before/after display with confidence/fit indicators
export interface ResultCardProps extends Omit<CardProps, 'children'> {
  /** Before image URL */
  beforeImage?: string
  /** After image URL (try-on result) */
  afterImage?: string
  /** Confidence score (0-1) */
  confidence?: number
  /** Fit quality score (0-1) */
  fitScore?: number
  /** Processing time in milliseconds */
  processingTime?: number
  /** Cost of generation */
  cost?: number
  /** Share handler */
  onShare?: () => void
  /** Save handler */
  onSave?: () => void
  /** Download handler */
  onDownload?: () => void
  /** Retry handler */
  onRetry?: () => void
  /** Enable comparison slider */
  enableComparison?: boolean
  /** Show quality metrics */
  showMetrics?: boolean
}

const ResultCard = forwardRef<HTMLDivElement, ResultCardProps>(({
  className,
  beforeImage,
  afterImage,
  confidence,
  fitScore,
  processingTime,
  cost,
  onShare,
  onSave,
  onDownload,
  onRetry,
  enableComparison = true,
  showMetrics = true,
  ...props
}, ref) => {
  const [isComparing, setIsComparing] = useState(false)
  const [sliderPosition, setSliderPosition] = useState(50)

  const formatScore = (score?: number) => {
    if (score === undefined) return 'N/A'
    return `${Math.round(score * 100)}%`
  }

  const getScoreColor = (score?: number) => {
    if (!score) return 'text-muted-foreground'
    if (score >= 0.8) return 'text-success-600'
    if (score >= 0.6) return 'text-info-600'
    if (score >= 0.4) return 'text-warning-600'
    return 'text-danger-600'
  }

  return (
    <Card
      ref={ref}
      variant="result"
      className={cn('overflow-hidden', className)}
      {...props}
    >
      <CardHeader
        title="Virtual Try-On Result"
        badge={
          showMetrics && confidence && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Confidence:</span>
              <span className={cn('font-medium', getScoreColor(confidence))}>
                {formatScore(confidence)}
              </span>
            </div>
          )
        }
        action={
          <div className="flex items-center gap-1">
            {enableComparison && beforeImage && afterImage && (
              <Button
                variant={isComparing ? 'primary' : 'ghost'}
                size="icon-sm"
                onClick={() => setIsComparing(!isComparing)}
                tooltip={isComparing ? 'Exit comparison' : 'Compare images'}
              >
                {isComparing ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              tooltip="More options"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <CardContent>
        {/* Image Display Area */}
        <div className="relative aspect-square bg-neutral-100 rounded-lg overflow-hidden mb-4">
          {/* Comparison View */}
          {isComparing && beforeImage && afterImage ? (
            <div className="relative w-full h-full">
              {/* Before Image */}
              <div className="absolute inset-0">
                <img
                  src={beforeImage}
                  alt="Original photo"
                  className="w-full h-full object-cover"
                />
              </div>
              
              {/* After Image with Clip Path */}
              <div 
                className="absolute inset-0 transition-all duration-200"
                style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
              >
                <img
                  src={afterImage}
                  alt="Try-on result"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Slider Control */}
              <div className="absolute inset-y-0 flex items-center pointer-events-none"
                   style={{ left: `${sliderPosition}%` }}>
                <div className="w-0.5 h-full bg-white shadow-lg" />
                <div className="absolute -translate-x-1/2 bg-white rounded-full p-2 shadow-lg pointer-events-auto cursor-col-resize">
                  <ChevronLeft className="h-3 w-3 text-neutral-600" />
                  <ChevronRight className="h-3 w-3 text-neutral-600 -ml-1" />
                </div>
              </div>

              {/* Touch/Mouse Handler */}
              <div
                className="absolute inset-0 cursor-col-resize"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect()
                  const x = e.clientX - rect.left
                  const percentage = (x / rect.width) * 100
                  setSliderPosition(Math.max(0, Math.min(100, percentage)))
                }}
              />

              {/* Labels */}
              <div className="absolute bottom-2 left-2">
                <span className="text-xs bg-black/70 text-white px-2 py-1 rounded">
                  Original
                </span>
              </div>
              <div className="absolute bottom-2 right-2">
                <span className="text-xs bg-black/70 text-white px-2 py-1 rounded">
                  Try-On Result
                </span>
              </div>
            </div>
          ) : (
            /* Single Image View */
            afterImage ? (
              <img
                src={afterImage}
                alt="Try-on result"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Generating result...</p>
                </div>
              </div>
            )
          )}
        </div>

        {/* Quality Metrics */}
        {showMetrics && (confidence || fitScore) && (
          <div className="grid grid-cols-2 gap-4 mb-4">
            {confidence && (
              <div className="text-center p-3 bg-neutral-50 rounded-lg dark:bg-neutral-800/50">
                <div className={cn('text-lg font-semibold', getScoreColor(confidence))}>
                  {formatScore(confidence)}
                </div>
                <div className="text-xs text-muted-foreground">Face Match</div>
              </div>
            )}
            {fitScore && (
              <div className="text-center p-3 bg-neutral-50 rounded-lg dark:bg-neutral-800/50">
                <div className={cn('text-lg font-semibold', getScoreColor(fitScore))}>
                  {formatScore(fitScore)}
                </div>
                <div className="text-xs text-muted-foreground">Fit Quality</div>
              </div>
            )}
          </div>
        )}

        {/* Processing Info */}
        {(processingTime || cost) && (
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
            {processingTime && (
              <div className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                <span>{(processingTime / 1000).toFixed(1)}s</span>
              </div>
            )}
            {cost && (
              <div className="flex items-center gap-1">
                <span>${cost.toFixed(3)}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter divided>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {onShare && (
              <Button variant="outline" size="sm" onClick={onShare} tryOnVariant="share">
                Share
              </Button>
            )}
            {onSave && (
              <Button variant="outline" size="sm" onClick={onSave} tryOnVariant="save">
                Save
              </Button>
            )}
            {onDownload && (
              <Button variant="outline" size="sm" onClick={onDownload} tryOnVariant="download">
                Download
              </Button>
            )}
          </div>
          {onRetry && (
            <Button variant="ghost" size="sm" onClick={onRetry} tryOnVariant="retry">
              Try Again
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  )
})
ResultCard.displayName = 'ResultCard'

// Product Card Component - Auto-parsed product info
export interface ProductCardProps extends Omit<CardProps, 'children'> {
  /** Product image URL */
  image?: string
  /** Product name */
  name?: string
  /** Product price */
  price?: string
  /** Original price (for discounts) */
  originalPrice?: string
  /** Product brand */
  brand?: string
  /** Product URL */
  url?: string
  /** Available sizes */
  sizes?: string[]
  /** Product color */
  color?: string
  /** Product rating */
  rating?: number
  /** Number of reviews */
  reviewCount?: number
  /** In stock status */
  inStock?: boolean
  /** Sale badge */
  onSale?: boolean
  /** Import handler for URL-based products */
  onImport?: () => void
  /** Try-on handler */
  onTryOn?: () => void
  /** Favorite toggle handler */
  onToggleFavorite?: (isFavorite: boolean) => void
  /** Is favorited */
  isFavorited?: boolean
}

const ProductCard = forwardRef<HTMLDivElement, ProductCardProps>(({
  className,
  image,
  name,
  price,
  originalPrice,
  brand,
  url,
  sizes,
  color,
  rating,
  reviewCount,
  inStock = true,
  onSale = false,
  onImport,
  onTryOn,
  onToggleFavorite,
  isFavorited = false,
  ...props
}, ref) => {
  return (
    <Card
      ref={ref}
      variant="glass"
      hoverable
      className={cn('h-full flex flex-col', className)}
      {...props}
    >
      {/* Product Image */}
      <div className="relative aspect-square bg-neutral-100 rounded-lg overflow-hidden mb-4">
        {image ? (
          <img
            src={image}
            alt={name || 'Product image'}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Upload className="h-12 w-12 text-muted-foreground" />
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {onSale && (
            <span className="bg-danger-500 text-white text-xs font-medium px-2 py-1 rounded">
              Sale
            </span>
          )}
          {!inStock && (
            <span className="bg-neutral-800 text-white text-xs font-medium px-2 py-1 rounded">
              Out of Stock
            </span>
          )}
        </div>

        {/* Favorite Button */}
        {onToggleFavorite && (
          <Button
            variant="glass"
            size="icon-sm"
            className="absolute top-2 right-2"
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite(!isFavorited)
            }}
          >
            {isFavorited ? (
              <Heart className="h-4 w-4 text-danger-500 fill-current" />
            ) : (
              <Heart className="h-4 w-4" />
            )}
          </Button>
        )}

        {/* Hover Actions */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
          {onTryOn && (
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onTryOn()
              }}
              tryOnVariant="generate"
            >
              Try On
            </Button>
          )}
          {url && (
            <Button
              variant="glass"
              size="icon-md"
              onClick={(e) => {
                e.stopPropagation()
                window.open(url, '_blank')
              }}
              tooltip="View product"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <CardContent className="flex-1">
        {/* Brand */}
        {brand && (
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
            {brand}
          </p>
        )}

        {/* Name */}
        <h3 className="font-semibold text-foreground mb-2 line-clamp-2">
          {name || 'Untitled Product'}
        </h3>

        {/* Price */}
        {price && (
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg font-bold text-foreground">
              {price}
            </span>
            {originalPrice && (
              <span className="text-sm text-muted-foreground line-through">
                {originalPrice}
              </span>
            )}
          </div>
        )}

        {/* Rating */}
        {rating && (
          <div className="flex items-center gap-1 mb-3">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={cn(
                    'h-3 w-3',
                    star <= rating 
                      ? 'text-warning-500 fill-current' 
                      : 'text-neutral-300'
                  )}
                />
              ))}
            </div>
            {reviewCount && (
              <span className="text-xs text-muted-foreground">
                ({reviewCount})
              </span>
            )}
          </div>
        )}

        {/* Color & Size */}
        {(color || sizes) && (
          <div className="space-y-2">
            {color && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">Color:</span>
                <span className="font-medium">{color}</span>
              </div>
            )}
            {sizes && sizes.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">Sizes:</span>
                <div className="flex gap-1">
                  {sizes.slice(0, 3).map((size) => (
                    <span
                      key={size}
                      className="px-1.5 py-0.5 bg-neutral-100 rounded text-xs font-medium dark:bg-neutral-800"
                    >
                      {size}
                    </span>
                  ))}
                  {sizes.length > 3 && (
                    <span className="text-muted-foreground">+{sizes.length - 3}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter>
        <div className="flex gap-2 w-full">
          {onTryOn ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onTryOn}
              disabled={!inStock}
              className="flex-1"
              tryOnVariant="generate"
            >
              Try This On
            </Button>
          ) : onImport ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onImport}
              className="flex-1"
              tryOnVariant="import"
            >
              Import Product
            </Button>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  )
})
ProductCard.displayName = 'ProductCard'

// Collection Card Component - Saved outfits, batch operations
export interface CollectionCardProps extends Omit<CardProps, 'children'> {
  /** Collection name */
  name: string
  /** Collection description */
  description?: string
  /** Preview images (up to 4) */
  previewImages?: string[]
  /** Number of items in collection */
  itemCount?: number
  /** Last updated timestamp */
  lastUpdated?: Date
  /** Collection visibility */
  isPublic?: boolean
  /** View handler */
  onView?: () => void
  /** Share handler */
  onShare?: () => void
  /** Delete handler */
  onDelete?: () => void
  /** Edit handler */
  onEdit?: () => void
}

const CollectionCard = forwardRef<HTMLDivElement, CollectionCardProps>(({
  className,
  name,
  description,
  previewImages = [],
  itemCount = 0,
  lastUpdated,
  isPublic = false,
  onView,
  onShare,
  onDelete,
  onEdit,
  ...props
}, ref) => {
  return (
    <Card
      ref={ref}
      variant="glass"
      hoverable
      interactive
      onClick={onView}
      className={cn('h-full flex flex-col', className)}
      {...props}
    >
      {/* Preview Images Grid */}
      <div className="relative aspect-video bg-neutral-100 rounded-lg overflow-hidden mb-4">
        {previewImages.length > 0 ? (
          <div className="grid grid-cols-2 grid-rows-2 gap-0.5 h-full">
            {previewImages.slice(0, 4).map((image, index) => (
              <div
                key={index}
                className={cn(
                  'bg-neutral-200 overflow-hidden',
                  index === 0 && previewImages.length === 1 && 'col-span-2 row-span-2',
                  index === 0 && previewImages.length === 2 && 'row-span-2',
                  index === 1 && previewImages.length === 2 && 'row-span-2',
                  index === 0 && previewImages.length === 3 && 'row-span-2'
                )}
              >
                <img
                  src={image}
                  alt={`Preview ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Save className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Empty Collection</p>
            </div>
          </div>
        )}

        {/* Collection Stats */}
        <div className="absolute bottom-2 left-2 right-2">
          <div className="glass-card p-2 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium">{itemCount} items</span>
              {isPublic && (
                <span className="text-muted-foreground">Public</span>
              )}
            </div>
            {lastUpdated && (
              <span className="text-muted-foreground">
                {lastUpdated.toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>

      <CardContent className="flex-1">
        <h3 className="font-semibold text-foreground mb-2 line-clamp-1">
          {name}
        </h3>
        {description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {description}
          </p>
        )}
      </CardContent>

      <CardFooter>
        <div className="flex items-center justify-between w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              onView?.()
            }}
          >
            View
          </Button>
          <div className="flex gap-1">
            {onShare && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onShare()
                }}
                tooltip="Share collection"
              >
                <Share className="h-4 w-4" />
              </Button>
            )}
            {onEdit && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit()
                }}
                tooltip="Edit collection"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardFooter>
    </Card>
  )
})
CollectionCard.displayName = 'CollectionCard'

// Processing Card Component - Live status, progress tracking
export interface ProcessingCardProps extends Omit<CardProps, 'children'> {
  /** Current processing step */
  currentStep: string
  /** All processing steps */
  steps: readonly string[]
  /** Progress percentage (0-100) */
  progress?: number
  /** Estimated time remaining in milliseconds */
  estimatedTime?: number
  /** Current processing message */
  message?: string
  /** Cancel handler */
  onCancel?: () => void
  /** Show detailed progress */
  showDetails?: boolean
}

const ProcessingCard = forwardRef<HTMLDivElement, ProcessingCardProps>(({
  className,
  currentStep,
  steps,
  progress,
  estimatedTime,
  message,
  onCancel,
  showDetails = false,
  ...props
}, ref) => {
  const currentStepIndex = steps.indexOf(currentStep)
  const calculatedProgress = progress ?? Math.round((currentStepIndex / (steps.length - 1)) * 100)

  const formatTimeRemaining = (ms?: number) => {
    if (!ms) return 'Calculating...'
    const seconds = Math.ceil(ms / 1000)
    if (seconds < 60) return `${seconds}s remaining`
    const minutes = Math.ceil(seconds / 60)
    return `${minutes}m remaining`
  }

  return (
    <Card
      ref={ref}
      variant="glass"
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      <CardContent className="text-center py-8">
        {/* Processing Animation */}
        <div className="relative w-16 h-16 mx-auto mb-6">
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
          <div className="absolute inset-2 flex items-center justify-center">
            <Zap className="h-6 w-6 text-primary-500 animate-pulse" />
          </div>
        </div>

        {/* Current Step */}
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {message || currentStep}
        </h3>

        {/* Progress Bar */}
        <div className="w-full bg-neutral-200 rounded-full h-2 mb-4 overflow-hidden dark:bg-neutral-800">
          <div 
            className="bg-primary-500 h-2 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, calculatedProgress))}%` }}
          />
        </div>

        {/* Progress Text */}
        <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
          <span>{calculatedProgress}% complete</span>
          <span>{formatTimeRemaining(estimatedTime)}</span>
        </div>

        {/* Detailed Steps */}
        {showDetails && (
          <div className="space-y-2 mb-6">
            {steps.map((step, index) => {
              const isCompleted = index < currentStepIndex
              const isCurrent = index === currentStepIndex
              const isPending = index > currentStepIndex
              
              return (
                <div
                  key={step}
                  className={cn(
                    'flex items-center gap-3 text-sm py-2 px-3 rounded-lg',
                    isCompleted && 'bg-success-50 text-success-700 dark:bg-success-950 dark:text-success-300',
                    isCurrent && 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300',
                    isPending && 'text-muted-foreground'
                  )}
                >
                  <div className={cn(
                    'w-4 h-4 rounded-full flex items-center justify-center',
                    isCompleted && 'bg-success-500',
                    isCurrent && 'bg-primary-500',
                    isPending && 'bg-neutral-300 dark:bg-neutral-600'
                  )}>
                    {isCompleted ? (
                      <CheckCircle className="h-3 w-3 text-white" />
                    ) : isCurrent ? (
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    ) : (
                      <div className="w-2 h-2 bg-white/50 rounded-full" />
                    )}
                  </div>
                  <span className={cn(
                    isCurrent && 'font-medium'
                  )}>
                    {step}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {/* Cancel Button */}
        {onCancel && (
          <Button
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="mt-4"
          >
            Cancel
          </Button>
        )}
      </CardContent>

      {/* Animated Background */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <div className="w-full h-full bg-gradient-to-r from-primary-500 to-secondary-500 animate-pulse" />
      </div>
    </Card>
  )
})
ProcessingCard.displayName = 'ProcessingCard'

// Export all components
export {
  Card,
  CardHeader,
  CardContent,  
  CardFooter,
  ImageCard,
  ResultCard,
  ProductCard,
  CollectionCard,
  ProcessingCard,
  cardVariants
}

// Export types
export type {
  CardProps,
  CardHeaderProps,
  CardFooterProps,
  ImageCardProps,
  ResultCardProps,
  ProductCardProps,
  CollectionCardProps,
  ProcessingCardProps
}