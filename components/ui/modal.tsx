'use client'

import { 
  useState, 
  useEffect, 
  createContext, 
  useContext, 
  ReactNode, 
  useRef, 
  useCallback,
  Fragment 
} from 'react'
import { createPortal } from 'react-dom'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { addTouchFeedback, triggerHapticFeedback } from '../../lib/touch-utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { 
  X, AlertTriangle, Info, CheckCircle, Upload, Camera, 
  Share2, Download, Settings, User, Image as ImageIcon,
  Sparkles, Zap, RefreshCw, Eye, Star
} from 'lucide-react'

// Modal Types & Variants
type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full' | 'auto'
type ModalPosition = 'center' | 'top' | 'bottom'
type ModalAnimation = 'scale' | 'slide' | 'fade' | 'blur'
type ModalType = 'default' | 'confirmation' | 'information' | 'celebration' | 'error' | 'fullscreen'

interface ModalAction {
  label: string
  onClick: () => void
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost'
  icon?: React.ReactNode
  loading?: boolean
  disabled?: boolean
}

interface Modal {
  id: string
  type: ModalType
  title?: string
  description?: string
  content?: ReactNode
  actions?: ModalAction[]
  size?: ModalSize
  position?: ModalPosition
  animation?: ModalAnimation
  dismissible?: boolean
  persistent?: boolean
  showCloseButton?: boolean
  backdrop?: boolean
  className?: string
  onClose?: () => void
  // Virtual Try-On Specific
  imagePreview?: {
    before?: string
    after?: string
    processing?: boolean
  }
  processingData?: {
    stage: string
    progress?: number
    eta?: number
  }
}

interface ModalContextValue {
  modals: Modal[]
  openModal: (modal: Omit<Modal, 'id'>) => string
  closeModal: (id: string) => void
  closeAll: () => void
  updateModal: (id: string, updates: Partial<Modal>) => void
}

const ModalContext = createContext<ModalContextValue | null>(null)

// Modal Variants System
const modalVariants = cva(
  [
    // Base modal styles with glassmorphism
    'relative glass-card backdrop-blur-xl border border-glass-border',
    'bg-surface/95 text-foreground shadow-2xl',
    'transform-gpu will-change-transform',
    'max-h-[90vh] overflow-hidden',
    // iOS Safari optimizations
    'backface-visibility-hidden -webkit-transform: translateZ(0)',
  ],
  {
    variants: {
      size: {
        sm: 'w-full max-w-sm mx-4',
        md: 'w-full max-w-md mx-4',
        lg: 'w-full max-w-lg mx-4',
        xl: 'w-full max-w-2xl mx-4',
        full: 'w-[95vw] h-[95vh]',
        auto: 'w-auto max-w-[90vw] mx-4',
      },
      type: {
        default: 'rounded-xl',
        confirmation: 'rounded-xl',
        information: 'rounded-xl',
        celebration: 'rounded-xl bg-gradient-to-br from-primary-50/90 via-secondary-50/90 to-primary-50/90 dark:from-primary-950/90 dark:via-secondary-950/90 dark:to-primary-950/90',
        error: 'rounded-xl border-danger-200/50 bg-danger-50/90 dark:border-danger-500/30 dark:bg-danger-950/90',
        fullscreen: 'rounded-none w-full h-full',
      },
      position: {
        center: 'self-center',
        top: 'self-start mt-16',
        bottom: 'self-end mb-16',
      },
      animation: {
        scale: 'animate-scale-in',
        slide: 'animate-slide-up',
        fade: 'animate-fade-in',
        blur: 'animate-scale-in backdrop-blur-xl',
      },
    },
    defaultVariants: {
      size: 'md',
      type: 'default',
      position: 'center',
      animation: 'scale',
    },
  }
)

const backdropVariants = cva(
  [
    'fixed inset-0 z-modal backdrop-blur-sm',
    'bg-black/50 dark:bg-black/70',
    'flex items-center justify-center p-4',
    'animate-fade-in',
  ]
)

export function useModal() {
  const context = useContext(ModalContext)
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider')
  }
  return context
}

// Enhanced Modal Provider
export function ModalProvider({ children, maxModals = 3 }: { 
  children: ReactNode
  maxModals?: number 
}) {
  const [modals, setModals] = useState<Modal[]>([])
  const { isIOSSafari } = useIOSSafari()

  const openModal = useCallback((modal: Omit<Modal, 'id'>): string => {
    const id = `modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newModal: Modal = {
      id,
      dismissible: true,
      backdrop: true,
      showCloseButton: true,
      size: 'md',
      position: 'center',
      animation: 'scale',
      ...modal,
    }
    
    setModals(prev => {
      const updated = [...prev, newModal].slice(-maxModals)
      
      // Trigger haptic feedback for important modals
      if (isIOSSafari && (modal.type === 'error' || modal.type === 'celebration')) {
        const hapticType = modal.type === 'error' ? 'medium' : 'light'
        triggerHapticFeedback(hapticType)
      }
      
      return updated
    })
    
    return id
  }, [maxModals, isIOSSafari])

  const closeModal = useCallback((id: string) => {
    const modal = modals.find(m => m.id === id)
    modal?.onClose?.()
    
    setModals(prev => prev.filter(modal => modal.id !== id))
  }, [modals])

  const closeAll = useCallback(() => {
    modals.forEach(modal => modal.onClose?.())
    setModals([])
  }, [modals])

  const updateModal = useCallback((id: string, updates: Partial<Modal>) => {
    setModals(prev => prev.map(modal => 
      modal.id === id ? { ...modal, ...updates } : modal
    ))
  }, [])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modals.length > 0) {
        const topModal = modals[modals.length - 1]
        if (topModal.dismissible) {
          closeModal(topModal.id)
        }
      }
    }

    if (modals.length > 0) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [modals, closeModal])

  return (
    <ModalContext.Provider value={{
      modals,
      openModal,
      closeModal, 
      closeAll,
      updateModal,
    }}>
      {children}
    </ModalContext.Provider>
  )
}

// Focus Trap Component
function FocusTrap({ children, active }: { children: ReactNode; active: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!active || !containerRef.current) return

    // Save previous focus
    previousFocusRef.current = document.activeElement as HTMLElement

    // Focus first focusable element
    const focusableElements = containerRef.current.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const firstFocusable = focusableElements[0] as HTMLElement
    firstFocusable?.focus()

    // Trap focus within modal
    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      const focusableArray = Array.from(focusableElements) as HTMLElement[]
      const firstElement = focusableArray[0]
      const lastElement = focusableArray[focusableArray.length - 1]

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement?.focus()
          e.preventDefault()
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement?.focus()
          e.preventDefault()
        }
      }
    }

    document.addEventListener('keydown', handleTabKey)

    return () => {
      document.removeEventListener('keydown', handleTabKey)
      // Restore previous focus
      if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
        previousFocusRef.current.focus()
      }
    }
  }, [active])

  return <div ref={containerRef}>{children}</div>
}

// Individual Modal Component
function ModalItem({ modal, isTop }: { modal: Modal; isTop: boolean }) {
  const { closeModal } = useModal()
  const [isClosing, setIsClosing] = useState(false)
  const modalRef = useRef<HTMLDivElement>(null)

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && modal.dismissible && !modal.persistent) {
      handleClose()
    }
  }

  const handleClose = () => {
    if (isClosing || modal.persistent) return
    
    setIsClosing(true)
    
    // Small delay for exit animation
    setTimeout(() => {
      closeModal(modal.id)
    }, 200)
  }

  // Default actions based on type
  const getDefaultActions = (): ModalAction[] => {
    switch (modal.type) {
      case 'confirmation':
        return [
          { label: 'Cancel', onClick: handleClose, variant: 'ghost' },
          { label: 'Confirm', onClick: handleClose, variant: 'primary' },
        ]
      case 'error':
        return [
          { label: 'Dismiss', onClick: handleClose, variant: 'primary' },
        ]
      case 'information':
        return [
          { label: 'Got it', onClick: handleClose, variant: 'primary' },
        ]
      default:
        return []
    }
  }

  const actions = modal.actions || getDefaultActions()

  // Type-specific icons
  const getTypeIcon = () => {
    switch (modal.type) {
      case 'confirmation':
        return <AlertTriangle className="h-6 w-6 text-warning-500" />
      case 'information':
        return <Info className="h-6 w-6 text-info-500" />
      case 'celebration':
        return <Sparkles className="h-6 w-6 text-primary-500 animate-bounce-gentle" />
      case 'error':
        return <AlertTriangle className="h-6 w-6 text-danger-500" />
      default:
        return null
    }
  }

  const typeIcon = getTypeIcon()

  return (
    <div
      className={cn(
        backdropVariants(),
        isClosing && 'animate-fade-out',
        !isTop && 'bg-transparent backdrop-blur-none' // Only top modal has backdrop
      )}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={modal.title ? `${modal.id}-title` : undefined}
      aria-describedby={modal.description ? `${modal.id}-description` : undefined}
    >
      <FocusTrap active={isTop}>
        <div
          ref={modalRef}
          className={cn(
            modalVariants({
              size: modal.size,
              type: modal.type,
              position: modal.position,
              animation: isClosing ? undefined : modal.animation,
            }),
            isClosing && 'animate-scale-out opacity-0',
            modal.className
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          {(modal.title || modal.showCloseButton) && (
            <div className="flex items-center justify-between p-6 pb-4">
              <div className="flex items-center gap-3">
                {typeIcon}
                <div>
                  {modal.title && (
                    <h2 
                      id={`${modal.id}-title`}
                      className="text-lg font-semibold leading-tight"
                    >
                      {modal.title}
                    </h2>
                  )}
                  {modal.description && (
                    <p 
                      id={`${modal.id}-description`}
                      className="mt-1 text-sm opacity-70"
                    >
                      {modal.description}
                    </p>
                  )}
                </div>
              </div>
              
              {modal.showCloseButton && modal.dismissible && !modal.persistent && (
                <button
                  type="button"
                  className={cn(
                    'flex-shrink-0 rounded-lg p-2 transition-colors duration-200',
                    'hover:bg-black/10 active:bg-black/20',
                    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                    'dark:hover:bg-white/10 dark:active:bg-white/20'
                  )}
                  onClick={handleClose}
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          )}

          {/* Content */}
          <div className={cn(
            'flex-1 overflow-auto',
            modal.title || modal.showCloseButton ? 'px-6 pb-4' : 'p-6'
          )}>
            {modal.content}
            
            {/* Processing State */}
            {modal.processingData && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 animate-spin text-primary-500" />
                  <span className="text-sm font-medium">{modal.processingData.stage}</span>
                </div>
                
                {modal.processingData.progress !== undefined && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs opacity-70">
                      <span>{Math.round(modal.processingData.progress)}% complete</span>
                      {modal.processingData.eta && (
                        <span>~{modal.processingData.eta}s remaining</span>
                      )}
                    </div>
                    <div className="h-2 bg-black/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary-500 transition-all duration-300 ease-out rounded-full"
                        style={{ 
                          width: `${Math.min(100, Math.max(0, modal.processingData.progress))}%` 
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Image Preview */}
            {modal.imagePreview && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {modal.imagePreview.before && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium opacity-70">Before</p>
                      <div className="relative aspect-square rounded-lg overflow-hidden">
                        <img
                          src={modal.imagePreview.before}
                          alt="Before"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                  
                  {modal.imagePreview.after ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium opacity-70">After</p>
                      <div className="relative aspect-square rounded-lg overflow-hidden">
                        <img
                          src={modal.imagePreview.after}
                          alt="After"
                          className="w-full h-full object-cover animate-tryon-reveal"
                        />
                        {/* Celebration overlay for successful try-on */}
                        <div className="absolute top-2 right-2 animate-bounce-gentle">
                          <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        </div>
                      </div>
                    </div>
                  ) : modal.imagePreview.processing ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium opacity-70">Processing...</p>
                      <div className="aspect-square rounded-lg border-2 border-dashed border-neutral-300 dark:border-neutral-600 flex items-center justify-center bg-neutral-100 dark:bg-neutral-800">
                        <div className="text-center space-y-2">
                          <RefreshCw className="h-8 w-8 mx-auto animate-spin text-primary-500" />
                          <p className="text-sm opacity-70">Generating result...</p>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          {actions.length > 0 && (
            <div className="flex flex-wrap gap-2 p-6 pt-4 border-t border-border/50">
              <div className="flex gap-2 ml-auto">
                {actions.map((action, index) => (
                  <button
                    key={index}
                    type="button"
                    disabled={action.disabled || action.loading}
                    className={cn(
                      'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                      'transition-all duration-200 touch-manipulation',
                      'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                      {
                        primary: 'bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700',
                        secondary: 'bg-secondary-500 text-white hover:bg-secondary-600 active:bg-secondary-700',
                        destructive: 'bg-danger-500 text-white hover:bg-danger-600 active:bg-danger-700',
                        ghost: 'bg-transparent hover:bg-black/10 dark:hover:bg-white/10',
                      }[action.variant || 'primary']
                    )}
                    onClick={action.onClick}
                  >
                    {action.loading && (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    )}
                    {!action.loading && action.icon && (
                      <span className="flex-shrink-0">{action.icon}</span>
                    )}
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </FocusTrap>
    </div>
  )
}

// Modal Container (renders all modals)
export function ModalContainer() {
  const { modals } = useModal()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted || modals.length === 0) return null

  return createPortal(
    <Fragment>
      {modals.map((modal, index) => (
        <ModalItem
          key={modal.id}
          modal={modal}
          isTop={index === modals.length - 1}
        />
      ))}
    </Fragment>,
    document.body
  )
}

// Enhanced Modal Helpers with Virtual Try-On Presets
export const modal = {
  confirmation: (title: string, description: string, onConfirm: () => void, onCancel?: () => void) => ({
    type: 'confirmation' as const,
    title,
    description,
    actions: [
      { label: 'Cancel', onClick: onCancel || (() => {}), variant: 'ghost' as const },
      { label: 'Confirm', onClick: onConfirm, variant: 'primary' as const },
    ],
  }),

  information: (title: string, content: ReactNode, onClose?: () => void) => ({
    type: 'information' as const,
    title,
    content,
    onClose,
  }),

  error: (title: string, description: string, onRetry?: () => void) => ({
    type: 'error' as const,
    title,
    description,
    actions: onRetry ? [
      { label: 'Dismiss', onClick: () => {}, variant: 'ghost' as const },
      { label: 'Retry', onClick: onRetry, variant: 'primary' as const },
    ] : undefined,
  }),

  celebration: (title: string, content: ReactNode, actions?: ModalAction[]) => ({
    type: 'celebration' as const,
    title,
    content,
    actions: actions || [
      { label: 'Amazing!', onClick: () => {}, variant: 'primary' as const },
    ],
  }),

  // Virtual Try-On Specific Presets
  tryOnResult: (beforeImage: string, afterImage: string, onShare: () => void, onDownload: () => void) => ({
    type: 'celebration' as const,
    title: 'Try-on Complete!',
    size: 'lg' as const,
    imagePreview: {
      before: beforeImage,
      after: afterImage,
    },
    actions: [
      { label: 'Share', onClick: onShare, icon: <Share2 className="h-4 w-4" />, variant: 'secondary' as const },
      { label: 'Download', onClick: onDownload, icon: <Download className="h-4 w-4" />, variant: 'primary' as const },
    ],
  }),

  processing: (stage: string, progress?: number, eta?: number) => ({
    type: 'default' as const,
    title: 'Processing Your Try-On',
    persistent: true,
    dismissible: false,
    showCloseButton: false,
    processingData: {
      stage,
      progress,
      eta,
    },
  }),

  imagePreview: (imageUrl: string, onConfirm: () => void, onReplace: () => void) => ({
    type: 'default' as const,
    title: 'Confirm Image',
    content: (
      <div className="space-y-4">
        <div className="aspect-square rounded-lg overflow-hidden">
          <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
        </div>
        <p className="text-sm opacity-70 text-center">
          This image will be used for your virtual try-on
        </p>
      </div>
    ),
    actions: [
      { label: 'Choose Different', onClick: onReplace, icon: <Camera className="h-4 w-4" />, variant: 'ghost' as const },
      { label: 'Use This Image', onClick: onConfirm, variant: 'primary' as const },
    ],
  }),

  uploadOptions: (onCamera: () => void, onUpload: () => void, onClose: () => void) => ({
    type: 'default' as const,
    title: 'Add Your Photo',
    size: 'sm' as const,
    content: (
      <div className="space-y-4">
        <p className="text-sm opacity-70">
          Choose how you'd like to add your photo for the virtual try-on
        </p>
        <div className="grid gap-3">
          <button
            className="flex items-center gap-3 p-4 rounded-lg border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            onClick={onCamera}
          >
            <Camera className="h-5 w-5 text-primary-500" />
            <div className="text-left">
              <p className="font-medium">Take Photo</p>
              <p className="text-xs opacity-70">Use your camera</p>
            </div>
          </button>
          <button
            className="flex items-center gap-3 p-4 rounded-lg border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            onClick={onUpload}
          >
            <Upload className="h-5 w-5 text-secondary-500" />
            <div className="text-left">
              <p className="font-medium">Upload Photo</p>
              <p className="text-xs opacity-70">From your device</p>
            </div>
          </button>
        </div>
      </div>
    ),
    showCloseButton: true,
    onClose,
  }),

  fullscreen: (content: ReactNode, onClose?: () => void) => ({
    type: 'fullscreen' as const,
    content,
    size: 'full' as const,
    showCloseButton: true,
    onClose,
  }),
}

// Export types
export type { Modal, ModalAction, ModalSize, ModalPosition, ModalAnimation, ModalType }
export { modalVariants }