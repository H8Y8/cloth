'use client'

import { ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

// Skeleton Variants System
const skeletonVariants = cva(
  [
    // Base skeleton styles with shimmer
    'relative overflow-hidden',
    'bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200',
    'dark:from-neutral-800 dark:via-neutral-700 dark:to-neutral-800',
    'animate-shimmer bg-[length:200%_100%]',
    // iOS optimizations
    'transform-gpu backface-visibility-hidden',
  ],
  {
    variants: {
      variant: {
        default: 'rounded-md',
        card: 'rounded-xl',
        circle: 'rounded-full',
        text: 'rounded-sm',
        button: 'rounded-lg',
        image: 'rounded-lg',
      },
      size: {
        sm: 'h-4',
        md: 'h-5',
        lg: 'h-6',
        xl: 'h-8',
        '2xl': 'h-10',
        auto: 'h-auto',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

// Base Skeleton Component
export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {
  /** Custom width */
  width?: string | number
  /** Custom height */
  height?: string | number
  /** Animate in with delay */
  delay?: number
  /** Show pulsing animation instead of shimmer */
  pulse?: boolean
}

export function Skeleton({ 
  className, 
  variant, 
  size, 
  width, 
  height, 
  delay = 0,
  pulse = false,
  style,
  ...props 
}: SkeletonProps) {
  return (
    <div
      className={cn(
        skeletonVariants({ variant, size }),
        pulse && 'animate-pulse-gentle bg-neutral-200 dark:bg-neutral-700',
        className
      )}
      style={{
        width: width,
        height: height,
        animationDelay: `${delay}ms`,
        ...style,
      }}
      {...props}
    />
  )
}

// Text Skeleton - for text content with realistic proportions
export interface TextSkeletonProps {
  /** Number of lines */
  lines?: number
  /** Line spacing */
  spacing?: 'tight' | 'normal' | 'relaxed'
  /** Width of last line (percentage) */
  lastLineWidth?: number
  /** Text size variant */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  /** Custom className */
  className?: string
}

export function TextSkeleton({
  lines = 3,
  spacing = 'normal',
  lastLineWidth = 75,
  size = 'md',
  className,
}: TextSkeletonProps) {
  const spacingClasses = {
    tight: 'gap-2',
    normal: 'gap-3', 
    relaxed: 'gap-4',
  }

  const sizeClasses = {
    xs: 'h-3',
    sm: 'h-4',
    md: 'h-4',
    lg: 'h-5',
    xl: 'h-6',
  }

  return (
    <div className={cn('space-y-2', spacingClasses[spacing], className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          variant="text"
          className={cn(
            sizeClasses[size],
            i === lines - 1 ? `w-[${lastLineWidth}%]` : 'w-full'
          )}
          delay={i * 100}
        />
      ))}
    </div>
  )
}

// Card Skeleton - for card layouts with image and content
export interface CardSkeletonProps {
  /** Show image skeleton */
  showImage?: boolean
  /** Image aspect ratio */
  imageAspect?: 'square' | 'video' | 'portrait'
  /** Show avatar */
  showAvatar?: boolean
  /** Number of text lines */
  textLines?: number
  /** Show action buttons */
  showActions?: boolean
  /** Card variant */
  variant?: 'default' | 'elevated' | 'ghost'
  /** Custom className */
  className?: string
}

export function CardSkeleton({
  showImage = true,
  imageAspect = 'square',
  showAvatar = false,
  textLines = 3,
  showActions = false,
  variant = 'default',
  className,
}: CardSkeletonProps) {
  const aspectRatioClasses = {
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
  }

  const variantClasses = {
    default: 'border border-border/50',
    elevated: 'border border-border/50 shadow-md',
    ghost: '',
  }

  return (
    <div className={cn(
      'glass-card rounded-xl p-4 space-y-4',
      variantClasses[variant],
      className
    )}>
      {/* Image */}
      {showImage && (
        <Skeleton 
          variant="image" 
          className={cn('w-full', aspectRatioClasses[imageAspect])}
        />
      )}

      <div className="space-y-3">
        {/* Avatar & Title */}
        <div className="flex items-center gap-3">
          {showAvatar && (
            <Skeleton variant="circle" className="h-10 w-10" />
          )}
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" className="h-5 w-3/4" />
            <Skeleton variant="text" size="sm" className="h-4 w-1/2" />
          </div>
        </div>

        {/* Content Text */}
        <TextSkeleton lines={textLines} size="sm" />

        {/* Actions */}
        {showActions && (
          <div className="flex gap-2 pt-2">
            <Skeleton variant="button" className="h-9 w-20" delay={200} />
            <Skeleton variant="button" className="h-9 w-16" delay={300} />
          </div>
        )}
      </div>
    </div>
  )
}

// Image Gallery Skeleton
export interface GallerySkeletonProps {
  /** Number of items */
  count?: number
  /** Grid columns */
  columns?: 2 | 3 | 4
  /** Image aspect ratio */
  aspectRatio?: 'square' | 'video' | 'portrait'
  /** Show captions */
  showCaptions?: boolean
  /** Custom className */
  className?: string
}

export function GallerySkeleton({
  count = 6,
  columns = 3,
  aspectRatio = 'square',
  showCaptions = false,
  className,
}: GallerySkeletonProps) {
  const aspectRatioClasses = {
    square: 'aspect-square',
    video: 'aspect-video', 
    portrait: 'aspect-[3/4]',
  }

  return (
    <div className={cn(
      'grid gap-4',
      `grid-cols-${columns}`,
      className
    )}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton 
            variant="image"
            className={cn('w-full', aspectRatioClasses[aspectRatio])}
            delay={i * 50}
          />
          {showCaptions && (
            <div className="space-y-1">
              <Skeleton variant="text" size="sm" className="h-4 w-3/4" delay={i * 50 + 100} />
              <Skeleton variant="text" size="xs" className="h-3 w-1/2" delay={i * 50 + 150} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// List Skeleton - for list items
export interface ListSkeletonProps {
  /** Number of items */
  count?: number
  /** Show avatars */
  showAvatar?: boolean
  /** Show icons */
  showIcon?: boolean
  /** Show secondary text */
  showSecondary?: boolean
  /** Show actions */
  showActions?: boolean
  /** Custom className */
  className?: string
}

export function ListSkeleton({
  count = 5,
  showAvatar = true,
  showIcon = false,
  showSecondary = true,
  showActions = false,
  className,
}: ListSkeletonProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-3">
          {/* Avatar or Icon */}
          {showAvatar && (
            <Skeleton variant="circle" className="h-12 w-12" delay={i * 50} />
          )}
          {showIcon && !showAvatar && (
            <Skeleton variant="default" className="h-6 w-6" delay={i * 50} />
          )}

          {/* Content */}
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" className="h-5 w-3/4" delay={i * 50 + 100} />
            {showSecondary && (
              <Skeleton variant="text" size="sm" className="h-4 w-1/2" delay={i * 50 + 150} />
            )}
          </div>

          {/* Actions */}
          {showActions && (
            <div className="flex gap-2">
              <Skeleton variant="button" className="h-8 w-16" delay={i * 50 + 200} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Navigation Skeleton
export interface NavigationSkeletonProps {
  /** Show logo */
  showLogo?: boolean
  /** Number of nav items */
  navItems?: number
  /** Show user menu */
  showUserMenu?: boolean
  /** Navigation variant */
  variant?: 'desktop' | 'mobile'
  /** Custom className */
  className?: string
}

export function NavigationSkeleton({
  showLogo = true,
  navItems = 4,
  showUserMenu = true,
  variant = 'desktop',
  className,
}: NavigationSkeletonProps) {
  if (variant === 'mobile') {
    return (
      <div className={cn('flex items-center justify-between p-4', className)}>
        <Skeleton variant="button" className="h-10 w-10" />
        {showLogo && (
          <Skeleton variant="default" className="h-8 w-32" />
        )}
        <Skeleton variant="circle" className="h-10 w-10" />
      </div>
    )
  }

  return (
    <div className={cn('flex items-center justify-between p-4', className)}>
      {/* Logo */}
      {showLogo && (
        <Skeleton variant="default" className="h-8 w-40" />
      )}

      {/* Navigation Items */}
      <div className="flex items-center gap-6">
        {Array.from({ length: navItems }, (_, i) => (
          <Skeleton 
            key={i} 
            variant="text" 
            className="h-5 w-16" 
            delay={i * 100}
          />
        ))}
      </div>

      {/* User Menu */}
      {showUserMenu && (
        <div className="flex items-center gap-3">
          <Skeleton variant="button" className="h-9 w-20" delay={300} />
          <Skeleton variant="circle" className="h-10 w-10" delay={400} />
        </div>
      )}
    </div>
  )
}

// Virtual Try-On Specific Skeletons
export interface TryOnSkeletonProps {
  /** Current processing stage */
  stage?: 'upload' | 'processing' | 'result'
  /** Show comparison view */
  showComparison?: boolean
  /** Custom className */
  className?: string
}

export function TryOnSkeleton({
  stage = 'processing',
  showComparison = false,
  className,
}: TryOnSkeletonProps) {
  if (stage === 'upload') {
    return (
      <div className={cn('space-y-6', className)}>
        {/* Upload Area */}
        <div className="border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-xl p-8">
          <div className="text-center space-y-4">
            <Skeleton variant="circle" className="h-16 w-16 mx-auto" />
            <div className="space-y-2">
              <Skeleton variant="text" className="h-5 w-48 mx-auto" />
              <Skeleton variant="text" size="sm" className="h-4 w-32 mx-auto" />
            </div>
            <Skeleton variant="button" className="h-10 w-32 mx-auto" delay={200} />
          </div>
        </div>

        {/* Product Grid */}
        <div>
          <Skeleton variant="text" className="h-6 w-40 mb-4" />
          <GallerySkeleton count={6} columns={3} aspectRatio="portrait" />
        </div>
      </div>
    )
  }

  if (stage === 'processing') {
    return (
      <div className={cn('space-y-6', className)}>
        {/* Processing Header */}
        <div className="text-center space-y-3">
          <Skeleton variant="default" className="h-12 w-12 mx-auto rounded-full" pulse />
          <div className="space-y-2">
            <Skeleton variant="text" size="lg" className="h-6 w-56 mx-auto" />
            <Skeleton variant="text" size="sm" className="h-4 w-32 mx-auto" />
          </div>
        </div>

        {/* Progress Steps */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center">
                <Skeleton 
                  variant="circle" 
                  className="h-8 w-8" 
                  delay={i * 200}
                />
                {i < 3 && (
                  <div className="w-16 h-px bg-neutral-200 dark:bg-neutral-700 mx-2" />
                )}
              </div>
            ))}
          </div>
          
          <div className="space-y-2">
            {['Analyzing image...', 'Processing garment...', 'Applying try-on...', 'Finalizing result...'].map((step, i) => (
              <div key={step} className="flex items-center gap-3">
                <Skeleton variant="circle" className="h-2 w-2" delay={i * 150} />
                <Skeleton variant="text" size="sm" className="h-4 w-36" delay={i * 150 + 50} />
              </div>
            ))}
          </div>
        </div>

        {/* Image Placeholders */}
        {showComparison && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Skeleton variant="text" size="sm" className="h-4 w-16" />
              <Skeleton variant="image" className="aspect-[3/4] w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton variant="text" size="sm" className="h-4 w-20" />
              <Skeleton variant="image" className="aspect-[3/4] w-full" pulse />
            </div>
          </div>
        )}
      </div>
    )
  }

  if (stage === 'result') {
    return (
      <div className={cn('space-y-6', className)}>
        {/* Result Header */}
        <div className="text-center space-y-3">
          <Skeleton variant="default" className="h-6 w-6 mx-auto" />
          <div className="space-y-2">
            <Skeleton variant="text" size="lg" className="h-6 w-48 mx-auto" />
            <Skeleton variant="text" size="sm" className="h-4 w-64 mx-auto" />
          </div>
        </div>

        {/* Result Images */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Skeleton variant="text" size="sm" className="h-4 w-16" />
            <Skeleton variant="image" className="aspect-[3/4] w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton variant="text" size="sm" className="h-4 w-20" />
            <Skeleton variant="image" className="aspect-[3/4] w-full" />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-center">
          <Skeleton variant="button" className="h-10 w-24" delay={100} />
          <Skeleton variant="button" className="h-10 w-20" delay={200} />
          <Skeleton variant="button" className="h-10 w-28" delay={300} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="text-center space-y-2">
              <Skeleton variant="text" size="sm" className="h-4 w-12 mx-auto" delay={i * 100} />
              <Skeleton variant="text" size="xs" className="h-3 w-16 mx-auto" delay={i * 100 + 50} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return null
}

// Layout Skeleton - for full page layouts
export interface LayoutSkeletonProps {
  /** Show navigation */
  showNavigation?: boolean
  /** Show sidebar */
  showSidebar?: boolean
  /** Main content variant */
  contentVariant?: 'cards' | 'list' | 'gallery' | 'tryon'
  /** Custom className */
  className?: string
}

export function LayoutSkeleton({
  showNavigation = true,
  showSidebar = false,
  contentVariant = 'cards',
  className,
}: LayoutSkeletonProps) {
  return (
    <div className={cn('min-h-screen bg-background', className)}>
      {/* Navigation */}
      {showNavigation && (
        <div className="border-b border-border/50">
          <NavigationSkeleton />
        </div>
      )}

      <div className="flex">
        {/* Sidebar */}
        {showSidebar && (
          <div className="w-64 border-r border-border/50 p-4">
            <div className="space-y-4">
              <Skeleton variant="text" className="h-6 w-24" />
              <ListSkeleton count={3} showAvatar={false} showIcon={true} showSecondary={false} />
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 p-6">
          {contentVariant === 'cards' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <Skeleton variant="text" size="xl" className="h-8 w-48" />
                <Skeleton variant="button" className="h-10 w-32" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }, (_, i) => (
                  <CardSkeleton key={i} delay={i * 100} />
                ))}
              </div>
            </div>
          )}

          {contentVariant === 'list' && (
            <div className="space-y-6">
              <Skeleton variant="text" size="xl" className="h-8 w-48" />
              <ListSkeleton count={8} />
            </div>
          )}

          {contentVariant === 'gallery' && (
            <div className="space-y-6">
              <Skeleton variant="text" size="xl" className="h-8 w-48" />
              <GallerySkeleton count={12} columns={4} showCaptions />
            </div>
          )}

          {contentVariant === 'tryon' && (
            <TryOnSkeleton stage="processing" showComparison />
          )}
        </div>
      </div>
    </div>
  )
}

// Export all skeleton components
export {
  skeletonVariants,
  TextSkeleton,
  CardSkeleton,
  GallerySkeleton,
  ListSkeleton,
  NavigationSkeleton,
  TryOnSkeleton,
  LayoutSkeleton,
}