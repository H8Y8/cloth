'use client'

import { 
  useState, 
  useEffect, 
  useRef, 
  ReactNode, 
  ReactElement, 
  cloneElement,
  createContext,
  useContext 
} from 'react'
import { createPortal } from 'react-dom'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { 
  Info, HelpCircle, AlertTriangle, CheckCircle, 
  Zap, Clock, Star, Heart, Camera, Upload 
} from 'lucide-react'

// Tooltip Types & Variants
type TooltipPosition = 
  | 'top' | 'top-start' | 'top-end'
  | 'bottom' | 'bottom-start' | 'bottom-end'
  | 'left' | 'left-start' | 'left-end'
  | 'right' | 'right-start' | 'right-end'
  | 'auto'

type TooltipTrigger = 'hover' | 'focus' | 'click' | 'manual'
type TooltipVariant = 'default' | 'inverse' | 'glass' | 'error' | 'warning' | 'success' | 'info'
type TooltipSize = 'sm' | 'md' | 'lg'

interface TooltipPosition2D {
  x: number
  y: number
  position: TooltipPosition
  arrow?: { x: number; y: number }
}

// Tooltip Variants System
const tooltipVariants = cva(
  [
    // Base tooltip styles with glassmorphism
    'relative z-tooltip pointer-events-none',
    'px-3 py-2 rounded-lg text-sm font-medium',
    'shadow-lg backdrop-blur-xl border',
    'animate-scale-in origin-center',
    'transform-gpu will-change-transform',
    // iOS optimizations
    'backface-visibility-hidden',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-neutral-900/90 text-white border-neutral-700/50',
          'dark:bg-neutral-100/90 dark:text-neutral-900 dark:border-neutral-300/50',
        ],
        inverse: [
          'bg-white/90 text-neutral-900 border-neutral-300/50',
          'dark:bg-neutral-900/90 dark:text-white dark:border-neutral-700/50',
        ],
        glass: [
          'glass-card bg-surface/95 text-foreground border-glass-border',
        ],
        error: [
          'bg-danger-500/90 text-white border-danger-400/50',
        ],
        warning: [
          'bg-warning-500/90 text-white border-warning-400/50',
        ],
        success: [
          'bg-success-500/90 text-white border-success-400/50',
        ],
        info: [
          'bg-info-500/90 text-white border-info-400/50',
        ],
      },
      size: {
        sm: 'px-2 py-1 text-xs',
        md: 'px-3 py-2 text-sm',
        lg: 'px-4 py-3 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

const arrowVariants = cva(
  [
    'absolute w-2 h-2 rotate-45 border',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-neutral-900/90 border-neutral-700/50 border-r-0 border-b-0',
          'dark:bg-neutral-100/90 dark:border-neutral-300/50',
        ],
        inverse: [
          'bg-white/90 border-neutral-300/50 border-r-0 border-b-0',
          'dark:bg-neutral-900/90 dark:border-neutral-700/50',
        ],
        glass: [
          'glass-card bg-surface/95 border-glass-border border-r-0 border-b-0',
        ],
        error: [
          'bg-danger-500/90 border-danger-400/50 border-r-0 border-b-0',
        ],
        warning: [
          'bg-warning-500/90 border-warning-400/50 border-r-0 border-b-0',
        ],
        success: [
          'bg-success-500/90 border-success-400/50 border-r-0 border-b-0',
        ],
        info: [
          'bg-info-500/90 border-info-400/50 border-r-0 border-b-0',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

// Tooltip Context for global configuration
interface TooltipContextValue {
  defaultDelay: number
  defaultPosition: TooltipPosition
  disabled: boolean
}

const TooltipContext = createContext<TooltipContextValue>({
  defaultDelay: 500,
  defaultPosition: 'top',
  disabled: false,
})

export function TooltipProvider({ 
  children,
  defaultDelay = 500,
  defaultPosition = 'top',
  disabled = false,
}: {
  children: ReactNode
  defaultDelay?: number
  defaultPosition?: TooltipPosition
  disabled?: boolean
}) {
  return (
    <TooltipContext.Provider value={{ defaultDelay, defaultPosition, disabled }}>
      {children}
    </TooltipContext.Provider>
  )
}

// Main Tooltip Component
export interface TooltipProps {
  /** Tooltip content */
  content: ReactNode
  /** Tooltip position */
  position?: TooltipPosition
  /** Trigger behavior */
  trigger?: TooltipTrigger | TooltipTrigger[]
  /** Show delay in ms */
  delay?: number
  /** Hide delay in ms */
  hideDelay?: number
  /** Tooltip variant */
  variant?: TooltipVariant
  /** Tooltip size */
  size?: TooltipSize
  /** Show arrow */
  showArrow?: boolean
  /** Custom class name */
  className?: string
  /** Disabled state */
  disabled?: boolean
  /** Manual control */
  visible?: boolean
  /** Event handlers */
  onVisibilityChange?: (visible: boolean) => void
  /** Child element to wrap */
  children: ReactElement
  /** Maximum width */
  maxWidth?: number
  /** Keep tooltip open on hover */
  interactive?: boolean
}

export function Tooltip({
  content,
  position: positionProp,
  trigger = 'hover',
  delay: delayProp,
  hideDelay = 200,
  variant = 'default',
  size = 'md',
  showArrow = true,
  className,
  disabled: disabledProp,
  visible: visibleProp,
  onVisibilityChange,
  children,
  maxWidth = 300,
  interactive = false,
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [tooltipPosition, setTooltipPosition] = useState<TooltipPosition2D>({
    x: 0,
    y: 0,
    position: 'top'
  })
  const [isMounted, setIsMounted] = useState(false)
  
  const triggerRef = useRef<HTMLElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const showTimeoutRef = useRef<NodeJS.Timeout>()
  const hideTimeoutRef = useRef<NodeJS.Timeout>()
  const { isIOSSafari } = useIOSSafari()
  
  const context = useContext(TooltipContext)
  
  // Resolve props with context defaults
  const position = positionProp || context.defaultPosition
  const delay = delayProp ?? context.defaultDelay
  const disabled = disabledProp || context.disabled
  
  const triggers = Array.isArray(trigger) ? trigger : [trigger]
  const controlled = visibleProp !== undefined

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Calculate optimal tooltip position
  const calculatePosition = (): TooltipPosition2D => {
    if (!triggerRef.current || !tooltipRef.current) {
      return { x: 0, y: 0, position: 'top' }
    }

    const triggerRect = triggerRef.current.getBoundingClientRect()
    const tooltipRect = tooltipRef.current.getBoundingClientRect()
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    }
    
    const spacing = 8 // Distance from trigger
    const arrowSize = showArrow ? 8 : 0
    
    // Try positions in order of preference
    const positions: TooltipPosition[] = position === 'auto' 
      ? ['top', 'bottom', 'right', 'left']
      : [position]
    
    for (const pos of positions) {
      const result = calculatePositionForSide(
        pos,
        triggerRect,
        tooltipRect,
        viewport,
        spacing,
        arrowSize
      )
      
      if (result.fits || pos === positions[positions.length - 1]) {
        return {
          x: result.x,
          y: result.y,
          position: pos,
          arrow: result.arrow
        }
      }
    }
    
    return { x: 0, y: 0, position: 'top' }
  }

  // Calculate position for specific side
  const calculatePositionForSide = (
    pos: TooltipPosition,
    triggerRect: DOMRect,
    tooltipRect: DOMRect,
    viewport: { width: number; height: number },
    spacing: number,
    arrowSize: number
  ) => {
    let x = 0, y = 0
    let arrowX = 0, arrowY = 0
    let fits = true

    switch (pos) {
      case 'top':
      case 'top-start':
      case 'top-end':
        y = triggerRect.top - tooltipRect.height - spacing - arrowSize
        if (pos === 'top-start') {
          x = triggerRect.left
        } else if (pos === 'top-end') {
          x = triggerRect.right - tooltipRect.width
        } else {
          x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2
        }
        arrowX = triggerRect.left + triggerRect.width / 2 - x - 4
        arrowY = tooltipRect.height
        fits = y >= 0 && x >= 0 && x + tooltipRect.width <= viewport.width
        break
        
      case 'bottom':
      case 'bottom-start':
      case 'bottom-end':
        y = triggerRect.bottom + spacing + arrowSize
        if (pos === 'bottom-start') {
          x = triggerRect.left
        } else if (pos === 'bottom-end') {
          x = triggerRect.right - tooltipRect.width
        } else {
          x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2
        }
        arrowX = triggerRect.left + triggerRect.width / 2 - x - 4
        arrowY = -4
        fits = y + tooltipRect.height <= viewport.height && x >= 0 && x + tooltipRect.width <= viewport.width
        break
        
      case 'left':
      case 'left-start':
      case 'left-end':
        x = triggerRect.left - tooltipRect.width - spacing - arrowSize
        if (pos === 'left-start') {
          y = triggerRect.top
        } else if (pos === 'left-end') {
          y = triggerRect.bottom - tooltipRect.height
        } else {
          y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2
        }
        arrowX = tooltipRect.width
        arrowY = triggerRect.top + triggerRect.height / 2 - y - 4
        fits = x >= 0 && y >= 0 && y + tooltipRect.height <= viewport.height
        break
        
      case 'right':
      case 'right-start':
      case 'right-end':
        x = triggerRect.right + spacing + arrowSize
        if (pos === 'right-start') {
          y = triggerRect.top
        } else if (pos === 'right-end') {
          y = triggerRect.bottom - tooltipRect.height
        } else {
          y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2
        }
        arrowX = -4
        arrowY = triggerRect.top + triggerRect.height / 2 - y - 4
        fits = x + tooltipRect.width <= viewport.width && y >= 0 && y + tooltipRect.height <= viewport.height
        break
    }

    return { 
      x: Math.max(0, Math.min(x, viewport.width - tooltipRect.width)),
      y: Math.max(0, Math.min(y, viewport.height - tooltipRect.height)),
      arrow: { x: Math.max(4, Math.min(arrowX, tooltipRect.width - 12)), y: Math.max(4, Math.min(arrowY, tooltipRect.height - 12)) },
      fits 
    }
  }

  // Show tooltip
  const showTooltip = () => {
    if (disabled || controlled) return
    
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current)
      hideTimeoutRef.current = undefined
    }
    
    if (delay > 0) {
      showTimeoutRef.current = setTimeout(() => {
        setIsVisible(true)
        onVisibilityChange?.(true)
      }, delay)
    } else {
      setIsVisible(true)
      onVisibilityChange?.(true)
    }
  }

  // Hide tooltip
  const hideTooltip = () => {
    if (disabled || controlled) return
    
    if (showTimeoutRef.current) {
      clearTimeout(showTimeoutRef.current)
      showTimeoutRef.current = undefined
    }
    
    if (hideDelay > 0) {
      hideTimeoutRef.current = setTimeout(() => {
        setIsVisible(false)
        onVisibilityChange?.(false)
      }, hideDelay)
    } else {
      setIsVisible(false)
      onVisibilityChange?.(false)
    }
  }

  // Update position when visible
  useEffect(() => {
    if (isVisible && tooltipRef.current) {
      const newPosition = calculatePosition()
      setTooltipPosition(newPosition)
    }
  }, [isVisible, content])

  // Handle controlled visibility
  useEffect(() => {
    if (controlled) {
      setIsVisible(!!visibleProp)
    }
  }, [controlled, visibleProp])

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current)
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    }
  }, [])

  // Clone child with event handlers
  const clonedChild = cloneElement(children, {
    ref: (node: HTMLElement) => {
      triggerRef.current = node
      // Preserve existing ref
      if (typeof children.ref === 'function') {
        children.ref(node)
      } else if (children.ref) {
        children.ref.current = node
      }
    },
    ...(triggers.includes('hover') && {
      onMouseEnter: (e: MouseEvent) => {
        showTooltip()
        children.props.onMouseEnter?.(e)
      },
      onMouseLeave: (e: MouseEvent) => {
        if (!interactive) hideTooltip()
        children.props.onMouseLeave?.(e)
      },
    }),
    ...(triggers.includes('focus') && {
      onFocus: (e: FocusEvent) => {
        showTooltip()
        children.props.onFocus?.(e)
      },
      onBlur: (e: FocusEvent) => {
        hideTooltip()
        children.props.onBlur?.(e)
      },
    }),
    ...(triggers.includes('click') && {
      onClick: (e: MouseEvent) => {
        if (isVisible) {
          hideTooltip()
        } else {
          showTooltip()
        }
        children.props.onClick?.(e)
      },
    }),
    // Touch support for mobile
    ...(isIOSSafari && triggers.includes('hover') && {
      onTouchStart: (e: TouchEvent) => {
        showTooltip()
        children.props.onTouchStart?.(e)
      },
    }),
  })

  const visible = controlled ? !!visibleProp : isVisible

  return (
    <>
      {clonedChild}
      
      {visible && isMounted && createPortal(
        <div
          ref={tooltipRef}
          className={cn(
            tooltipVariants({ variant, size }),
            className
          )}
          style={{
            position: 'fixed',
            left: tooltipPosition.x,
            top: tooltipPosition.y,
            maxWidth: maxWidth,
            zIndex: 1800,
          }}
          role="tooltip"
          onMouseEnter={interactive ? () => {
            if (hideTimeoutRef.current) {
              clearTimeout(hideTimeoutRef.current)
              hideTimeoutRef.current = undefined
            }
          } : undefined}
          onMouseLeave={interactive ? hideTooltip : undefined}
        >
          {content}
          
          {/* Arrow */}
          {showArrow && tooltipPosition.arrow && (
            <div
              className={cn(arrowVariants({ variant }))}
              style={{
                left: tooltipPosition.arrow.x,
                top: tooltipPosition.arrow.y,
              }}
            />
          )}
        </div>,
        document.body
      )}
    </>
  )
}

// Preset Tooltip Components
export interface IconTooltipProps extends Omit<TooltipProps, 'children'> {
  /** Icon type */
  icon?: 'info' | 'help' | 'warning' | 'error' | 'success'
  /** Icon size */
  iconSize?: 'sm' | 'md' | 'lg'
  /** Custom icon */
  customIcon?: ReactNode
}

export function IconTooltip({
  icon = 'info',
  iconSize = 'sm',
  customIcon,
  variant,
  className,
  ...props
}: IconTooltipProps) {
  const icons = {
    info: Info,
    help: HelpCircle,
    warning: AlertTriangle,
    error: AlertTriangle,
    success: CheckCircle,
  }

  const iconVariants = {
    info: variant || 'info',
    help: variant || 'default',
    warning: variant || 'warning',
    error: variant || 'error',
    success: variant || 'success',
  }

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }

  const IconComponent = customIcon || (icons[icon] ? icons[icon] : Info)

  return (
    <Tooltip variant={iconVariants[icon]} {...props}>
      <button 
        type="button"
        className={cn(
          'inline-flex items-center justify-center rounded-full',
          'text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300',
          'transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
          className
        )}
        aria-label="More information"
      >
        {customIcon || <IconComponent className={sizeClasses[iconSize]} />}
      </button>
    </Tooltip>
  )
}

// Virtual Try-On Specific Tooltips
export const tooltipPresets = {
  // Quality tooltips
  quality: {
    lpips: (score: number) => (
      <div className="text-center">
        <div className="font-semibold">Perceptual Quality</div>
        <div className="text-xs opacity-80 mt-1">
          LPIPS: {score.toFixed(3)} (lower is better)
        </div>
      </div>
    ),
    ssim: (score: number) => (
      <div className="text-center">
        <div className="font-semibold">Structural Similarity</div>
        <div className="text-xs opacity-80 mt-1">
          SSIM: {(score * 100).toFixed(1)}% (higher is better)
        </div>
      </div>
    ),
    arcface: (score: number) => (
      <div className="text-center">
        <div className="font-semibold">Identity Preservation</div>
        <div className="text-xs opacity-80 mt-1">
          ArcFace: {(score * 100).toFixed(1)}% (higher is better)
        </div>
      </div>
    ),
  },

  // Feature tooltips
  features: {
    upload: "Upload a photo of yourself to start the virtual try-on experience",
    camera: "Take a photo using your device's camera for instant try-on",
    processing: "AI is analyzing your image and applying the garment",
    quality: "Our quality metrics ensure the best possible try-on results",
    sharing: "Share your virtual try-on results with friends and social media",
    download: "Download your try-on result in high resolution",
  },

  // Help tooltips
  help: {
    bestPractices: (
      <div className="space-y-2 max-w-xs">
        <div className="font-semibold">Best Results Tips:</div>
        <ul className="text-xs space-y-1 opacity-90">
          <li>• Use good lighting</li>
          <li>• Face the camera directly</li>
          <li>• Avoid busy backgrounds</li>
          <li>• Ensure clear visibility</li>
        </ul>
      </div>
    ),
    processingTime: (
      <div className="text-center max-w-xs">
        <div className="font-semibold">Processing Time</div>
        <div className="text-xs opacity-80 mt-1">
          Virtual try-on typically takes 6-8 seconds for high-quality results
        </div>
      </div>
    ),
    costs: (cost: number) => (
      <div className="text-center">
        <div className="font-semibold">Try-On Cost</div>
        <div className="text-xs opacity-80 mt-1">
          ${cost.toFixed(3)} per generation
        </div>
      </div>
    ),
  },
}

// Quality Score Tooltip Component
export interface QualityTooltipProps {
  /** Quality metric */
  metric: 'lpips' | 'ssim' | 'arcface'
  /** Score value */
  score: number
  /** Child element */
  children: ReactElement
}

export function QualityTooltip({ metric, score, children }: QualityTooltipProps) {
  const getVariant = (metric: string, score: number): TooltipVariant => {
    switch (metric) {
      case 'lpips':
        return score <= 0.30 ? 'success' : score <= 0.50 ? 'warning' : 'error'
      case 'ssim':
        return score >= 0.70 ? 'success' : score >= 0.50 ? 'warning' : 'error'
      case 'arcface':
        return score >= 0.45 ? 'success' : score >= 0.30 ? 'warning' : 'error'
      default:
        return 'default'
    }
  }

  return (
    <Tooltip
      content={tooltipPresets.quality[metric](score)}
      variant={getVariant(metric, score)}
      position="top"
    >
      {children}
    </Tooltip>
  )
}

// Feature Help Tooltip Component
export function FeatureTooltip({ 
  feature, 
  children 
}: { 
  feature: keyof typeof tooltipPresets.features
  children: ReactElement 
}) {
  return (
    <Tooltip
      content={tooltipPresets.features[feature]}
      variant="glass"
      position="top"
      showArrow
    >
      {children}
    </Tooltip>
  )
}

// Export all tooltip components and types
export {
  tooltipVariants,
  arrowVariants,
  TooltipProvider,
  IconTooltip,
  QualityTooltip,
  FeatureTooltip,
  tooltipPresets,
}

export type {
  TooltipProps,
  TooltipPosition,
  TooltipTrigger,
  TooltipVariant,
  TooltipSize,
  IconTooltipProps,
  QualityTooltipProps,
}