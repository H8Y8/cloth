// Status & Feedback Components - Comprehensive UI System
// Built for Virtual Try-On AI Platform with iOS Safari optimization

// Toast System
export { 
  useToast, 
  ToastProvider, 
  ToastContainer,
  toast,
  toastVariants,
} from './toast'
export type { 
  Toast, 
  ToastAction, 
  ToastType, 
  ToastPosition, 
  ToastAnimation 
} from './toast'

// Modal System
export { 
  useModal, 
  ModalProvider, 
  ModalContainer,
  modal,
  modalVariants,
} from './modal'
export type { 
  Modal, 
  ModalAction, 
  ModalSize, 
  ModalPosition, 
  ModalAnimation, 
  ModalType 
} from './modal'

// Drawer System
export { 
  useDrawer, 
  DrawerProvider, 
  DrawerContainer,
  drawer,
  drawerVariants,
} from './drawer'
export type { 
  Drawer, 
  DrawerAction, 
  DrawerPosition, 
  DrawerSize, 
  DrawerAnimation, 
  DrawerType 
} from './drawer'

// Progress Indicators
export { 
  LinearProgress,
  CircularProgress,
  SteppedProgress,
  RadialProgress,
  TryOnProgress,
  progressVariants,
  progressColors,
} from './progress'
export type { 
  BaseProgressProps,
  LinearProgressProps,
  CircularProgressProps,
  SteppedProgressProps,
  RadialProgressProps,
  ProgressStep,
  ProgressVariant,
  ProgressSize,
  ProgressType,
  TryOnProgressProps,
} from './progress'

// Skeleton Loading
export { 
  Skeleton,
  TextSkeleton,
  CardSkeleton,
  GallerySkeleton,
  ListSkeleton,
  NavigationSkeleton,
  TryOnSkeleton,
  LayoutSkeleton,
  skeletonVariants,
} from './skeleton'

// Tooltip System
export { 
  Tooltip,
  TooltipProvider,
  IconTooltip,
  QualityTooltip,
  FeatureTooltip,
  tooltipPresets,
  tooltipVariants,
  arrowVariants,
} from './tooltip'
export type { 
  TooltipProps,
  TooltipPosition,
  TooltipTrigger,
  TooltipVariant,
  TooltipSize,
  IconTooltipProps,
  QualityTooltipProps,
} from './tooltip'

// Button System (existing)
export { Button, buttonVariants, tryOnPresets } from './button'
export type { ButtonProps } from './button'

// Re-export commonly used types for convenience
export type {
  // Common component props
  ReactNode,
} from 'react'

export type {
  // CVA types
  VariantProps,
} from 'class-variance-authority'

// Utility functions for status & feedback
export const statusUtils = {
  /**
   * Generate a unique ID for components
   */
  generateId: (prefix: string = 'component') => 
    `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,

  /**
   * Calculate progress percentage
   */
  calculateProgress: (current: number, total: number) => 
    Math.min(100, Math.max(0, (current / total) * 100)),

  /**
   * Format processing time
   */
  formatTime: (milliseconds: number) => {
    if (milliseconds < 1000) return `${Math.round(milliseconds)}ms`
    const seconds = milliseconds / 1000
    if (seconds < 60) return `${seconds.toFixed(1)}s`
    const minutes = Math.floor(seconds / 60)
    return `${minutes}m ${Math.round(seconds % 60)}s`
  },

  /**
   * Format file size
   */
  formatFileSize: (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
  },

  /**
   * Format cost in USD
   */
  formatCost: (usd: number) => 
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 3,
    }).format(usd),

  /**
   * Get quality score color
   */
  getQualityColor: (metric: 'lpips' | 'ssim' | 'arcface', score: number) => {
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
  },

  /**
   * Virtual Try-On processing stages
   */
  tryOnStages: [
    'Uploading image...',
    'Analyzing pose and structure...',
    'Detecting garment boundaries...',
    'Applying virtual try-on...',
    'Enhancing image quality...',
    'Finalizing result...',
  ] as const,

  /**
   * Get stage progress percentage
   */
  getStageProgress: (stage: string) => {
    const stages = statusUtils.tryOnStages
    const index = stages.findIndex(s => s === stage)
    return index >= 0 ? ((index + 1) / stages.length) * 100 : 0
  },
}

// Animation presets for consistent timing
export const animationPresets = {
  // Fast interactions (buttons, hovers)
  fast: 'duration-150',
  
  // Standard UI transitions
  normal: 'duration-200', 
  
  // Modal/drawer animations
  moderate: 'duration-300',
  
  // Loading/processing states
  slow: 'duration-500',
  
  // Celebration animations
  bounce: 'duration-1000',
  
  // Easing functions
  easing: {
    smooth: 'ease-out',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    ios: 'cubic-bezier(0.4, 0.0, 0.2, 1.0)',
  },
} as const

// Color system for consistent theming
export const colorSystem = {
  // Status colors
  status: {
    success: 'var(--color-success-500)',
    error: 'var(--color-danger-500)',
    warning: 'var(--color-warning-500)',
    info: 'var(--color-info-500)',
    processing: 'var(--color-neutral-500)',
  },
  
  // Brand colors
  brand: {
    primary: 'var(--color-primary-500)',
    secondary: 'var(--color-secondary-500)',
  },
  
  // Surface colors for glassmorphism
  glass: {
    primary: 'var(--color-glass-primary)',
    secondary: 'var(--color-glass-secondary)',
    border: 'var(--color-glass-border)',
  },
} as const

// Export theme configuration
export const themeConfig = {
  animations: animationPresets,
  colors: colorSystem,
  utils: statusUtils,
} as const

// Component composition helpers
export const composeComponents = {
  /**
   * Create a complete status flow with toast + modal + progress
   */
  createStatusFlow: (config: {
    onStart?: () => void
    onProgress?: (progress: number) => void
    onComplete?: () => void
    onError?: (error: string) => void
  }) => {
    // This would return configured component instances
    // Implementation would depend on specific use case
    return config
  },

  /**
   * Create a try-on workflow with all status components
   */
  createTryOnWorkflow: (config: {
    stages: string[]
    onStageChange?: (stage: string, progress: number) => void
    onComplete?: (result: any) => void
  }) => {
    // This would orchestrate the complete try-on UI flow
    return config
  },
}