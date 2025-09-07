/**
 * Design Tokens Index
 * 
 * Centralized export of all design tokens for AI Virtual Try-On application
 * - Colors, Typography, Spacing, and Effects
 * - CSS custom properties generation
 * - Type definitions and utilities
 */

export * from './colors'
export * from './typography'
export * from './spacing'
export * from './effects'

import { colors, cssVariables as colorVariables, accessiblePairs } from './colors'
import { typography, typographyVariables, fontOptimization } from './typography'
import { spacing, semanticSpacing, spacingVariables, safeAreaSpacing } from './spacing'
import { 
  borderRadius, 
  shadows, 
  glassmorphism, 
  easing, 
  duration, 
  keyframes, 
  effectsVariables,
  touchFeedback 
} from './effects'

// Complete design tokens object
export const designTokens = {
  colors,
  typography,
  spacing,
  semanticSpacing,
  borderRadius,
  shadows,
  glassmorphism,
  easing,
  duration,
  keyframes,
  touchFeedback,
  safeAreaSpacing,
  accessiblePairs,
  fontOptimization,
} as const

// All CSS custom properties combined
export const allCSSVariables = {
  ...colorVariables.light,
  ...colorVariables.dark,
  ...typographyVariables,
  ...spacingVariables,
  ...effectsVariables,
} as const

// Generate CSS custom properties for light mode
export const lightModeVariables = {
  ...colorVariables.light,
  ...typographyVariables,
  ...spacingVariables,
  ...effectsVariables,
} as const

// Generate CSS custom properties for dark mode
export const darkModeVariables = {
  ...colorVariables.dark,
  ...typographyVariables,
  ...spacingVariables,
  ...effectsVariables,
} as const

// Utility function to generate CSS variables string
export function generateCSSVariables(variables: Record<string, string>): string {
  return Object.entries(variables)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n')
}

// Theme configuration
export const theme = {
  // Breakpoints (mobile-first)
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },

  // Z-index scale
  zIndex: {
    hide: -1,
    auto: 'auto',
    base: 0,
    docked: 10,
    dropdown: 1000,
    sticky: 1100,
    banner: 1200,
    overlay: 1300,
    modal: 1400,
    popover: 1500,
    skipLink: 1600,
    toast: 1700,
    tooltip: 1800,
  },

  // Aspect ratios
  aspectRatio: {
    auto: 'auto',
    square: '1 / 1',
    video: '16 / 9',
    photo: '4 / 3',
    portrait: '3 / 4',
    golden: '1.618 / 1',
  },

  // Opacity scale
  opacity: {
    0: '0',
    5: '0.05',
    10: '0.1',
    20: '0.2',
    25: '0.25',
    30: '0.3',
    40: '0.4',
    50: '0.5',
    60: '0.6',
    70: '0.7',
    75: '0.75',
    80: '0.8',
    90: '0.9',
    95: '0.95',
    100: '1',
  },
} as const

// Virtual Try-On specific design tokens
export const tryonTokens = {
  // Camera interface
  camera: {
    overlayOpacity: '0.8',
    guideColor: colors.tryon.guide.pose,
    borderColor: colors.primary[500],
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },

  // Image processing
  processing: {
    backdropBlur: '20px',
    overlayColor: 'rgba(255, 255, 255, 0.95)',
    progressColor: colors.primary[500],
    duration: duration.elaborate,
  },

  // Results gallery
  gallery: {
    itemAspectRatio: theme.aspectRatio.portrait,
    itemBorderRadius: borderRadius.lg,
    itemShadow: shadows.md,
    hoverShadow: shadows.lg,
  },

  // Comparison view
  comparison: {
    dividerColor: colors.neutral[300],
    dividerWidth: '2px',
    handleSize: spacing[12],
    handleColor: colors.primary[500],
  },
} as const

// Accessibility tokens
export const a11yTokens = {
  // Focus indicators
  focus: {
    outline: `2px solid ${colors.primary[500]}`,
    outlineOffset: '2px',
    borderRadius: borderRadius.sm,
  },

  // High contrast mode adjustments
  highContrast: {
    borderWidth: '2px',
    textShadow: 'none',
    backgroundOpacity: '1',
  },

  // Motion preferences
  reduceMotion: {
    duration: duration.instant,
    easing: easing.linear,
  },
} as const

// Performance optimization tokens
export const performanceTokens = {
  // Critical rendering path
  critical: {
    fonts: fontOptimization.preload,
    colors: [
      colors.primary[500],
      colors.neutral[50],
      colors.neutral[900],
    ],
    animations: [
      keyframes.fadeIn,
      keyframes.slideInUp,
    ],
  },

  // Lazy loading thresholds
  lazy: {
    imageThreshold: '200px',
    componentThreshold: '400px',
    animationThreshold: '100px',
  },

  // Bundle optimization
  bundle: {
    maxSize: '250KB',
    chunkSize: '50KB',
    treeShaking: true,
  },
} as const

// Development utilities
export const devTokens = {
  // Debug colors
  debug: {
    layout: 'rgba(255, 0, 0, 0.1)',
    spacing: 'rgba(0, 255, 0, 0.1)',
    typography: 'rgba(0, 0, 255, 0.1)',
  },

  // Component boundaries
  boundaries: {
    component: '1px dashed rgba(255, 165, 0, 0.5)',
    container: '1px dashed rgba(255, 0, 255, 0.5)',
    grid: '1px dotted rgba(128, 128, 128, 0.3)',
  },
} as const

// Export unified design system
export const designSystem = {
  tokens: designTokens,
  theme,
  tryon: tryonTokens,
  a11y: a11yTokens,
  performance: performanceTokens,
  dev: devTokens,
} as const

// Type definitions
export type DesignTokens = typeof designTokens
export type Theme = typeof theme
export type CSSVariables = typeof allCSSVariables
export type BreakpointKey = keyof typeof theme.breakpoints
export type ZIndexKey = keyof typeof theme.zIndex
export type AspectRatioKey = keyof typeof theme.aspectRatio