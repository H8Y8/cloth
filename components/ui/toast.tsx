'use client'

import { useState, useEffect, createContext, useContext, ReactNode, useRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { addTouchFeedback, triggerHapticFeedback } from '../../lib/touch-utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { 
  X, Check, AlertTriangle, Info, AlertCircle, Sparkles, 
  Upload, Camera, Share2, Download, Heart, Zap 
} from 'lucide-react'

// Enhanced Toast Types
type ToastType = 'success' | 'error' | 'warning' | 'info' | 'celebration' | 'processing'
type ToastPosition = 'top-right' | 'top-center' | 'top-left' | 'bottom-right' | 'bottom-center' | 'bottom-left'
type ToastAnimation = 'slide' | 'scale' | 'bounce' | 'fade'

interface ToastAction {
  label: string
  onClick: () => void
  variant?: 'primary' | 'secondary' | 'ghost'
  icon?: React.ReactNode
}

interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
  persistent?: boolean
  actions?: ToastAction[]
  icon?: React.ReactNode
  avatar?: string
  progress?: number
  onDismiss?: () => void
  // Virtual Try-On specific
  tryOnData?: {
    originalImage?: string
    resultImage?: string
    processingTime?: number
    cost?: number
    quality?: { lpips: number; ssim: number; arcface: number }
  }
}

interface ToastContextValue {
  toasts: Toast[]
  position: ToastPosition
  animation: ToastAnimation
  addToast: (toast: Omit<Toast, 'id'>) => string
  removeToast: (id: string) => void
  clearAll: () => void
  setPosition: (position: ToastPosition) => void
  setAnimation: (animation: ToastAnimation) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

// Toast Variants System
const toastVariants = cva(
  [
    // Base styles with glassmorphism
    'relative overflow-hidden rounded-xl border backdrop-blur-xl',
    'pointer-events-auto w-full max-w-md shadow-lg',
    'transform-gpu will-change-transform',
    'touch-manipulation select-none',
    // iOS Safari optimizations
    'backface-visibility-hidden -webkit-transform: translateZ(0)',
  ],
  {
    variants: {
      type: {
        success: [
          'glass-card border-success-200/50 bg-success-50/90 text-success-900',
          'dark:border-success-500/30 dark:bg-success-950/90 dark:text-success-100',
        ],
        error: [
          'glass-card border-danger-200/50 bg-danger-50/90 text-danger-900',
          'dark:border-danger-500/30 dark:bg-danger-950/90 dark:text-danger-100',
        ],
        warning: [
          'glass-card border-warning-200/50 bg-warning-50/90 text-warning-900',
          'dark:border-warning-500/30 dark:bg-warning-950/90 dark:text-warning-100',
        ],
        info: [
          'glass-card border-info-200/50 bg-info-50/90 text-info-900',
          'dark:border-info-500/30 dark:bg-info-950/90 dark:text-info-100',
        ],
        celebration: [
          'glass-card border-primary-200/50 bg-gradient-to-br from-primary-50/90 via-secondary-50/90 to-primary-50/90',
          'text-primary-900 shadow-xl',
          'dark:from-primary-950/90 dark:via-secondary-950/90 dark:to-primary-950/90 dark:text-primary-100',
        ],
        processing: [
          'glass-card border-neutral-200/50 bg-neutral-50/90 text-neutral-900',
          'dark:border-neutral-500/30 dark:bg-neutral-950/90 dark:text-neutral-100',
        ],
      },
      animation: {
        slide: 'animate-slide-down',
        scale: 'animate-scale-in',
        bounce: 'animate-bounce-gentle',
        fade: 'animate-fade-in',
      },
      dismissible: {
        true: 'pr-12',
        false: 'pr-4',
      },
    },
    defaultVariants: {
      type: 'info',
      animation: 'slide',
      dismissible: true,
    },
  }
)

// Toast Icons
const toastIcons = {
  success: Check,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  celebration: Sparkles,
  processing: Zap,
}

// Toast Colors for Progress
const toastColors = {
  success: 'var(--color-success-500)',
  error: 'var(--color-danger-500)', 
  warning: 'var(--color-warning-500)',
  info: 'var(--color-info-500)',
  celebration: 'var(--color-primary-500)',
  processing: 'var(--color-neutral-500)',
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

// Enhanced Toast Provider with Position & Animation Control
export function ToastProvider({ 
  children,
  defaultPosition = 'top-right',
  defaultAnimation = 'slide',
  maxToasts = 5 
}: { 
  children: ReactNode
  defaultPosition?: ToastPosition
  defaultAnimation?: ToastAnimation
  maxToasts?: number
}) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [position, setPosition] = useState<ToastPosition>(defaultPosition)
  const [animation, setAnimation] = useState<ToastAnimation>(defaultAnimation)
  const { isIOSSafari } = useIOSSafari()

  const addToast = (toast: Omit<Toast, 'id'>): string => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newToast: Toast = { 
      ...toast, 
      id,
      duration: toast.persistent ? 0 : (toast.duration ?? getDefaultDuration(toast.type))
    }
    
    setToasts(prev => {
      const updated = [newToast, ...prev].slice(0, maxToasts)
      
      // Trigger haptic feedback for important toasts
      if (isIOSSafari && (toast.type === 'success' || toast.type === 'error' || toast.type === 'celebration')) {
        const hapticType = toast.type === 'error' ? 'medium' : 'light'
        triggerHapticFeedback(hapticType)
      }
      
      return updated
    })

    // Auto-dismiss timer
    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, newToast.duration)
    }

    return id
  }

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id))
  }

  const clearAll = () => {
    setToasts([])
  }

  const getDefaultDuration = (type: ToastType): number => {
    const durations = {
      success: 4000,
      error: 6000,
      warning: 5000,
      info: 4000,
      celebration: 6000,
      processing: 0, // Persistent by default
    }
    return durations[type]
  }

  return (
    <ToastContext.Provider value={{ 
      toasts, 
      position, 
      animation, 
      addToast, 
      removeToast, 
      clearAll, 
      setPosition, 
      setAnimation 
    }}>
      {children}
    </ToastContext.Provider>
  )
}

// Individual Toast Item Component
function ToastItem({ toast, position, animation }: { 
  toast: Toast
  position: ToastPosition
  animation: ToastAnimation 
}) {
  const { removeToast } = useToast()
  const [isHovered, setIsHovered] = useState(false)
  const [isDismissing, setIsDismissing] = useState(false)
  const [swipeOffset, setSwipeOffset] = useState(0)
  const toastRef = useRef<HTMLDivElement>(null)
  const startX = useRef<number>(0)
  const { isIOSSafari } = useIOSSafari()

  const Icon = toast.icon ? () => toast.icon : toastIcons[toast.type]

  // Handle swipe to dismiss
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      startX.current = e.touches[0].clientX
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const currentX = e.touches[0].clientX
      const diff = currentX - startX.current
      const maxOffset = 100
      
      // Only allow horizontal swipe in the dismissible direction
      if ((position.includes('right') && diff > 0) || (position.includes('left') && diff < 0)) {
        setSwipeOffset(Math.min(Math.abs(diff), maxOffset))
      }
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (Math.abs(swipeOffset) > 50) {
      handleDismiss()
    } else {
      setSwipeOffset(0)
    }
  }

  const handleDismiss = () => {
    if (isDismissing) return
    
    setIsDismissing(true)
    toast.onDismiss?.()
    
    // Small delay to allow exit animation
    setTimeout(() => {
      removeToast(toast.id)
    }, 200)
  }

  // Auto-dismiss pause on hover/touch
  useEffect(() => {
    if (!toast.duration || toast.persistent) return
    
    let timeoutId: NodeJS.Timeout
    
    if (!isHovered) {
      const remainingTime = toast.duration
      timeoutId = setTimeout(() => {
        if (!isDismissing) {
          handleDismiss()
        }
      }, remainingTime)
    }
    
    return () => {
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [isHovered, toast.duration, toast.persistent, isDismissing])

  // Progress indicator for timed toasts
  const progressBar = toast.duration && toast.duration > 0 && !toast.persistent && (
    <div 
      className="absolute bottom-0 left-0 right-0 h-1 bg-black/10 overflow-hidden"
      role="progressbar"
      aria-label="Toast auto-dismiss progress"
    >
      <div 
        className="h-full transition-all duration-100 ease-linear"
        style={{
          backgroundColor: toastColors[toast.type],
          animation: isHovered ? 'none' : `toast-progress ${toast.duration}ms linear`,
        }}
      />
    </div>
  )

  return (
    <div
      ref={toastRef}
      className={cn(
        toastVariants({ 
          type: toast.type, 
          animation: isDismissing ? undefined : animation,
          dismissible: !toast.persistent 
        }),
        // Exit animation
        isDismissing && 'animate-slide-up opacity-0',
        // Swipe offset
        'transition-transform duration-100 ease-out'
      )}
      style={{
        transform: `translateX(${position.includes('left') ? -swipeOffset : swipeOffset}px)`,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      data-testid={`toast-${toast.type}`}
      role="alert"
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon or Avatar */}
          <div className="flex-shrink-0 mt-0.5">
            {toast.avatar ? (
              <img 
                src={toast.avatar} 
                alt="" 
                className="h-6 w-6 rounded-full object-cover"
              />
            ) : (
              <Icon className={cn(
                'h-5 w-5',
                toast.type === 'celebration' && 'animate-bounce-gentle',
                toast.type === 'processing' && 'animate-spin'
              )} />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm leading-tight">
                  {toast.title}
                </p>
                {toast.message && (
                  <p className="mt-1 text-sm opacity-80 leading-relaxed">
                    {toast.message}
                  </p>
                )}
              </div>

              {/* Dismiss Button */}
              {!toast.persistent && (
                <button
                  type="button"
                  className={cn(
                    'flex-shrink-0 rounded-lg p-1.5 transition-colors duration-200',
                    'hover:bg-black/10 active:bg-black/20',
                    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent',
                    'dark:hover:bg-white/10 dark:active:bg-white/20'
                  )}
                  onClick={handleDismiss}
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Progress indicator for processing */}
            {toast.progress !== undefined && (
              <div className="mt-3">
                <div className="flex items-center gap-2 text-xs opacity-70">
                  <span>{Math.round(toast.progress)}% complete</span>
                </div>
                <div className="mt-1 h-1.5 bg-black/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full transition-all duration-300 ease-out rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, toast.progress))}%`,
                      backgroundColor: toastColors[toast.type],
                    }}
                  />
                </div>
              </div>
            )}

            {/* Try-On Specific Data */}
            {toast.tryOnData && (
              <div className="mt-3 flex items-center gap-4 text-xs opacity-70">
                {toast.tryOnData.processingTime && (
                  <span>{(toast.tryOnData.processingTime / 1000).toFixed(1)}s</span>
                )}
                {toast.tryOnData.cost && (
                  <span>${toast.tryOnData.cost.toFixed(3)}</span>
                )}
                {toast.tryOnData.quality && (
                  <span title="Quality Score">
                    Q: {(toast.tryOnData.quality.ssim * 100).toFixed(0)}%
                  </span>
                )}
              </div>
            )}

            {/* Actions */}
            {toast.actions && toast.actions.length > 0 && (
              <div className="mt-3 flex gap-2">
                {toast.actions.map((action, index) => (
                  <button
                    key={index}
                    type="button"
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium',
                      'transition-colors duration-200 touch-manipulation',
                      'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent',
                      {
                        primary: 'bg-black/10 hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20',
                        secondary: 'bg-transparent hover:bg-black/10 dark:hover:bg-white/10',
                        ghost: 'bg-transparent hover:bg-black/5 dark:hover:bg-white/5',
                      }[action.variant || 'primary']
                    )}
                    onClick={action.onClick}
                  >
                    {action.icon && (
                      <span className="flex-shrink-0">
                        {action.icon}
                      </span>
                    )}
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {progressBar}
      
      {/* Celebration particles effect */}
      {toast.type === 'celebration' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
          <div className="absolute top-2 right-2 animate-bounce-gentle animation-delay-100">
            <Sparkles className="h-3 w-3 text-primary-400" />
          </div>
          <div className="absolute bottom-3 left-3 animate-bounce-gentle animation-delay-300">
            <Heart className="h-2.5 w-2.5 text-secondary-400" />
          </div>
        </div>
      )}
    </div>
  )
}

// Toast Container with Dynamic Positioning
export function ToastContainer() {
  const { toasts, position, animation } = useToast()

  const getContainerClasses = (position: ToastPosition): string => {
    const baseClasses = 'pointer-events-none fixed z-toast flex flex-col gap-3 p-4'
    
    const positionClasses = {
      'top-right': 'top-0 right-0',
      'top-center': 'top-0 left-1/2 -translate-x-1/2',
      'top-left': 'top-0 left-0',
      'bottom-right': 'bottom-0 right-0',
      'bottom-center': 'bottom-0 left-1/2 -translate-x-1/2', 
      'bottom-left': 'bottom-0 left-0',
    }
    
    return cn(baseClasses, positionClasses[position])
  }

  if (toasts.length === 0) return null

  return (
    <div
      className={getContainerClasses(position)}
      aria-live="assertive"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <ToastItem 
          key={toast.id} 
          toast={toast} 
          position={position}
          animation={animation}
        />
      ))}
    </div>
  )
}

// Enhanced Toast Helpers with Virtual Try-On Presets
export const toast = {
  success: (title: string, message?: string, options?: Partial<Toast>) => ({
    type: 'success' as const,
    title,
    message,
    ...options,
  }),
  
  error: (title: string, message?: string, options?: Partial<Toast>) => ({
    type: 'error' as const,
    title,
    message,
    ...options,
  }),
  
  warning: (title: string, message?: string, options?: Partial<Toast>) => ({
    type: 'warning' as const,
    title,
    message,
    ...options,
  }),
  
  info: (title: string, message?: string, options?: Partial<Toast>) => ({
    type: 'info' as const,
    title,
    message,
    ...options,
  }),
  
  processing: (title: string, message?: string, options?: Partial<Toast>) => ({
    type: 'processing' as const,
    title,
    message,
    persistent: true,
    ...options,
  }),
  
  celebration: (title: string, message?: string, options?: Partial<Toast>) => ({
    type: 'celebration' as const,
    title,
    message,
    duration: 6000,
    ...options,
  }),

  // Virtual Try-On Specific Presets
  tryOnSuccess: (processingTime: number, cost: number, quality?: any) => ({
    type: 'celebration' as const,
    title: 'Try-on complete!',
    message: 'Your virtual outfit is ready to view',
    duration: 6000,
    tryOnData: { processingTime, cost, quality },
    actions: [
      {
        label: 'Share',
        onClick: () => {},
        icon: <Share2 className="h-3 w-3" />,
        variant: 'primary' as const,
      },
      {
        label: 'Download',
        onClick: () => {},
        icon: <Download className="h-3 w-3" />,
        variant: 'secondary' as const,
      },
    ],
  }),

  uploadProgress: (progress: number) => ({
    type: 'processing' as const,
    title: 'Uploading image...',
    message: `${Math.round(progress)}% complete`,
    progress,
    persistent: true,
  }),

  processingStage: (stage: string, progress?: number) => ({
    type: 'processing' as const,
    title: stage,
    message: progress ? `${Math.round(progress)}% complete` : undefined,
    progress,
    persistent: true,
  }),

  qualityCheck: (issues: string[]) => ({
    type: 'warning' as const,
    title: 'Image quality check',
    message: `Found ${issues.length} potential issues`,
    actions: issues.length > 0 ? [
      {
        label: 'Continue anyway',
        onClick: () => {},
        variant: 'primary' as const,
      },
      {
        label: 'Upload different image',
        onClick: () => {},
        icon: <Upload className="h-3 w-3" />,
        variant: 'secondary' as const,
      },
    ] : undefined,
  }),
}

// Export types
export type { Toast, ToastAction, ToastType, ToastPosition, ToastAnimation }
export { toastVariants }