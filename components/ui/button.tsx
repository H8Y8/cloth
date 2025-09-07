'use client'

import { ButtonHTMLAttributes, forwardRef, useRef, useEffect, useState } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { addTouchFeedback, triggerHapticFeedback } from '../../lib/touch-utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { 
  Loader2, Check, Upload, Camera, Link, Share, Save, Download, 
  RefreshCw, ChevronRight, Plus, X, ArrowLeft, ArrowRight 
} from 'lucide-react'

const buttonVariants = cva(
  [
    // Base styles - enhanced for comprehensive button system
    'relative inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'rounded-xl font-medium transition-all ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    'touch-manipulation select-none no-select',
    '-webkit-tap-highlight-color: transparent',
    'touch-feedback transform-gpu', // Hardware acceleration for smooth animations
    // iOS Safari specific optimizations
    'will-change-transform backface-visibility-hidden',
  ],
  {
    variants: {
      variant: {
        // Updated with design token colors and proper variant naming
        primary: [
          'bg-primary-500 text-white shadow-md border border-primary-500',
          'hover:bg-primary-600 hover:border-primary-600 hover:shadow-lg hover:-translate-y-0.5',
          'active:bg-primary-700 active:border-primary-700 active:translate-y-0 active:shadow',
          'dark:bg-primary-400 dark:border-primary-400 dark:hover:bg-primary-300 dark:hover:border-primary-300',
          'transition-[background-color,border-color,box-shadow,transform] duration-200'
        ],
        secondary: [
          'bg-secondary-500 text-white shadow-md border border-secondary-500',
          'hover:bg-secondary-600 hover:border-secondary-600 hover:shadow-lg hover:-translate-y-0.5',
          'active:bg-secondary-700 active:border-secondary-700 active:translate-y-0 active:shadow',
          'dark:bg-secondary-400 dark:border-secondary-400 dark:hover:bg-secondary-300 dark:hover:border-secondary-300',
          'transition-[background-color,border-color,box-shadow,transform] duration-200'
        ],
        tertiary: [
          'bg-white text-gray-900 border border-gray-200 shadow-sm',
          'hover:bg-gray-100 hover:border-gray-300 hover:shadow hover:-translate-y-0.5',
          'active:bg-gray-200 active:translate-y-0 active:shadow-sm',
          'dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700',
          'dark:hover:bg-gray-700 dark:hover:border-gray-600',
          'transition-[background-color,border-color,box-shadow,transform] duration-200'
        ],
        destructive: [
          'bg-danger-500 text-white shadow-md border border-danger-500',
          'hover:bg-danger-600 hover:border-danger-600 hover:shadow-lg hover:-translate-y-0.5',
          'active:bg-danger-700 active:border-danger-700 active:translate-y-0 active:shadow',
          'transition-[background-color,border-color,box-shadow,transform] duration-200'
        ],
        ghost: [
          'text-gray-900 hover:bg-gray-100 hover:text-gray-900',
          'active:bg-gray-200',
          'dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100',
          'transition-[background-color,color] duration-200'
        ],
        outline: [
          'border border-gray-300 bg-transparent text-gray-700 shadow-sm',
          'hover:bg-gray-100 hover:text-gray-900 hover:border-gray-400 hover:shadow hover:-translate-y-0.5',
          'active:bg-gray-200 active:translate-y-0',
          'dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white',
          'transition-[background-color,border-color,color,box-shadow,transform] duration-200'
        ],
        // Glassmorphism variants for premium feel
        glass: [
          'glass-card text-foreground backdrop-blur-xl border border-glass-border',
          'hover:bg-glass-primary hover:shadow-lg hover:-translate-y-0.5',
          'active:bg-glass-secondary active:translate-y-0 active:shadow',
          'transition-[background-color,box-shadow,transform,backdrop-filter] duration-300'
        ],
        // Legacy support
        default: [
          'bg-primary-500 text-white shadow-md border border-primary-500',
          'hover:bg-primary-600 hover:border-primary-600 hover:shadow-lg hover:-translate-y-0.5',
          'active:bg-primary-700 active:border-primary-700 active:translate-y-0 active:shadow',
          'transition-[background-color,border-color,box-shadow,transform] duration-200'
        ],
        link: [
          'text-primary-500 underline-offset-4 hover:underline',
          'active:text-primary-600 transition-colors duration-200'
        ],
        gradient: [
          'bg-gradient-to-r from-primary-500 to-secondary-500 text-white shadow-md',
          'hover:from-primary-600 hover:to-secondary-600 hover:shadow-lg hover:-translate-y-0.5',
          'active:from-primary-700 active:to-secondary-700 active:translate-y-0 active:shadow',
          'transition-[background,box-shadow,transform] duration-200'
        ],
      },
      size: {
        sm: 'h-9 px-3 text-sm min-h-[44px] min-w-[44px] rounded-lg', // iOS compliant
        md: 'h-10 px-4 text-sm min-h-[44px] min-w-[44px]', // Default
        lg: 'h-11 px-6 text-base min-h-[48px] min-w-[48px] rounded-lg', // Comfortable
        xl: 'h-12 px-8 text-lg min-h-[56px] min-w-[56px] rounded-lg', // Large touch target
        // Icon variants
        'icon-sm': 'h-9 w-9 min-h-[44px] min-w-[44px] rounded-lg',
        'icon-md': 'h-10 w-10 min-h-[44px] min-w-[44px]',
        'icon-lg': 'h-11 w-11 min-h-[48px] min-w-[48px] rounded-lg',
        'icon-xl': 'h-12 w-12 min-h-[56px] min-w-[56px] rounded-lg',
        // Legacy support
        default: 'h-10 px-4 py-2 min-h-[44px]',
        icon: 'h-10 w-10 min-h-[44px] min-w-[44px]',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
      loading: {
        true: 'cursor-wait pointer-events-none',
        false: 'cursor-pointer',
      },
      success: {
        true: 'cursor-default pointer-events-none',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
      loading: false,
      success: false,
    },
  }
)

// Virtual try-on preset configurations
const tryOnPresets = {
  upload: { icon: Upload, label: 'Upload Photo', ariaLabel: 'Upload a photo for virtual try-on' },
  camera: { icon: Camera, label: 'Take Photo', ariaLabel: 'Take a photo with camera for virtual try-on' },
  import: { icon: Link, label: 'Import Product', ariaLabel: 'Import product from URL' },
  generate: { icon: RefreshCw, label: 'Try This On', ariaLabel: 'Generate virtual try-on result' },
  export: { icon: Download, label: 'Export Result', ariaLabel: 'Export virtual try-on result' },
  share: { icon: Share, label: 'Share Result', ariaLabel: 'Share virtual try-on result' },
  save: { icon: Save, label: 'Save to Collection', ariaLabel: 'Save result to your collection' },
  download: { icon: Download, label: 'Download', ariaLabel: 'Download result image' },
  retry: { icon: RefreshCw, label: 'Try Again', ariaLabel: 'Retry virtual try-on generation' },
  next: { icon: ChevronRight, label: 'Next', ariaLabel: 'Go to next step' },
  back: { icon: ArrowLeft, label: 'Back', ariaLabel: 'Go back to previous step' },
  add: { icon: Plus, label: 'Add', ariaLabel: 'Add new item' },
  close: { icon: X, label: 'Close', ariaLabel: 'Close dialog' },
} as const

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Button text content */
  children?: React.ReactNode
  /** Loading state with spinner */
  loading?: boolean
  /** Success state with checkmark animation */
  success?: boolean
  /** Icon element to display */
  icon?: React.ReactNode
  /** Icon position relative to text */
  iconPosition?: 'left' | 'right'
  /** Virtual try-on specific button types with preset icons */
  tryOnVariant?: keyof typeof tryOnPresets
  /** Progress indicator for loading states (0-100) */
  progress?: number
  /** Loading message that changes during processing */
  loadingMessage?: string
  /** Custom loading messages for different stages */
  loadingStages?: string[]
  /** Current loading stage index */
  currentStage?: number
  /** Enable haptic feedback on iOS */
  hapticFeedback?: boolean
  /** Enable visual touch feedback */
  touchFeedback?: boolean
  /** Auto-focus on mount */
  autoFocus?: boolean
  /** Form element identifier for better form integration */
  form?: string
  /** Button tooltip text */
  tooltip?: string
  /** Keyboard shortcut display */
  shortcut?: string
  /** Show pulse animation for attention */
  pulse?: boolean
  /** Show floating animation */
  float?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    className, 
    variant, 
    size, 
    fullWidth, 
    loading = false, 
    success = false,
    icon,
    iconPosition = 'left',
    tryOnVariant,
    progress,
    loadingMessage,
    loadingStages,
    currentStage = 0,
    children, 
    disabled,
    hapticFeedback = true,
    touchFeedback = true,
    autoFocus = false,
    tooltip,
    shortcut,
    pulse = false,
    float = false,
    onClick,
    onTouchStart,
    'aria-label': ariaLabel,
    ...props 
  }, ref) => {
    const buttonRef = useRef<HTMLButtonElement>()
    const { isIOSSafari } = useIOSSafari()
    const [isPressed, setIsPressed] = useState(false)
    
    // Determine if button should be disabled
    const isDisabled = disabled || loading || success
    
    // Get preset configuration for virtual try-on variants
    const preset = tryOnVariant ? tryOnPresets[tryOnVariant] : null
    const displayIcon = icon || (preset?.icon && <preset.icon className="h-4 w-4" />)
    const displayLabel = ariaLabel || preset?.ariaLabel || preset?.label
    
    // Loading message logic
    const getLoadingMessage = () => {
      if (loadingStages && loadingStages.length > 0) {
        return loadingStages[Math.min(currentStage, loadingStages.length - 1)]
      }
      return loadingMessage
    }
    
    // Setup touch feedback
    useEffect(() => {
      const element = buttonRef.current
      if (!element || !touchFeedback) return

      return addTouchFeedback(element)
    }, [touchFeedback])
    
    // Auto-focus effect
    useEffect(() => {
      if (autoFocus && buttonRef.current && !isDisabled) {
        buttonRef.current.focus()
      }
    }, [autoFocus, isDisabled])

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (isDisabled) return

      // Trigger haptic feedback on iOS
      if (hapticFeedback && isIOSSafari) {
        const feedbackType = variant === 'destructive' ? 'medium' : 'light'
        triggerHapticFeedback(feedbackType)
      }

      onClick?.(event)
    }

    const handleTouchStart = (event: React.TouchEvent<HTMLButtonElement>) => {
      if (isDisabled) return
      setIsPressed(true)
      onTouchStart?.(event)
    }
    
    const handleTouchEnd = () => {
      setIsPressed(false)
    }
    
    // Progress bar for loading states
    const progressBar = progress !== undefined && loading && (
      <div className="absolute inset-x-1 bottom-1 h-0.5 bg-black/10 rounded-full overflow-hidden">
        <div 
          className="h-full bg-white/80 transition-all duration-300 ease-out rounded-full"
          style={{ 
            width: `${Math.min(100, Math.max(0, progress))}%`,
            transform: 'translateZ(0)' // Hardware acceleration
          }}
          role="progressbar"
          aria-valuenow={Math.min(100, Math.max(0, progress))}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    )
    
    // Success animation overlay
    const successOverlay = success && (
      <div className="absolute inset-0 flex items-center justify-center animate-scale-in" data-testid="success-checkmark">
        <Check className="h-5 w-5 text-success-500 animate-bounce-gentle" />
      </div>
    )
    
    // Content visibility based on state
    const contentOpacity = (loading || success) ? 'opacity-0' : 'opacity-100'
    
    return (
      <button
        ref={(node) => {
          buttonRef.current = node || undefined
          if (typeof ref === 'function') {
            ref(node)
          } else if (ref) {
            ref.current = node
          }
        }}
        className={cn(
          buttonVariants({ 
            variant, 
            size, 
            fullWidth, 
            loading, 
            success, 
            className 
          }),
          // Animation utilities
          pulse && 'animate-pulse-gentle',
          float && 'animate-float',
          // Reduced motion support
          'animate-reduced-motion'
        )}
        disabled={isDisabled}
        aria-label={displayLabel}
        aria-busy={loading}
        aria-live={loading ? 'polite' : undefined}
        title={tooltip || displayLabel}
        data-pressed={isPressed}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        {...props}
      >
        {/* Loading Spinner */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center" data-testid="loading-spinner">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}
        
        {/* Success Checkmark */}
        {successOverlay}
        
        {/* Main Content */}
        <div className={cn(
          'flex items-center gap-2 transition-opacity duration-200',
          contentOpacity
        )}>
          {/* Left Icon */}
          {displayIcon && iconPosition === 'left' && (
            <span className="flex-shrink-0">
              {displayIcon}
            </span>
          )}
          
          {/* Button Text */}
          {children && (
            <span className="font-medium">
              {(loading && getLoadingMessage()) || children}
            </span>
          )}
          
          {/* Keyboard Shortcut */}
          {shortcut && !loading && !success && (
            <kbd className="ml-auto hidden text-xs opacity-60 sm:inline-block">
              {shortcut}
            </kbd>
          )}
          
          {/* Right Icon */}
          {displayIcon && iconPosition === 'right' && (
            <span className="flex-shrink-0">
              {displayIcon}
            </span>
          )}
        </div>
        
        {/* Progress Bar */}
        {progressBar}
      </button>
    )
  }
)
Button.displayName = 'Button'

// Export types and utilities
export { Button, buttonVariants, tryOnPresets }
export type { ButtonProps }