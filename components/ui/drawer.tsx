'use client'

import { 
  useState, 
  useEffect, 
  createContext, 
  useContext, 
  ReactNode, 
  useRef,
  useCallback 
} from 'react'
import { createPortal } from 'react-dom'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { addTouchFeedback, triggerHapticFeedback, detectSwipe, getTouchPoints } from '../../lib/touch-utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { 
  X, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  Settings, Filter, Share2, Download, User, Camera, Upload,
  Palette, Sliders, Grid3x3, Eye, Heart
} from 'lucide-react'

// Drawer Types & Variants
type DrawerPosition = 'bottom' | 'top' | 'left' | 'right'
type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full' | 'auto'
type DrawerAnimation = 'slide' | 'bounce' | 'spring'
type DrawerType = 'default' | 'sheet' | 'panel' | 'overlay'

interface DrawerAction {
  label: string
  onClick: () => void
  icon?: React.ReactNode
  variant?: 'primary' | 'secondary' | 'ghost'
  disabled?: boolean
}

interface Drawer {
  id: string
  type?: DrawerType
  title?: string
  content: ReactNode
  position?: DrawerPosition
  size?: DrawerSize
  animation?: DrawerAnimation
  dismissible?: boolean
  swipeToClose?: boolean
  showHandle?: boolean
  showCloseButton?: boolean
  backdrop?: boolean
  persistent?: boolean
  className?: string
  onClose?: () => void
  // Header actions
  headerActions?: DrawerAction[]
  // Footer actions
  footerActions?: DrawerAction[]
  // Virtual Try-On specific
  processingState?: {
    stage: string
    progress?: number
  }
}

interface DrawerContextValue {
  drawers: Drawer[]
  openDrawer: (drawer: Omit<Drawer, 'id'>) => string
  closeDrawer: (id: string) => void
  closeAll: () => void
  updateDrawer: (id: string, updates: Partial<Drawer>) => void
}

const DrawerContext = createContext<DrawerContextValue | null>(null)

// Drawer Variants System
const drawerVariants = cva(
  [
    // Base styles with glassmorphism
    'fixed glass-card backdrop-blur-xl border border-glass-border',
    'bg-surface/95 text-foreground shadow-2xl',
    'transform-gpu will-change-transform',
    'overflow-hidden touch-manipulation',
    // iOS Safari optimizations
    'backface-visibility-hidden -webkit-transform: translateZ(0)',
    // Safe area handling
    'safe-area-support',
  ],
  {
    variants: {
      position: {
        bottom: 'bottom-0 left-0 right-0 rounded-t-xl pb-safe-b',
        top: 'top-0 left-0 right-0 rounded-b-xl pt-safe-t',
        left: 'top-0 left-0 bottom-0 rounded-r-xl pl-safe-l',
        right: 'top-0 right-0 bottom-0 rounded-l-xl pr-safe-r',
      },
      size: {
        sm: '',
        md: '',
        lg: '',
        xl: '',
        full: '',
        auto: '',
      },
      type: {
        default: '',
        sheet: 'border-t-2 border-t-primary-200/50',
        panel: 'border-l-2 border-l-primary-200/50',
        overlay: 'backdrop-blur-2xl bg-surface/80',
      },
      animation: {
        slide: '',
        bounce: '',
        spring: '',
      },
    },
    compoundVariants: [
      // Bottom drawer sizes
      {
        position: 'bottom',
        size: 'sm',
        className: 'h-1/4 min-h-[200px]'
      },
      {
        position: 'bottom',
        size: 'md',
        className: 'h-1/2 min-h-[300px]'
      },
      {
        position: 'bottom',
        size: 'lg',
        className: 'h-3/4 min-h-[400px]'
      },
      {
        position: 'bottom',
        size: 'xl',
        className: 'h-5/6 min-h-[500px]'
      },
      {
        position: 'bottom',
        size: 'full',
        className: 'h-full rounded-none'
      },
      {
        position: 'bottom',
        size: 'auto',
        className: 'max-h-[80vh]'
      },
      // Top drawer sizes
      {
        position: 'top',
        size: 'sm',
        className: 'h-1/4 min-h-[200px]'
      },
      {
        position: 'top',
        size: 'md',
        className: 'h-1/2 min-h-[300px]'
      },
      {
        position: 'top',
        size: 'lg',
        className: 'h-3/4 min-h-[400px]'
      },
      // Side drawer sizes
      {
        position: ['left', 'right'],
        size: 'sm',
        className: 'w-64 min-w-[256px]'
      },
      {
        position: ['left', 'right'],
        size: 'md',
        className: 'w-80 min-w-[320px]'
      },
      {
        position: ['left', 'right'],
        size: 'lg',
        className: 'w-96 min-w-[384px]'
      },
      {
        position: ['left', 'right'],
        size: 'xl',
        className: 'w-1/2 min-w-[400px]'
      },
      {
        position: ['left', 'right'],
        size: 'full',
        className: 'w-full rounded-none'
      },
      // Animations
      {
        position: 'bottom',
        animation: 'slide',
        className: 'animate-slide-up'
      },
      {
        position: 'top',
        animation: 'slide',
        className: 'animate-slide-down'
      },
      {
        position: 'left',
        animation: 'slide',
        className: 'animate-slide-right'
      },
      {
        position: 'right',
        animation: 'slide',
        className: 'animate-slide-left'
      },
    ],
    defaultVariants: {
      position: 'bottom',
      size: 'md',
      type: 'default',
      animation: 'slide',
    },
  }
)

const backdropVariants = cva([
  'fixed inset-0 z-overlay bg-black/50 backdrop-blur-sm',
  'animate-fade-in dark:bg-black/70',
])

export function useDrawer() {
  const context = useContext(DrawerContext)
  if (!context) {
    throw new Error('useDrawer must be used within a DrawerProvider')
  }
  return context
}

// Enhanced Drawer Provider
export function DrawerProvider({ children, maxDrawers = 2 }: { 
  children: ReactNode
  maxDrawers?: number 
}) {
  const [drawers, setDrawers] = useState<Drawer[]>([])
  const { isIOSSafari } = useIOSSafari()

  const openDrawer = useCallback((drawer: Omit<Drawer, 'id'>): string => {
    const id = `drawer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newDrawer: Drawer = {
      id,
      position: 'bottom',
      size: 'md',
      animation: 'slide',
      dismissible: true,
      swipeToClose: true,
      showHandle: true,
      showCloseButton: true,
      backdrop: true,
      type: 'default',
      ...drawer,
    }
    
    setDrawers(prev => {
      const updated = [...prev, newDrawer].slice(-maxDrawers)
      
      // Trigger haptic feedback
      if (isIOSSafari) {
        triggerHapticFeedback('light')
      }
      
      return updated
    })
    
    return id
  }, [maxDrawers, isIOSSafari])

  const closeDrawer = useCallback((id: string) => {
    const drawer = drawers.find(d => d.id === id)
    drawer?.onClose?.()
    
    setDrawers(prev => prev.filter(drawer => drawer.id !== id))
  }, [drawers])

  const closeAll = useCallback(() => {
    drawers.forEach(drawer => drawer.onClose?.())
    setDrawers([])
  }, [drawers])

  const updateDrawer = useCallback((id: string, updates: Partial<Drawer>) => {
    setDrawers(prev => prev.map(drawer => 
      drawer.id === id ? { ...drawer, ...updates } : drawer
    ))
  }, [])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawers.length > 0) {
        const topDrawer = drawers[drawers.length - 1]
        if (topDrawer.dismissible) {
          closeDrawer(topDrawer.id)
        }
      }
    }

    if (drawers.length > 0) {
      document.addEventListener('keydown', handleEscape)
      // Prevent background scroll for overlay drawers
      if (drawers.some(d => d.backdrop)) {
        document.body.style.overflow = 'hidden'
      }
    } else {
      document.body.style.overflow = ''
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [drawers, closeDrawer])

  return (
    <DrawerContext.Provider value={{
      drawers,
      openDrawer,
      closeDrawer,
      closeAll,
      updateDrawer,
    }}>
      {children}
    </DrawerContext.Provider>
  )
}

// Individual Drawer Component
function DrawerItem({ drawer, isTop }: { drawer: Drawer; isTop: boolean }) {
  const { closeDrawer } = useDrawer()
  const [isClosing, setIsClosing] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)
  const startTouch = useRef<{ x: number; y: number } | null>(null)
  const { isIOSSafari } = useIOSSafari()

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && drawer.dismissible && !drawer.persistent) {
      handleClose()
    }
  }

  const handleClose = () => {
    if (isClosing || drawer.persistent) return
    
    setIsClosing(true)
    
    // Haptic feedback on close
    if (isIOSSafari) {
      triggerHapticFeedback('light')
    }
    
    setTimeout(() => {
      closeDrawer(drawer.id)
    }, 200)
  }

  // Swipe to dismiss logic
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!drawer.swipeToClose || e.touches.length !== 1) return
    
    const touch = e.touches[0]
    startTouch.current = { x: touch.clientX, y: touch.clientY }
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !startTouch.current || e.touches.length !== 1) return
    
    const touch = e.touches[0]
    const deltaX = touch.clientX - startTouch.current.x
    const deltaY = touch.clientY - startTouch.current.y
    
    // Determine drag direction based on drawer position
    let offset = 0
    switch (drawer.position) {
      case 'bottom':
        offset = Math.max(0, deltaY) // Only allow downward drag
        break
      case 'top':
        offset = Math.max(0, -deltaY) // Only allow upward drag
        break
      case 'left':
        offset = Math.max(0, -deltaX) // Only allow leftward drag
        break
      case 'right':
        offset = Math.max(0, deltaX) // Only allow rightward drag
        break
    }
    
    setDragOffset(offset)
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isDragging) return
    
    setIsDragging(false)
    startTouch.current = null
    
    // Close if dragged far enough
    const threshold = 100
    if (dragOffset > threshold) {
      handleClose()
    } else {
      setDragOffset(0)
    }
  }

  // Get drag transform based on position
  const getDragTransform = () => {
    if (dragOffset === 0) return ''
    
    switch (drawer.position) {
      case 'bottom':
        return `translateY(${dragOffset}px)`
      case 'top':
        return `translateY(-${dragOffset}px)`
      case 'left':
        return `translateX(-${dragOffset}px)`
      case 'right':
        return `translateX(${dragOffset}px)`
      default:
        return ''
    }
  }

  // Handle position icons
  const getHandleIcon = () => {
    switch (drawer.position) {
      case 'bottom':
        return <ChevronDown className="h-5 w-5" />
      case 'top':
        return <ChevronUp className="h-5 w-5" />
      case 'left':
        return <ChevronLeft className="h-5 w-5" />
      case 'right':
        return <ChevronRight className="h-5 w-5" />
    }
  }

  return (
    <>
      {/* Backdrop */}
      {drawer.backdrop && isTop && (
        <div
          className={cn(
            backdropVariants(),
            isClosing && 'animate-fade-out'
          )}
          onClick={handleBackdropClick}
        />
      )}
      
      {/* Drawer */}
      <div
        ref={drawerRef}
        className={cn(
          drawerVariants({
            position: drawer.position,
            size: drawer.size,
            type: drawer.type,
            animation: isClosing ? undefined : drawer.animation,
          }),
          isClosing && {
            'animate-slide-down': drawer.position === 'bottom',
            'animate-slide-up': drawer.position === 'top', 
            'animate-slide-left': drawer.position === 'left',
            'animate-slide-right': drawer.position === 'right',
          },
          drawer.className
        )}
        style={{
          transform: getDragTransform(),
          zIndex: 1400 + drawers.length, // Stack drawers
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-labelledby={drawer.title ? `${drawer.id}-title` : undefined}
      >
        {/* Drag Handle */}
        {drawer.showHandle && (drawer.position === 'bottom' || drawer.position === 'top') && (
          <div className={cn(
            'flex justify-center py-2',
            drawer.position === 'top' && 'order-last'
          )}>
            <div 
              className="w-8 h-1 bg-neutral-300 dark:bg-neutral-600 rounded-full cursor-grab active:cursor-grabbing"
              role="button"
              aria-label="Drag to resize or close"
            />
          </div>
        )}

        {/* Header */}
        {(drawer.title || drawer.headerActions?.length || drawer.showCloseButton) && (
          <div className={cn(
            'flex items-center justify-between p-4 border-b border-border/50',
            drawer.showHandle && drawer.position === 'bottom' && 'pt-2'
          )}>
            <div className="flex-1 min-w-0">
              {drawer.title && (
                <h2 
                  id={`${drawer.id}-title`}
                  className="text-lg font-semibold leading-tight truncate"
                >
                  {drawer.title}
                </h2>
              )}
            </div>

            <div className="flex items-center gap-2 ml-4">
              {/* Header Actions */}
              {drawer.headerActions?.map((action, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={action.disabled}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium',
                    'transition-colors duration-200 touch-manipulation',
                    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    {
                      primary: 'bg-primary-500 text-white hover:bg-primary-600',
                      secondary: 'bg-secondary-500 text-white hover:bg-secondary-600',
                      ghost: 'bg-transparent hover:bg-black/10 dark:hover:bg-white/10',
                    }[action.variant || 'ghost']
                  )}
                  onClick={action.onClick}
                >
                  {action.icon && (
                    <span className="flex-shrink-0">{action.icon}</span>
                  )}
                  {action.label}
                </button>
              ))}

              {/* Close Button */}
              {drawer.showCloseButton && drawer.dismissible && !drawer.persistent && (
                <button
                  type="button"
                  className={cn(
                    'flex-shrink-0 rounded-lg p-2 transition-colors duration-200',
                    'hover:bg-black/10 active:bg-black/20',
                    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                    'dark:hover:bg-white/10 dark:active:bg-white/20'
                  )}
                  onClick={handleClose}
                  aria-label="Close drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Content */}
        <div className={cn(
          'flex-1 overflow-auto',
          drawer.size === 'auto' ? 'max-h-[70vh]' : ''
        )}>
          {/* Processing State */}
          {drawer.processingState && (
            <div className="p-4 border-b border-border/50">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-500 border-t-transparent" />
                <div>
                  <p className="font-medium text-sm">{drawer.processingState.stage}</p>
                  {drawer.processingState.progress !== undefined && (
                    <div className="mt-1 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary-500 transition-all duration-300 ease-out"
                          style={{ width: `${drawer.processingState.progress}%` }}
                        />
                      </div>
                      <span className="text-xs opacity-70">{drawer.processingState.progress}%</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="p-4">
            {drawer.content}
          </div>
        </div>

        {/* Footer Actions */}
        {drawer.footerActions && drawer.footerActions.length > 0 && (
          <div className="p-4 border-t border-border/50">
            <div className="flex flex-wrap gap-2">
              {drawer.footerActions.map((action, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={action.disabled}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                    'transition-all duration-200 touch-manipulation flex-1 justify-center',
                    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    {
                      primary: 'bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700',
                      secondary: 'bg-secondary-500 text-white hover:bg-secondary-600 active:bg-secondary-700',
                      ghost: 'bg-transparent border border-border hover:bg-black/10 dark:hover:bg-white/10',
                    }[action.variant || 'primary']
                  )}
                  onClick={action.onClick}
                >
                  {action.icon && (
                    <span className="flex-shrink-0">{action.icon}</span>
                  )}
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

// Drawer Container (renders all drawers)
export function DrawerContainer() {
  const { drawers } = useDrawer()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted || drawers.length === 0) return null

  return createPortal(
    <>
      {drawers.map((drawer, index) => (
        <DrawerItem
          key={drawer.id}
          drawer={drawer}
          isTop={index === drawers.length - 1}
        />
      ))}
    </>,
    document.body
  )
}

// Enhanced Drawer Helpers with Virtual Try-On Presets
export const drawer = {
  // Basic drawers
  bottom: (title: string, content: ReactNode, size: DrawerSize = 'md') => ({
    position: 'bottom' as const,
    title,
    content,
    size,
  }),

  settings: (content: ReactNode, onSave?: () => void) => ({
    position: 'bottom' as const,
    title: 'Settings',
    content,
    size: 'lg' as const,
    type: 'sheet' as const,
    headerActions: [
      { label: 'Reset', onClick: () => {}, variant: 'ghost' as const, icon: <Settings className="h-4 w-4" /> },
    ],
    footerActions: onSave ? [
      { label: 'Cancel', onClick: () => {}, variant: 'ghost' as const },
      { label: 'Save Changes', onClick: onSave, variant: 'primary' as const },
    ] : undefined,
  }),

  filters: (content: ReactNode, onApply?: () => void, onReset?: () => void) => ({
    position: 'bottom' as const,
    title: 'Filters',
    content,
    size: 'lg' as const,
    headerActions: onReset ? [
      { label: 'Reset', onClick: onReset, variant: 'ghost' as const, icon: <Filter className="h-4 w-4" /> },
    ] : undefined,
    footerActions: onApply ? [
      { label: 'Clear All', onClick: onReset || (() => {}), variant: 'ghost' as const },
      { label: 'Apply Filters', onClick: onApply, variant: 'primary' as const },
    ] : undefined,
  }),

  share: (content: ReactNode, onShare?: () => void) => ({
    position: 'bottom' as const,
    title: 'Share Result',
    content,
    size: 'sm' as const,
    headerActions: [
      { label: 'Copy Link', onClick: () => {}, variant: 'ghost' as const, icon: <Share2 className="h-4 w-4" /> },
    ],
    footerActions: onShare ? [
      { label: 'Share Now', onClick: onShare, variant: 'primary' as const, icon: <Share2 className="h-4 w-4" /> },
    ] : undefined,
  }),

  // Virtual Try-On Specific Drawers
  tryOnOptions: (onCamera: () => void, onUpload: () => void, onClose: () => void) => ({
    position: 'bottom' as const,
    title: 'Add Your Photo',
    size: 'auto' as const,
    content: (
      <div className="space-y-4">
        <div className="grid gap-3">
          <button
            className="flex items-center gap-4 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200 touch-manipulation"
            onClick={onCamera}
          >
            <div className="flex-shrink-0 w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-xl flex items-center justify-center">
              <Camera className="h-6 w-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="text-left">
              <p className="font-semibold">Take New Photo</p>
              <p className="text-sm opacity-70">Use your device camera</p>
            </div>
          </button>
          
          <button
            className="flex items-center gap-4 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200 touch-manipulation"
            onClick={onUpload}
          >
            <div className="flex-shrink-0 w-12 h-12 bg-secondary-100 dark:bg-secondary-900 rounded-xl flex items-center justify-center">
              <Upload className="h-6 w-6 text-secondary-600 dark:text-secondary-400" />
            </div>
            <div className="text-left">
              <p className="font-semibold">Upload Photo</p>
              <p className="text-sm opacity-70">Choose from gallery</p>
            </div>
          </button>
        </div>
        
        <div className="pt-2 border-t border-border/50">
          <p className="text-xs opacity-60 text-center">
            For best results, use a clear photo with good lighting
          </p>
        </div>
      </div>
    ),
    onClose,
  }),

  tryOnResults: (onDownload: () => void, onShare: () => void, onSaveToCollection: () => void) => ({
    position: 'bottom' as const,
    title: 'Your Try-On Result',
    size: 'auto' as const,
    content: (
      <div className="space-y-4">
        <div className="text-center py-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-success-100 dark:bg-success-900 rounded-full">
            <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse" />
            <span className="text-sm font-medium text-success-700 dark:text-success-300">Ready to share!</span>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={onDownload}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200 touch-manipulation"
          >
            <Download className="h-6 w-6 text-primary-500" />
            <span className="text-sm font-medium">Download</span>
          </button>
          
          <button
            onClick={onShare}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200 touch-manipulation"
          >
            <Share2 className="h-6 w-6 text-secondary-500" />
            <span className="text-sm font-medium">Share</span>
          </button>
          
          <button
            onClick={onSaveToCollection}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200 touch-manipulation"
          >
            <Heart className="h-6 w-6 text-danger-500" />
            <span className="text-sm font-medium">Save</span>
          </button>
        </div>
      </div>
    ),
  }),

  processingSteps: (currentStep: string, progress?: number, steps?: string[]) => ({
    position: 'bottom' as const,
    title: 'Processing Your Try-On',
    size: 'auto' as const,
    persistent: true,
    dismissible: false,
    showCloseButton: false,
    processingState: {
      stage: currentStep,
      progress,
    },
    content: (
      <div className="space-y-4">
        {steps && (
          <div className="space-y-2">
            {steps.map((step, index) => (
              <div key={step} className="flex items-center gap-3">
                <div className={cn(
                  'w-2 h-2 rounded-full',
                  step === currentStep ? 'bg-primary-500 animate-pulse' : 
                  steps.indexOf(currentStep) > index ? 'bg-success-500' : 'bg-neutral-300'
                )} />
                <span className={cn(
                  'text-sm',
                  step === currentStep ? 'font-medium text-foreground' :
                  steps.indexOf(currentStep) > index ? 'text-success-600 dark:text-success-400' : 'opacity-60'
                )}>
                  {step}
                </span>
              </div>
            ))}
          </div>
        )}
        
        {progress !== undefined && (
          <div className="text-center">
            <p className="text-2xl font-bold text-primary-500">{progress}%</p>
            <p className="text-sm opacity-70">Almost there...</p>
          </div>
        )}
      </div>
    ),
  }),

  styleCustomization: (content: ReactNode, onApply: () => void, onReset?: () => void) => ({
    position: 'right' as const,
    title: 'Customize Style',
    content,
    size: 'md' as const,
    headerActions: onReset ? [
      { label: 'Reset', onClick: onReset, variant: 'ghost' as const, icon: <Palette className="h-4 w-4" /> },
    ] : undefined,
    footerActions: [
      { label: 'Apply Changes', onClick: onApply, variant: 'primary' as const },
    ],
  }),
}

// Export types
export type { Drawer, DrawerAction, DrawerPosition, DrawerSize, DrawerAnimation, DrawerType }
export { drawerVariants }