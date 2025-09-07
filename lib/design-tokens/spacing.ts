/**
 * Spacing Design Tokens
 * 
 * 8px grid-based spacing system for AI Virtual Try-On application
 * - Consistent spacing scale based on 8px base unit
 * - Mobile-optimized touch targets
 * - Semantic spacing for different contexts
 * - iOS safe area integration
 */

// Base spacing unit (8px)
const BASE_UNIT = 8

// Core spacing scale (8px grid system)
export const spacing = {
  px: '1px',
  0: '0',
  0.5: '0.125rem',    // 2px
  1: '0.25rem',       // 4px  - BASE_UNIT / 2
  1.5: '0.375rem',    // 6px
  2: '0.5rem',        // 8px  - BASE_UNIT
  2.5: '0.625rem',    // 10px
  3: '0.75rem',       // 12px - BASE_UNIT * 1.5
  3.5: '0.875rem',    // 14px
  4: '1rem',          // 16px - BASE_UNIT * 2
  5: '1.25rem',       // 20px
  6: '1.5rem',        // 24px - BASE_UNIT * 3
  7: '1.75rem',       // 28px
  8: '2rem',          // 32px - BASE_UNIT * 4
  9: '2.25rem',       // 36px
  10: '2.5rem',       // 40px - BASE_UNIT * 5
  11: '2.75rem',      // 44px
  12: '3rem',         // 48px - BASE_UNIT * 6
  14: '3.5rem',       // 56px
  16: '4rem',         // 64px - BASE_UNIT * 8
  20: '5rem',         // 80px - BASE_UNIT * 10
  24: '6rem',         // 96px - BASE_UNIT * 12
  28: '7rem',         // 112px
  32: '8rem',         // 128px - BASE_UNIT * 16
  36: '9rem',         // 144px
  40: '10rem',        // 160px - BASE_UNIT * 20
  44: '11rem',        // 176px
  48: '12rem',        // 192px - BASE_UNIT * 24
  52: '13rem',        // 208px
  56: '14rem',        // 224px
  60: '15rem',        // 240px
  64: '16rem',        // 256px - BASE_UNIT * 32
  72: '18rem',        // 288px
  80: '20rem',        // 320px
  96: '24rem',        // 384px
} as const

// Semantic spacing for specific contexts
export const semanticSpacing = {
  // Component spacing
  component: {
    none: spacing[0],
    xs: spacing[1],        // 4px - Tight internal spacing
    sm: spacing[2],        // 8px - Default internal spacing
    base: spacing[4],      // 16px - Standard component spacing
    md: spacing[6],        // 24px - Medium component spacing
    lg: spacing[8],        // 32px - Large component spacing
    xl: spacing[12],       // 48px - Extra large spacing
    '2xl': spacing[16],    // 64px - Section spacing
    '3xl': spacing[24],    // 96px - Hero spacing
  },

  // Layout spacing
  layout: {
    none: spacing[0],
    xs: spacing[2],        // 8px - Minimal layout spacing
    sm: spacing[4],        // 16px - Small layout spacing
    base: spacing[6],      // 24px - Default layout spacing
    md: spacing[8],        // 32px - Medium layout spacing
    lg: spacing[12],       // 48px - Large layout spacing
    xl: spacing[16],       // 64px - Extra large layout spacing
    '2xl': spacing[24],    // 96px - Major section spacing
    '3xl': spacing[32],    // 128px - Page section spacing
  },

  // Touch targets (iOS optimized)
  touch: {
    minimum: spacing[11],  // 44px - iOS minimum touch target
    comfortable: spacing[12], // 48px - Comfortable touch target
    large: spacing[14],    // 56px - Large touch target for primary actions
  },

  // Content spacing
  content: {
    none: spacing[0],
    tight: spacing[2],     // 8px - Tight content spacing
    base: spacing[4],      // 16px - Default content spacing
    relaxed: spacing[6],   // 24px - Relaxed content spacing
    loose: spacing[8],     // 32px - Loose content spacing
  },

  // Form spacing
  form: {
    field: spacing[4],     // 16px - Between form fields
    group: spacing[6],     // 24px - Between form groups
    section: spacing[8],   // 32px - Between form sections
    label: spacing[1],     // 4px - Label to input spacing
    helper: spacing[1],    // 4px - Input to helper text
    error: spacing[1],     // 4px - Input to error message
  },

  // Card spacing
  card: {
    padding: {
      sm: spacing[4],      // 16px - Small card padding
      base: spacing[6],    // 24px - Default card padding
      lg: spacing[8],      // 32px - Large card padding
    },
    gap: {
      sm: spacing[3],      // 12px - Small card gap
      base: spacing[4],    // 16px - Default card gap
      lg: spacing[6],      // 24px - Large card gap
    },
  },

  // Navigation spacing
  navigation: {
    item: spacing[3],      // 12px - Navigation item padding
    group: spacing[6],     // 24px - Between navigation groups
    section: spacing[8],   // 32px - Between navigation sections
  },

  // Modal/Dialog spacing
  modal: {
    padding: spacing[6],   // 24px - Modal content padding
    margin: spacing[4],    // 16px - Modal edge margin
    header: spacing[6],    // 24px - Modal header spacing
    footer: spacing[6],    // 24px - Modal footer spacing
  },
} as const

// iOS Safe Area Spacing (PWA optimized)
export const safeAreaSpacing = {
  // Safe area insets as CSS custom properties
  top: 'var(--safe-area-top, 0px)',
  bottom: 'var(--safe-area-bottom, 0px)',
  left: 'var(--safe-area-left, 0px)',
  right: 'var(--safe-area-right, 0px)',

  // Combined spacing with safe areas
  paddingTop: `calc(${spacing[4]} + var(--safe-area-top, 0px))`,
  paddingBottom: `calc(${spacing[4]} + var(--safe-area-bottom, 0px))`,
  paddingLeft: `calc(${spacing[4]} + var(--safe-area-left, 0px))`,
  paddingRight: `calc(${spacing[4]} + var(--safe-area-right, 0px))`,

  // Status bar specific spacing
  statusBar: 'var(--safe-area-top, 20px)',
  homeIndicator: 'var(--safe-area-bottom, 34px)',
} as const

// Grid and Layout Containers
export const containers = {
  // Container max-widths
  sm: '640px',   // Small container
  md: '768px',   // Medium container  
  lg: '1024px',  // Large container
  xl: '1280px',  // Extra large container
  '2xl': '1536px', // 2X large container

  // Container padding
  padding: {
    mobile: spacing[4],    // 16px on mobile
    tablet: spacing[6],    // 24px on tablet
    desktop: spacing[8],   // 32px on desktop
  },

  // Grid gaps
  grid: {
    none: spacing[0],
    xs: spacing[2],        // 8px grid gap
    sm: spacing[3],        // 12px grid gap
    base: spacing[4],      // 16px grid gap
    md: spacing[6],        // 24px grid gap
    lg: spacing[8],        // 32px grid gap
    xl: spacing[12],       // 48px grid gap
  },
} as const

// Virtual Try-On Specific Spacing
export const tryonSpacing = {
  // Camera/Upload area spacing
  camera: {
    padding: spacing[8],     // 32px - Camera area padding
    margin: spacing[4],      // 16px - Camera area margin
    controls: spacing[6],    // 24px - Between camera controls
  },

  // Image preview spacing
  preview: {
    padding: spacing[4],     // 16px - Preview area padding
    gap: spacing[3],         // 12px - Between preview images
    controls: spacing[4],    // 16px - Preview controls spacing
  },

  // Processing overlay spacing
  processing: {
    padding: spacing[8],     // 32px - Processing overlay padding
    content: spacing[6],     // 24px - Processing content spacing
    progress: spacing[4],    // 16px - Progress indicator spacing
  },

  // Result gallery spacing
  gallery: {
    padding: spacing[4],     // 16px - Gallery padding
    gap: spacing[2],         // 8px - Between gallery items
    controls: spacing[6],    // 24px - Gallery controls spacing
  },
} as const

// CSS Custom Properties for Spacing
export const spacingVariables = {
  // Base spacing scale
  '--spacing-px': spacing.px,
  '--spacing-0': spacing[0],
  '--spacing-0-5': spacing[0.5],
  '--spacing-1': spacing[1],
  '--spacing-1-5': spacing[1.5],
  '--spacing-2': spacing[2],
  '--spacing-2-5': spacing[2.5],
  '--spacing-3': spacing[3],
  '--spacing-3-5': spacing[3.5],
  '--spacing-4': spacing[4],
  '--spacing-5': spacing[5],
  '--spacing-6': spacing[6],
  '--spacing-7': spacing[7],
  '--spacing-8': spacing[8],
  '--spacing-9': spacing[9],
  '--spacing-10': spacing[10],
  '--spacing-11': spacing[11],
  '--spacing-12': spacing[12],
  '--spacing-14': spacing[14],
  '--spacing-16': spacing[16],
  '--spacing-20': spacing[20],
  '--spacing-24': spacing[24],
  '--spacing-32': spacing[32],
  '--spacing-40': spacing[40],
  '--spacing-48': spacing[48],
  '--spacing-64': spacing[64],

  // Semantic spacing
  '--spacing-component-xs': semanticSpacing.component.xs,
  '--spacing-component-sm': semanticSpacing.component.sm,
  '--spacing-component-base': semanticSpacing.component.base,
  '--spacing-component-lg': semanticSpacing.component.lg,
  '--spacing-component-xl': semanticSpacing.component.xl,

  '--spacing-layout-sm': semanticSpacing.layout.sm,
  '--spacing-layout-base': semanticSpacing.layout.base,
  '--spacing-layout-lg': semanticSpacing.layout.lg,
  '--spacing-layout-xl': semanticSpacing.layout.xl,

  '--spacing-touch-minimum': semanticSpacing.touch.minimum,
  '--spacing-touch-comfortable': semanticSpacing.touch.comfortable,
  '--spacing-touch-large': semanticSpacing.touch.large,

  // Container spacing
  '--container-padding-mobile': containers.padding.mobile,
  '--container-padding-tablet': containers.padding.tablet,
  '--container-padding-desktop': containers.padding.desktop,

  // Safe area spacing
  '--safe-area-top': safeAreaSpacing.top,
  '--safe-area-bottom': safeAreaSpacing.bottom,
  '--safe-area-left': safeAreaSpacing.left,
  '--safe-area-right': safeAreaSpacing.right,
} as const

// Responsive spacing utilities
export const responsiveSpacing = {
  // Mobile-first breakpoint spacing
  mobile: {
    container: containers.padding.mobile,
    section: semanticSpacing.layout.base,
    component: semanticSpacing.component.sm,
  },
  
  tablet: {
    container: containers.padding.tablet,
    section: semanticSpacing.layout.lg,
    component: semanticSpacing.component.base,
  },
  
  desktop: {
    container: containers.padding.desktop,
    section: semanticSpacing.layout.xl,
    component: semanticSpacing.component.lg,
  },
} as const

// Utility functions for spacing calculations
export const spacingUtils = {
  // Convert spacing to pixels for calculations
  toPx: (spacingKey: keyof typeof spacing): number => {
    const remValue = parseFloat(spacing[spacingKey].replace('rem', ''))
    return remValue * 16 // Assuming 16px = 1rem
  },

  // Create responsive spacing with safe areas
  withSafeArea: (base: string, position: 'top' | 'bottom' | 'left' | 'right') => {
    return `calc(${base} + var(--safe-area-${position}, 0px))`
  },

  // Create touch-friendly spacing
  touchFriendly: (minSize: string = semanticSpacing.touch.minimum) => {
    return `max(${minSize}, env(safe-area-inset-bottom))`
  },
} as const

export type SpacingKey = keyof typeof spacing
export type SemanticSpacingCategory = keyof typeof semanticSpacing
export type ContainerSize = keyof typeof containers