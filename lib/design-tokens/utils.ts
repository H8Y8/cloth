/**
 * Design Tokens Utilities
 * 
 * Helper functions for working with design tokens in components
 * - Theme switching utilities
 * - Accessibility helpers
 * - Performance optimizations
 */

import { colors, cssVariables } from './colors'
import { typography } from './typography'
import { spacing } from './spacing'
import { contrastRatios, accessiblePairs } from './colors'

// Theme management utilities
export const themeUtils = {
  /**
   * Apply CSS custom properties for light theme
   */
  setLightTheme: () => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement
      Object.entries(cssVariables.light).forEach(([property, value]) => {
        root.style.setProperty(property, value)
      })
      root.setAttribute('data-theme', 'light')
    }
  },

  /**
   * Apply CSS custom properties for dark theme
   */
  setDarkTheme: () => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement
      Object.entries(cssVariables.dark).forEach(([property, value]) => {
        root.style.setProperty(property, value)
      })
      root.setAttribute('data-theme', 'dark')
    }
  },

  /**
   * Toggle between light and dark themes
   */
  toggleTheme: () => {
    if (typeof document !== 'undefined') {
      const currentTheme = document.documentElement.getAttribute('data-theme')
      if (currentTheme === 'dark') {
        themeUtils.setLightTheme()
      } else {
        themeUtils.setDarkTheme()
      }
    }
  },

  /**
   * Get current theme
   */
  getCurrentTheme: (): 'light' | 'dark' | null => {
    if (typeof document !== 'undefined') {
      return document.documentElement.getAttribute('data-theme') as 'light' | 'dark' | null
    }
    return null
  },

  /**
   * Apply system theme preference
   */
  applySystemTheme: () => {
    if (typeof window !== 'undefined') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      if (prefersDark) {
        themeUtils.setDarkTheme()
      } else {
        themeUtils.setLightTheme()
      }
    }
  },

  /**
   * Listen for system theme changes
   */
  watchSystemTheme: (callback?: (isDark: boolean) => void) => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = (e: MediaQueryListEvent) => {
        if (e.matches) {
          themeUtils.setDarkTheme()
        } else {
          themeUtils.setLightTheme()
        }
        callback?.(e.matches)
      }
      
      mediaQuery.addEventListener('change', handler)
      return () => mediaQuery.removeEventListener('change', handler)
    }
  },
} as const

// Color utilities
export const colorUtils = {
  /**
   * Get CSS custom property value
   */
  getCSSVar: (varName: string): string => {
    if (typeof document !== 'undefined') {
      return getComputedStyle(document.documentElement).getPropertyValue(varName)
    }
    return ''
  },

  /**
   * Convert hex to RGB values
   */
  hexToRgb: (hex: string): { r: number; g: number; b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16),
    } : null
  },

  /**
   * Calculate relative luminance for contrast ratio
   */
  getRelativeLuminance: (rgb: { r: number; g: number; b: number }): number => {
    const { r, g, b } = rgb
    const [rs, gs, bs] = [r, g, b].map(c => {
      c = c / 255
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
  },

  /**
   * Calculate contrast ratio between two colors
   */
  getContrastRatio: (color1: string, color2: string): number => {
    const rgb1 = colorUtils.hexToRgb(color1)
    const rgb2 = colorUtils.hexToRgb(color2)
    
    if (!rgb1 || !rgb2) return 0
    
    const lum1 = colorUtils.getRelativeLuminance(rgb1)
    const lum2 = colorUtils.getRelativeLuminance(rgb2)
    
    const brightest = Math.max(lum1, lum2)
    const darkest = Math.min(lum1, lum2)
    
    return (brightest + 0.05) / (darkest + 0.05)
  },

  /**
   * Check if color combination meets WCAG AA standards
   */
  isAccessible: (foreground: string, background: string, isLargeText = false): boolean => {
    const contrast = colorUtils.getContrastRatio(foreground, background)
    const threshold = isLargeText ? contrastRatios.largeText : contrastRatios.normalText
    return contrast >= threshold
  },

  /**
   * Get accessible text color for background
   */
  getAccessibleTextColor: (backgroundColor: string, theme: 'light' | 'dark' = 'light'): string => {
    const currentTheme = theme === 'light' ? accessiblePairs.light : accessiblePairs.dark
    
    // Simple heuristic based on background brightness
    const rgb = colorUtils.hexToRgb(backgroundColor)
    if (!rgb) return currentTheme.onNeutral
    
    const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000
    return brightness > 128 ? colors.neutral[900] : colors.neutral[50]
  },
} as const

// Typography utilities
export const typographyUtils = {
  /**
   * Get responsive font size for component
   */
  getResponsiveFontSize: (baseSize: keyof typeof typography.heading | keyof typeof typography.body, breakpoint: 'mobile' | 'tablet' | 'desktop' = 'mobile'): string => {
    // Simplified responsive scaling
    const scale = breakpoint === 'mobile' ? 0.875 : breakpoint === 'tablet' ? 1 : 1.125
    const baseSizeValue = parseFloat(typography.heading[baseSize as keyof typeof typography.heading]?.fontSize || '1rem')
    return `${baseSizeValue * scale}rem`
  },

  /**
   * Calculate optimal line height for font size
   */
  getOptimalLineHeight: (fontSize: string): string => {
    const size = parseFloat(fontSize)
    if (size <= 14) return '1.5' // Normal line height for small text
    if (size <= 18) return '1.4' // Slightly tighter for medium text
    if (size <= 24) return '1.3' // Tighter for larger text
    return '1.25' // Tight for display text
  },

  /**
   * Get font weight number from name
   */
  getFontWeight: (weight: string): number => {
    const weights: Record<string, number> = {
      thin: 100,
      extralight: 200,
      light: 300,
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
      black: 900,
    }
    return weights[weight] || 400
  },
} as const

// Spacing utilities
export const spacingUtils = {
  /**
   * Convert spacing token to pixel value
   */
  toPx: (spacingKey: keyof typeof spacing): number => {
    const remValue = parseFloat(spacing[spacingKey].replace('rem', ''))
    return remValue * 16 // Assuming 16px = 1rem
  },

  /**
   * Get touch-friendly spacing for interactive elements
   */
  getTouchSpacing: (size: 'minimum' | 'comfortable' | 'large' = 'minimum'): string => {
    return size === 'minimum' ? spacing[11] : size === 'comfortable' ? spacing[12] : spacing[14]
  },

  /**
   * Calculate spacing with safe area insets
   */
  withSafeArea: (base: string, position: 'top' | 'bottom' | 'left' | 'right'): string => {
    return `calc(${base} + var(--safe-area-${position}, 0px))`
  },

  /**
   * Generate responsive padding object
   */
  getResponsivePadding: (mobile: string, tablet?: string, desktop?: string) => ({
    padding: mobile,
    '@media (min-width: 768px)': {
      padding: tablet || mobile,
    },
    '@media (min-width: 1024px)': {
      padding: desktop || tablet || mobile,
    },
  }),
} as const

// Performance utilities
export const performanceUtils = {
  /**
   * Prefetch critical design tokens
   */
  prefetchTokens: () => {
    // Prefetch critical CSS custom properties
    if (typeof document !== 'undefined') {
      const style = document.createElement('style')
      style.textContent = `
        :root {
          --color-primary-500: ${colors.primary[500]};
          --color-background: ${colors.neutral[50]};
          --color-foreground: ${colors.neutral[900]};
          --font-family-primary: ${typography.body.base.fontFamily};
        }
      `
      document.head.appendChild(style)
    }
  },

  /**
   * Check if device supports hardware acceleration
   */
  supportsHardwareAcceleration: (): boolean => {
    if (typeof window !== 'undefined') {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      return gl !== null
    }
    return false
  },

  /**
   * Check if device supports backdrop-filter
   */
  supportsBackdropFilter: (): boolean => {
    if (typeof CSS !== 'undefined') {
      return CSS.supports('backdrop-filter', 'blur(1px)') || 
             CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
    }
    return false
  },

  /**
   * Get optimized animation settings based on device capabilities
   */
  getAnimationSettings: () => {
    const reducedMotion = typeof window !== 'undefined' && 
                         window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const supportsGPU = performanceUtils.supportsHardwareAcceleration()
    
    return {
      duration: reducedMotion ? '0ms' : supportsGPU ? '300ms' : '150ms',
      easing: reducedMotion ? 'linear' : 'cubic-bezier(0.25, 0.1, 0.25, 1)',
      enableComplex: !reducedMotion && supportsGPU,
    }
  },
} as const

// Accessibility utilities
export const a11yUtils = {
  /**
   * Check if user prefers reduced motion
   */
  prefersReducedMotion: (): boolean => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    return false
  },

  /**
   * Check if user prefers high contrast
   */
  prefersHighContrast: (): boolean => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-contrast: high)').matches
    }
    return false
  },

  /**
   * Get focus outline styles based on user preferences
   */
  getFocusStyles: (color: string = colors.primary[500]) => ({
    outline: `2px solid ${color}`,
    outlineOffset: '2px',
    borderRadius: '0.125rem',
  }),

  /**
   * Announce to screen readers
   */
  announce: (message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (typeof document !== 'undefined') {
      const announcer = document.createElement('div')
      announcer.setAttribute('aria-live', priority)
      announcer.setAttribute('aria-atomic', 'true')
      announcer.className = 'sr-only'
      announcer.textContent = message
      
      document.body.appendChild(announcer)
      
      // Remove after announcement
      setTimeout(() => {
        document.body.removeChild(announcer)
      }, 1000)
    }
  },
} as const

// Validation utilities
export const validationUtils = {
  /**
   * Validate color contrast for accessibility
   */
  validateContrast: (foreground: string, background: string, isLargeText = false): {
    isValid: boolean
    ratio: number
    recommendation: string
  } => {
    const ratio = colorUtils.getContrastRatio(foreground, background)
    const threshold = isLargeText ? contrastRatios.largeText : contrastRatios.normalText
    const isValid = ratio >= threshold
    
    return {
      isValid,
      ratio: Math.round(ratio * 100) / 100,
      recommendation: isValid 
        ? 'Contrast meets WCAG AA standards' 
        : `Needs ${Math.round((threshold - ratio) * 100) / 100} more contrast`,
    }
  },

  /**
   * Validate touch target size
   */
  validateTouchTarget: (width: number, height: number): {
    isValid: boolean
    recommendation: string
  } => {
    const minSize = 44 // iOS recommendation
    const isValid = width >= minSize && height >= minSize
    
    return {
      isValid,
      recommendation: isValid 
        ? 'Touch target size is accessible' 
        : `Increase size to at least ${minSize}px x ${minSize}px`,
    }
  },
} as const

// Export all utilities
export const designTokenUtils = {
  theme: themeUtils,
  color: colorUtils,
  typography: typographyUtils,
  spacing: spacingUtils,
  performance: performanceUtils,
  a11y: a11yUtils,
  validation: validationUtils,
} as const

export default designTokenUtils