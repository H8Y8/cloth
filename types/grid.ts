// =============================================================================
// RESPONSIVE GRID SYSTEM TYPES
// Type definitions for the comprehensive grid system
// =============================================================================

// Breakpoint definitions matching task requirements
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export const BREAKPOINTS = {
  xs: 360,   // Mobile portrait
  sm: 480,   // Mobile landscape  
  md: 768,   // Tablet portrait
  lg: 1024,  // Tablet landscape / Small desktop
  xl: 1280,  // Desktop
  '2xl': 1536, // Large desktop
} as const

// Container sizes matching task requirements
export const CONTAINER_SIZES = {
  sm: 640,
  md: 720,   // Task requirement
  lg: 960,   // Task requirement
  xl: 1140,  // Task requirement
  '2xl': 1320, // Task requirement
} as const

// Grid system types
export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 'full'

export type ResponsiveValue<T> = T | Partial<Record<Breakpoint, T>>

export interface ResponsiveGridColumns {
  xs?: GridColumns
  sm?: GridColumns
  md?: GridColumns
  lg?: GridColumns
  xl?: GridColumns
  '2xl'?: GridColumns
}

// Spacing system based on 8px grid
export type SpacingScale = 
  | 'none' | '0'
  | 'xs' | '1' | '2' 
  | 'sm' | '3' | '4'
  | 'default' | '6'
  | 'md' | '8'
  | 'lg' | '12' 
  | 'xl' | '16'
  | 'touch'        // 12px - thumb-friendly
  | 'touch-lg'     // 16px
  | 'card'         // 24px - card internal spacing requirement

// Container size variants
export type ContainerSize = 'default' | 'full' | 'sm' | 'md' | 'lg' | 'xl'

// Container padding variants matching task requirements
export type ContainerPadding = 
  | 'none' 
  | 'sm'
  | 'default'      // Mobile: 20px, Desktop: 96px
  | 'lg'
  | 'xl'

// Alignment options
export type FlexAlignment = 'start' | 'end' | 'center' | 'baseline' | 'stretch'
export type FlexJustification = 'start' | 'end' | 'center' | 'between' | 'around' | 'evenly'
export type FlexDirection = 'row' | 'row-reverse' | 'col' | 'col-reverse'
export type FlexWrap = 'nowrap' | 'wrap' | 'wrap-reverse'

// Grid item order
export type GridOrder = 
  | 'first' | 'last' | 'none'
  | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12

export interface ResponsiveGridOrder {
  xs?: GridOrder
  sm?: GridOrder
  md?: GridOrder
  lg?: GridOrder
  xl?: GridOrder
  '2xl'?: GridOrder
}

// Scroll behavior
export type ScrollSnap = 'none' | 'start' | 'center' | 'end' | 'both'

// Touch target compliance (iOS guidelines)
export const TOUCH_TARGETS = {
  minimum: 44,      // 44px - iOS minimum 
  comfortable: 48,  // 48px - comfortable
  large: 56,        // 56px - primary actions
} as const

export type TouchTargetSize = keyof typeof TOUCH_TARGETS

// Layout patterns for virtual try-on app
export type LayoutPattern = 
  | 'homepage'           // Hero + 3-step + trust + CTA
  | 'workroom'          // Three-panel layout
  | 'results'           // Large display + sidebar
  | 'import'            // Form + preview
  | 'collections'       // Grid + filters
  | 'centered'          // Single centered content
  | 'split'             // Two-column equal
  | 'sidebar-left'      // Content + left sidebar
  | 'sidebar-right'     // Content + right sidebar

// Device-specific optimizations
export interface DeviceOptimizations {
  // iOS Safari specific
  safeArea: boolean
  preventZoom: boolean
  touchCallout: boolean
  userSelect: boolean
  
  // PWA optimizations  
  overscrollBehavior: boolean
  touchAction: 'auto' | 'none' | 'manipulation'
  webkitOverflowScrolling: boolean
}

// Grid performance hints
export interface GridPerformanceHints {
  // CSS containment
  contain: boolean
  
  // GPU acceleration
  willChange: boolean
  
  // Virtual scrolling
  virtualized: boolean
  
  // Lazy loading
  lazyLoad: boolean
}

// Accessibility preferences
export interface AccessibilityConfig {
  // Focus management
  focusTrapping: boolean
  focusVisible: boolean
  
  // Motion preferences
  respectReducedMotion: boolean
  
  // Screen reader support
  landmarks: boolean
  skipLinks: boolean
  
  // High contrast support
  highContrastMode: boolean
}

// Layout context for components
export interface LayoutContext {
  breakpoint: Breakpoint
  containerWidth: number
  isTouch: boolean
  isIOSSafari: boolean
  safeAreaInsets: {
    top: number
    right: number  
    bottom: number
    left: number
  }
  performance: GridPerformanceHints
  accessibility: AccessibilityConfig
}

// Component prop interfaces extending HTML attributes
export interface BaseGridProps {
  className?: string
  'data-testid'?: string
}

// Event handlers for responsive behavior
export interface ResponsiveEventHandlers {
  onBreakpointChange?: (breakpoint: Breakpoint) => void
  onResize?: (dimensions: { width: number; height: number }) => void
  onOrientationChange?: (orientation: 'portrait' | 'landscape') => void
}

// Animation and transition preferences
export interface AnimationPreferences {
  duration: 'instant' | 'fast' | 'normal' | 'moderate' | 'slow'
  easing: 'smooth' | 'ios' | 'linear' | 'ease-in' | 'ease-out'
  respectMotionPreference: boolean
}

// Grid debugging and development helpers
export interface GridDevTools {
  showGridLines: boolean
  showBreakpointIndicator: boolean
  logResponsiveChanges: boolean
  validateAccessibility: boolean
}

// Export utility type for creating responsive props
export type MakeResponsive<T> = T | Partial<Record<Breakpoint, T>>

// Common responsive props that many components will use
export interface CommonResponsiveProps {
  responsive?: boolean
  breakpoints?: Partial<Record<Breakpoint, any>>
  hideOn?: Breakpoint[]
  showOn?: Breakpoint[]
}

// Validation schemas for runtime checking (can be used with zod)
export const GridColumnSchema = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'full'] as const
export const BreakpointSchema = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
export const SpacingSchema = [
  'none', '0', 'xs', '1', '2', 'sm', '3', '4', 
  'default', '6', 'md', '8', 'lg', '12', 'xl', '16',
  'touch', 'touch-lg', 'card'
] as const

// Type guards for runtime validation
export const isBreakpoint = (value: any): value is Breakpoint => 
  BreakpointSchema.includes(value)

export const isGridColumns = (value: any): value is GridColumns =>
  GridColumnSchema.includes(value)

export const isSpacing = (value: any): value is SpacingScale =>
  SpacingSchema.includes(value)

// Utility functions for working with responsive values
export const getValueForBreakpoint = <T>(
  responsiveValue: ResponsiveValue<T>,
  breakpoint: Breakpoint,
  fallback?: T
): T => {
  if (typeof responsiveValue !== 'object' || responsiveValue === null) {
    return responsiveValue as T
  }
  
  // Check for exact breakpoint match first
  if (breakpoint in responsiveValue) {
    return (responsiveValue as any)[breakpoint]
  }
  
  // Fall back through smaller breakpoints
  const breakpointOrder: Breakpoint[] = ['2xl', 'xl', 'lg', 'md', 'sm', 'xs']
  const currentIndex = breakpointOrder.indexOf(breakpoint)
  
  for (let i = currentIndex; i < breakpointOrder.length; i++) {
    const bp = breakpointOrder[i]
    if (bp in responsiveValue) {
      return (responsiveValue as any)[bp]
    }
  }
  
  return fallback as T
}

// CSS class generation helpers
export const generateResponsiveClasses = (
  property: string,
  values: ResponsiveValue<string>,
  prefix: string = ''
): string[] => {
  if (typeof values !== 'object' || values === null) {
    return [`${prefix}${property}-${values}`]
  }
  
  const classes: string[] = []
  
  Object.entries(values).forEach(([breakpoint, value]) => {
    if (value !== undefined) {
      const bpPrefix = breakpoint === 'xs' ? '' : `${breakpoint}:`
      classes.push(`${bpPrefix}${prefix}${property}-${value}`)
    }
  })
  
  return classes
}