/**
 * Button System Type Definitions
 * Comprehensive type definitions for the AI Virtual Try-On Button System
 */

import { ButtonHTMLAttributes, ReactNode } from 'react'
import { VariantProps } from 'class-variance-authority'
import { buttonVariants, tryOnPresets } from '../components/ui/button'

// Base button variant types
export type ButtonVariant = 
  | 'primary'
  | 'secondary' 
  | 'tertiary'
  | 'destructive'
  | 'ghost'
  | 'outline'
  | 'link'
  | 'glass'
  | 'gradient'
  | 'default' // Legacy support

// Button size types with touch target compliance
export type ButtonSize = 
  | 'sm'      // 44×44px minimum (iOS compliant)
  | 'md'      // 44×44px minimum (default)
  | 'lg'      // 48×48px comfortable
  | 'xl'      // 56×56px large touch target
  | 'icon-sm' // 44×44px icon only
  | 'icon-md' // 44×44px icon only
  | 'icon-lg' // 48×48px icon only
  | 'icon-xl' // 56×56px icon only
  | 'default' // Legacy support
  | 'icon'    // Legacy support

// Virtual try-on specific button types
export type TryOnVariant = keyof typeof tryOnPresets

// Icon position options
export type IconPosition = 'left' | 'right'

// Haptic feedback intensity for iOS Safari
export type HapticFeedbackType = 'light' | 'medium' | 'heavy'

// Loading message stages for complex operations
export interface LoadingStages {
  /** Array of loading messages for different stages */
  stages: string[]
  /** Current active stage index */
  currentStage: number
}

// Button state management
export interface ButtonState {
  /** Whether button is in loading state */
  loading: boolean
  /** Whether button is in success state */
  success: boolean
  /** Whether button is disabled */
  disabled: boolean
  /** Progress percentage for loading indicator */
  progress?: number
}

// Animation and effect options
export interface ButtonAnimations {
  /** Show pulsing animation for attention */
  pulse?: boolean
  /** Show floating animation */
  float?: boolean
  /** Enable touch feedback animations */
  touchFeedback?: boolean
  /** Enable haptic feedback on iOS */
  hapticFeedback?: boolean
}

// Accessibility and interaction options
export interface ButtonAccessibility {
  /** Custom aria-label for screen readers */
  ariaLabel?: string
  /** Tooltip text on hover */
  tooltip?: string
  /** Keyboard shortcut display */
  shortcut?: string
  /** Auto-focus on component mount */
  autoFocus?: boolean
  /** Form identifier for form association */
  form?: string
}

// Complete button props interface
export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants>,
    ButtonAnimations,
    ButtonAccessibility {
  // Content and layout
  children?: ReactNode
  fullWidth?: boolean
  
  // Visual variants
  variant?: ButtonVariant
  size?: ButtonSize
  
  // State management
  loading?: boolean
  success?: boolean
  
  // Icon configuration
  icon?: ReactNode
  iconPosition?: IconPosition
  
  // Virtual try-on presets
  tryOnVariant?: TryOnVariant
  
  // Loading states
  progress?: number
  loadingMessage?: string
  loadingStages?: string[]
  currentStage?: number
}

// Button theme configuration
export interface ButtonTheme {
  /** Primary brand color variants */
  primary: {
    50: string
    100: string
    200: string
    300: string
    400: string
    500: string // Default
    600: string
    700: string
    800: string
    900: string
    950: string
  }
  
  /** Secondary brand color variants */
  secondary: {
    50: string
    100: string
    200: string
    300: string
    400: string
    500: string // Default
    600: string
    700: string
    800: string
    900: string
    950: string
  }
  
  /** Semantic colors */
  semantic: {
    success: string
    warning: string
    danger: string
    info: string
  }
  
  /** Neutral colors for tertiary and ghost variants */
  neutral: {
    50: string
    100: string
    200: string
    300: string
    400: string
    500: string
    600: string
    700: string
    800: string
    900: string
    950: string
  }
  
  /** Glass effect colors */
  glass: {
    primary: string
    secondary: string
    border: string
  }
}

// Button group configuration for related actions
export interface ButtonGroup {
  /** Buttons in the group */
  buttons: ButtonProps[]
  /** Orientation of button group */
  orientation?: 'horizontal' | 'vertical'
  /** Size for all buttons in group */
  size?: ButtonSize
  /** Whether buttons should be connected visually */
  connected?: boolean
  /** Full width for the entire group */
  fullWidth?: boolean
}

// Virtual try-on flow configuration
export interface TryOnFlow {
  /** Upload/input buttons */
  input: {
    upload: ButtonProps
    camera: ButtonProps
    import: ButtonProps
  }
  
  /** Processing buttons */
  processing: {
    generate: ButtonProps
    retry: ButtonProps
  }
  
  /** Output/export buttons */
  output: {
    export: ButtonProps
    share: ButtonProps
    save: ButtonProps
    download: ButtonProps
  }
  
  /** Navigation buttons */
  navigation: {
    back: ButtonProps
    next: ButtonProps
    close: ButtonProps
  }
}

// Performance optimization options
export interface ButtonPerformance {
  /** Enable hardware acceleration */
  hardwareAcceleration?: boolean
  /** Preload assets for faster rendering */
  preloadAssets?: boolean
  /** Optimize for bundle size */
  treeShaking?: boolean
  /** Animation performance mode */
  animationMode?: 'smooth' | 'performance' | 'reduced'
}

// Mobile and responsive configuration
export interface ButtonMobile {
  /** Touch target size compliance */
  touchTarget: {
    minimum: number // 44px iOS requirement
    comfortable: number // 48px recommended
    large: number // 56px for primary actions
  }
  
  /** Safe area handling */
  safeArea: {
    top: number
    bottom: number
    left: number
    right: number
  }
  
  /** Gesture recognition */
  gestures: {
    tap: boolean
    longPress: boolean
    swipe: boolean
  }
}

// Testing and development utilities
export interface ButtonTesting {
  /** Test ID for automated testing */
  testId?: string
  /** Debug mode for development */
  debug?: boolean
  /** Performance monitoring */
  monitor?: boolean
}

// Export all types for external use
export type {
  ButtonVariant,
  ButtonSize,
  TryOnVariant,
  IconPosition,
  HapticFeedbackType,
  LoadingStages,
  ButtonState,
  ButtonAnimations,
  ButtonAccessibility,
  ButtonProps,
  ButtonTheme,
  ButtonGroup,
  TryOnFlow,
  ButtonPerformance,
  ButtonMobile,
  ButtonTesting
}

// Button variant utility types
export type ButtonVariantProps = VariantProps<typeof buttonVariants>
export type ButtonBaseProps = ButtonHTMLAttributes<HTMLButtonElement>

// Compound component types for advanced usage
export interface ButtonCompound {
  Root: React.ComponentType<ButtonProps>
  Icon: React.ComponentType<{ children: ReactNode; position?: IconPosition }>
  Text: React.ComponentType<{ children: ReactNode }>
  Shortcut: React.ComponentType<{ children: string }>
  LoadingSpinner: React.ComponentType<{ size?: 'sm' | 'md' | 'lg' }>
  SuccessCheck: React.ComponentType<{ size?: 'sm' | 'md' | 'lg' }>
  ProgressBar: React.ComponentType<{ value: number; max?: number }>
}

// Button preset configurations for common use cases
export const BUTTON_PRESETS = {
  // Primary actions
  PRIMARY_CTA: {
    variant: 'primary' as const,
    size: 'lg' as const,
    fullWidth: true,
  },
  
  // Secondary actions
  SECONDARY_ACTION: {
    variant: 'secondary' as const,
    size: 'md' as const,
  },
  
  // Danger actions
  DESTRUCTIVE_ACTION: {
    variant: 'destructive' as const,
    size: 'md' as const,
  },
  
  // Icon-only buttons
  ICON_BUTTON: {
    size: 'icon-md' as const,
    variant: 'ghost' as const,
  },
  
  // Loading states
  LOADING_BUTTON: {
    loading: true,
    disabled: true,
  },
  
  // Success states
  SUCCESS_BUTTON: {
    success: true,
    disabled: true,
  },
} as const

// Virtual try-on specific presets
export const TRYON_PRESETS = {
  UPLOAD_PHOTO: {
    tryOnVariant: 'upload' as const,
    variant: 'primary' as const,
    size: 'lg' as const,
  },
  
  GENERATE_RESULT: {
    tryOnVariant: 'generate' as const,
    variant: 'gradient' as const,
    size: 'xl' as const,
    fullWidth: true,
  },
  
  EXPORT_RESULT: {
    tryOnVariant: 'export' as const,
    variant: 'secondary' as const,
    size: 'md' as const,
  },
} as const

// Type guards for runtime type checking
export const isButtonVariant = (value: string): value is ButtonVariant => {
  return [
    'primary', 'secondary', 'tertiary', 'destructive',
    'ghost', 'outline', 'link', 'glass', 'gradient', 'default'
  ].includes(value)
}

export const isButtonSize = (value: string): value is ButtonSize => {
  return [
    'sm', 'md', 'lg', 'xl',
    'icon-sm', 'icon-md', 'icon-lg', 'icon-xl',
    'default', 'icon'
  ].includes(value)
}

export const isTryOnVariant = (value: string): value is TryOnVariant => {
  return Object.keys(tryOnPresets).includes(value)
}