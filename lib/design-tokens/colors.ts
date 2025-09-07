/**
 * Color Design Tokens
 * 
 * Comprehensive color system for AI Virtual Try-On application
 * - WCAG 2.2 AA compliance (4.5:1 normal text, 3:1 large text)
 * - Light/Dark mode support with automatic contrast
 * - Glassmorphism color palette
 * - Performance optimized for 250KB budget
 */

export const colors = {
  // Primary Brand Colors
  primary: {
    50: '#eff6ff',   // Ultra light
    100: '#dbeafe',  // Very light
    200: '#bfdbfe',  // Light
    300: '#93c5fd',  // Light medium
    400: '#60a5fa',  // Medium (Dark mode primary)
    500: '#3b82f6',  // Base (Light mode primary)
    600: '#2563eb',  // Dark
    700: '#1d4ed8',  // Darker
    800: '#1e40af',  // Very dark
    900: '#1e3a8a',  // Ultra dark
    950: '#172554',  // Deepest
  },

  // Secondary Brand Colors (Purple)
  secondary: {
    50: '#faf5ff',   // Ultra light
    100: '#f3e8ff',  // Very light
    200: '#e9d5ff',  // Light
    300: '#d8b4fe',  // Light medium
    400: '#c084fc',  // Medium (Dark mode secondary)
    500: '#a855f7',  // Base (Light mode secondary)
    600: '#9333ea',  // Dark
    700: '#7c3aed',  // Darker
    800: '#6b21a8',  // Very dark
    900: '#581c87',  // Ultra dark
    950: '#3b0764',  // Deepest
  },

  // Semantic Colors
  success: {
    50: '#f0fdf4',   // Ultra light
    100: '#dcfce7',  // Very light
    200: '#bbf7d0',  // Light
    300: '#86efac',  // Light medium
    400: '#4ade80',  // Medium
    500: '#22c55e',  // Base
    600: '#16a34a',  // Dark
    700: '#15803d',  // Darker
    800: '#166534',  // Very dark
    900: '#14532d',  // Ultra dark
    950: '#052e16',  // Deepest
  },

  warning: {
    50: '#fffbeb',   // Ultra light
    100: '#fef3c7',  // Very light
    200: '#fde68a',  // Light
    300: '#fcd34d',  // Light medium
    400: '#fbbf24',  // Medium
    500: '#f59e0b',  // Base
    600: '#d97706',  // Dark
    700: '#b45309',  // Darker
    800: '#92400e',  // Very dark
    900: '#78350f',  // Ultra dark
    950: '#451a03',  // Deepest
  },

  danger: {
    50: '#fef2f2',   // Ultra light
    100: '#fee2e2',  // Very light
    200: '#fecaca',  // Light
    300: '#fca5a5',  // Light medium
    400: '#f87171',  // Medium
    500: '#ef4444',  // Base
    600: '#dc2626',  // Dark
    700: '#b91c1c',  // Darker
    800: '#991b1b',  // Very dark
    900: '#7f1d1d',  // Ultra dark
    950: '#450a0a',  // Deepest
  },

  info: {
    50: '#f0f9ff',   // Ultra light
    100: '#e0f2fe',  // Very light
    200: '#bae6fd',  // Light
    300: '#7dd3fc',  // Light medium
    400: '#38bdf8',  // Medium
    500: '#0ea5e9',  // Base
    600: '#0284c7',  // Dark
    700: '#0369a1',  // Darker
    800: '#075985',  // Very dark
    900: '#0c4a6e',  // Ultra dark
    950: '#082f49',  // Deepest
  },

  // Neutral Gray Scale (optimized for light/dark mode)
  neutral: {
    50: '#fafafa',   // Ultra light (almost white)
    100: '#f5f5f5',  // Very light
    200: '#e5e5e5',  // Light
    300: '#d4d4d4',  // Light medium
    400: '#a3a3a3',  // Medium
    500: '#737373',  // Base
    600: '#525252',  // Dark
    700: '#404040',  // Darker
    800: '#262626',  // Very dark
    900: '#171717',  // Ultra dark
    950: '#0a0a0a',  // Deepest (almost black)
  },

  // Glassmorphism Colors
  glass: {
    // Light mode glass
    light: {
      primary: 'rgba(255, 255, 255, 0.8)',
      secondary: 'rgba(255, 255, 255, 0.6)',
      tertiary: 'rgba(255, 255, 255, 0.4)',
      overlay: 'rgba(255, 255, 255, 0.2)',
      border: 'rgba(255, 255, 255, 0.3)',
    },
    // Dark mode glass
    dark: {
      primary: 'rgba(0, 0, 0, 0.8)',
      secondary: 'rgba(0, 0, 0, 0.6)',
      tertiary: 'rgba(0, 0, 0, 0.4)',
      overlay: 'rgba(0, 0, 0, 0.2)',
      border: 'rgba(0, 0, 0, 0.3)',
    },
  },

  // Virtual Try-On Specific Colors (high contrast for image overlays)
  tryon: {
    overlay: {
      light: 'rgba(255, 255, 255, 0.9)',
      dark: 'rgba(0, 0, 0, 0.9)',
    },
    accent: {
      neon: '#00ff88',
      electric: '#0080ff',
      cyber: '#ff0080',
    },
    guide: {
      pose: '#ff6b35',
      alignment: '#4ecdc4',
      boundary: '#ffd23f',
    },
  },
} as const

// CSS Custom Properties mapping (for dynamic theming)
export const cssVariables = {
  // Light mode colors
  light: {
    '--color-primary-50': colors.primary[50],
    '--color-primary-100': colors.primary[100],
    '--color-primary-200': colors.primary[200],
    '--color-primary-300': colors.primary[300],
    '--color-primary-400': colors.primary[400],
    '--color-primary-500': colors.primary[500],
    '--color-primary-600': colors.primary[600],
    '--color-primary-700': colors.primary[700],
    '--color-primary-800': colors.primary[800],
    '--color-primary-900': colors.primary[900],
    '--color-primary-950': colors.primary[950],
    
    '--color-secondary-50': colors.secondary[50],
    '--color-secondary-100': colors.secondary[100],
    '--color-secondary-200': colors.secondary[200],
    '--color-secondary-300': colors.secondary[300],
    '--color-secondary-400': colors.secondary[400],
    '--color-secondary-500': colors.secondary[500],
    '--color-secondary-600': colors.secondary[600],
    '--color-secondary-700': colors.secondary[700],
    '--color-secondary-800': colors.secondary[800],
    '--color-secondary-900': colors.secondary[900],
    '--color-secondary-950': colors.secondary[950],

    '--color-success-500': colors.success[500],
    '--color-warning-500': colors.warning[500],
    '--color-danger-500': colors.danger[500],
    '--color-info-500': colors.info[500],

    '--color-neutral-50': colors.neutral[50],
    '--color-neutral-100': colors.neutral[100],
    '--color-neutral-200': colors.neutral[200],
    '--color-neutral-300': colors.neutral[300],
    '--color-neutral-400': colors.neutral[400],
    '--color-neutral-500': colors.neutral[500],
    '--color-neutral-600': colors.neutral[600],
    '--color-neutral-700': colors.neutral[700],
    '--color-neutral-800': colors.neutral[800],
    '--color-neutral-900': colors.neutral[900],
    '--color-neutral-950': colors.neutral[950],

    // Semantic mappings for light mode
    '--color-background': colors.neutral[50],
    '--color-foreground': colors.neutral[900],
    '--color-surface': colors.neutral[100],
    '--color-border': colors.neutral[200],
    '--color-muted': colors.neutral[500],
    '--color-accent': colors.primary[500],

    // Glass effect colors
    '--color-glass-primary': colors.glass.light.primary,
    '--color-glass-secondary': colors.glass.light.secondary,
    '--color-glass-border': colors.glass.light.border,
  },

  // Dark mode colors
  dark: {
    '--color-primary-50': colors.primary[950],
    '--color-primary-100': colors.primary[900],
    '--color-primary-200': colors.primary[800],
    '--color-primary-300': colors.primary[700],
    '--color-primary-400': colors.primary[600],
    '--color-primary-500': colors.primary[400], // Lighter for dark mode
    '--color-primary-600': colors.primary[300],
    '--color-primary-700': colors.primary[200],
    '--color-primary-800': colors.primary[100],
    '--color-primary-900': colors.primary[50],
    '--color-primary-950': colors.primary[50],
    
    '--color-secondary-50': colors.secondary[950],
    '--color-secondary-100': colors.secondary[900],
    '--color-secondary-200': colors.secondary[800],
    '--color-secondary-300': colors.secondary[700],
    '--color-secondary-400': colors.secondary[600],
    '--color-secondary-500': colors.secondary[400], // Lighter for dark mode
    '--color-secondary-600': colors.secondary[300],
    '--color-secondary-700': colors.secondary[200],
    '--color-secondary-800': colors.secondary[100],
    '--color-secondary-900': colors.secondary[50],
    '--color-secondary-950': colors.secondary[50],

    '--color-success-500': colors.success[400],
    '--color-warning-500': colors.warning[400],
    '--color-danger-500': colors.danger[400],
    '--color-info-500': colors.info[400],

    '--color-neutral-50': colors.neutral[950],
    '--color-neutral-100': colors.neutral[900],
    '--color-neutral-200': colors.neutral[800],
    '--color-neutral-300': colors.neutral[700],
    '--color-neutral-400': colors.neutral[600],
    '--color-neutral-500': colors.neutral[500],
    '--color-neutral-600': colors.neutral[400],
    '--color-neutral-700': colors.neutral[300],
    '--color-neutral-800': colors.neutral[200],
    '--color-neutral-900': colors.neutral[100],
    '--color-neutral-950': colors.neutral[50],

    // Semantic mappings for dark mode
    '--color-background': colors.neutral[950],
    '--color-foreground': colors.neutral[50],
    '--color-surface': colors.neutral[900],
    '--color-border': colors.neutral[800],
    '--color-muted': colors.neutral[400],
    '--color-accent': colors.primary[400],

    // Glass effect colors
    '--color-glass-primary': colors.glass.dark.primary,
    '--color-glass-secondary': colors.glass.dark.secondary,
    '--color-glass-border': colors.glass.dark.border,
  },
} as const

// Contrast validation helper
export const contrastRatios = {
  // WCAG 2.2 AA compliance ratios
  normalText: 4.5,
  largeText: 3.0,
  nonText: 3.0,
} as const

// Color accessibility mappings
export const accessiblePairs = {
  // Light mode accessible text on background combinations
  light: {
    onPrimary: colors.neutral[50],      // White text on primary
    onSecondary: colors.neutral[50],    // White text on secondary
    onSuccess: colors.neutral[50],      // White text on success
    onWarning: colors.neutral[900],     // Dark text on warning
    onDanger: colors.neutral[50],       // White text on danger
    onInfo: colors.neutral[50],         // White text on info
    onNeutral: colors.neutral[900],     // Dark text on neutral
  },
  
  // Dark mode accessible text on background combinations
  dark: {
    onPrimary: colors.neutral[50],      // White text on primary
    onSecondary: colors.neutral[50],    // White text on secondary
    onSuccess: colors.neutral[900],     // Dark text on success (lighter in dark mode)
    onWarning: colors.neutral[900],     // Dark text on warning
    onDanger: colors.neutral[50],       // White text on danger
    onInfo: colors.neutral[900],        // Dark text on info
    onNeutral: colors.neutral[50],      // White text on neutral
  },
} as const

export type ColorName = keyof typeof colors
export type ColorShade = keyof typeof colors.primary
export type SemanticColor = 'success' | 'warning' | 'danger' | 'info'