/**
 * Effects Design Tokens
 * 
 * Border radius, shadows, animations, and glassmorphism effects
 * for AI Virtual Try-On application
 * - Performance-optimized animations
 * - iOS Safari compatible effects
 * - Glassmorphism design system
 * - Accessible motion preferences
 */

// Border Radius Scale
export const borderRadius = {
  none: '0px',
  sm: '0.125rem',      // 2px
  base: '0.25rem',     // 4px
  md: '0.375rem',      // 6px
  lg: '0.5rem',        // 8px
  xl: '0.75rem',       // 12px
  '2xl': '1rem',       // 16px
  '3xl': '1.5rem',     // 24px
  full: '9999px',      // Fully rounded
} as const

// Shadow System (optimized for performance)
export const shadows = {
  // Basic shadows
  none: 'none',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',

  // Colored shadows for brand elements
  primary: '0 4px 14px 0 rgb(59 130 246 / 0.25)',
  secondary: '0 4px 14px 0 rgb(168 85 247 / 0.25)',
  success: '0 4px 14px 0 rgb(34 197 94 / 0.25)',
  warning: '0 4px 14px 0 rgb(245 158 11 / 0.25)',
  danger: '0 4px 14px 0 rgb(239 68 68 / 0.25)',

  // Interactive shadows
  hover: '0 10px 20px -5px rgb(0 0 0 / 0.15), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  active: '0 2px 4px -1px rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  focus: '0 0 0 3px rgb(59 130 246 / 0.2)',

  // Glass shadows (for glassmorphism)
  glass: {
    light: '0 8px 32px 0 rgb(31 38 135 / 0.15)',
    dark: '0 8px 32px 0 rgb(0 0 0 / 0.3)',
  },
} as const

// Glassmorphism Effects
export const glassmorphism = {
  // Glass cards
  card: {
    light: {
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
      boxShadow: shadows.glass.light,
    },
    dark: {
      background: 'rgba(0, 0, 0, 0.8)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      boxShadow: shadows.glass.dark,
    },
  },

  // Glass overlays
  overlay: {
    light: {
      background: 'rgba(255, 255, 255, 0.6)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      border: '1px solid rgba(255, 255, 255, 0.3)',
    },
    dark: {
      background: 'rgba(0, 0, 0, 0.6)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      border: '1px solid rgba(255, 255, 255, 0.15)',
    },
  },

  // Glass navigation
  navigation: {
    light: {
      background: 'rgba(255, 255, 255, 0.9)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
      boxShadow: '0 2px 16px 0 rgb(31 38 135 / 0.1)',
    },
    dark: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      boxShadow: '0 2px 16px 0 rgb(0 0 0 / 0.2)',
    },
  },

  // Glass modals
  modal: {
    light: {
      background: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      border: '1px solid rgba(255, 255, 255, 0.3)',
      boxShadow: '0 16px 64px 0 rgb(31 38 135 / 0.2)',
    },
    dark: {
      background: 'rgba(0, 0, 0, 0.95)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      border: '1px solid rgba(255, 255, 255, 0.15)',
      boxShadow: '0 16px 64px 0 rgb(0 0 0 / 0.4)',
    },
  },
} as const

// Animation Timing Functions
export const easing = {
  // Standard easing curves
  linear: 'linear',
  ease: 'ease',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  easeInOut: 'ease-in-out',

  // Custom cubic-bezier curves
  smooth: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
  snappy: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  bounce: 'cubic-bezier(0.68, -0.6, 0.32, 1.6)',
  elastic: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',

  // iOS-style animations
  ios: {
    standard: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
    decelerate: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
    accelerate: 'cubic-bezier(0.4, 0.0, 1, 1)',
  },

  // Material Design easing
  material: {
    standard: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
    decelerate: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
    accelerate: 'cubic-bezier(0.4, 0.0, 1, 1)',
    sharp: 'cubic-bezier(0.4, 0.0, 0.6, 1)',
  },
} as const

// Animation Durations (optimized for perceived performance)
export const duration = {
  // Micro-interactions (fastest)
  instant: '75ms',
  fast: '150ms',
  normal: '200ms',
  moderate: '300ms',
  slow: '500ms',

  // Page transitions
  pageEnter: '400ms',
  pageExit: '200ms',

  // Component transitions
  fadeIn: '150ms',
  fadeOut: '100ms',
  slideIn: '250ms',
  slideOut: '200ms',
  scaleIn: '200ms',
  scaleOut: '150ms',

  // Complex animations
  complex: '600ms',
  elaborate: '1000ms',
} as const

// Keyframe Animations
export const keyframes = {
  // Fade animations
  fadeIn: {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  fadeOut: {
    from: { opacity: 1 },
    to: { opacity: 0 },
  },

  // Slide animations
  slideInUp: {
    from: { transform: 'translateY(100%)', opacity: 0 },
    to: { transform: 'translateY(0)', opacity: 1 },
  },
  slideInDown: {
    from: { transform: 'translateY(-100%)', opacity: 0 },
    to: { transform: 'translateY(0)', opacity: 1 },
  },
  slideInLeft: {
    from: { transform: 'translateX(-100%)', opacity: 0 },
    to: { transform: 'translateX(0)', opacity: 1 },
  },
  slideInRight: {
    from: { transform: 'translateX(100%)', opacity: 0 },
    to: { transform: 'translateX(0)', opacity: 1 },
  },

  // Scale animations
  scaleIn: {
    from: { transform: 'scale(0.8)', opacity: 0 },
    to: { transform: 'scale(1)', opacity: 1 },
  },
  scaleOut: {
    from: { transform: 'scale(1)', opacity: 1 },
    to: { transform: 'scale(0.8)', opacity: 0 },
  },

  // Bounce animation
  bounce: {
    '0%, 20%, 53%, 80%, 100%': { transform: 'translateY(0)' },
    '40%, 43%': { transform: 'translateY(-8px)' },
    '70%': { transform: 'translateY(-4px)' },
    '90%': { transform: 'translateY(-2px)' },
  },

  // Pulse animation
  pulse: {
    '0%, 100%': { opacity: 1 },
    '50%': { opacity: 0.5 },
  },

  // Spin animation
  spin: {
    from: { transform: 'rotate(0deg)' },
    to: { transform: 'rotate(360deg)' },
  },

  // Shimmer loading animation
  shimmer: {
    '0%': { transform: 'translateX(-100%)' },
    '100%': { transform: 'translateX(100%)' },
  },

  // Virtual Try-On specific animations
  tryonReveal: {
    '0%': { 
      transform: 'scale(0.9) rotateY(-10deg)', 
      opacity: 0,
      filter: 'blur(8px)'
    },
    '50%': {
      transform: 'scale(1.02) rotateY(5deg)',
      opacity: 0.8,
      filter: 'blur(2px)'
    },
    '100%': { 
      transform: 'scale(1) rotateY(0deg)', 
      opacity: 1,
      filter: 'blur(0px)'
    },
  },

  imageProcess: {
    '0%': { transform: 'scale(1)', filter: 'brightness(1) saturate(1)' },
    '25%': { transform: 'scale(1.02)', filter: 'brightness(1.1) saturate(1.2)' },
    '50%': { transform: 'scale(1)', filter: 'brightness(0.9) saturate(0.8)' },
    '75%': { transform: 'scale(0.98)', filter: 'brightness(1.1) saturate(1.2)' },
    '100%': { transform: 'scale(1)', filter: 'brightness(1) saturate(1)' },
  },
} as const

// CSS Custom Properties for Effects
export const effectsVariables = {
  // Border radius
  '--border-radius-sm': borderRadius.sm,
  '--border-radius-base': borderRadius.base,
  '--border-radius-md': borderRadius.md,
  '--border-radius-lg': borderRadius.lg,
  '--border-radius-xl': borderRadius.xl,
  '--border-radius-2xl': borderRadius['2xl'],
  '--border-radius-3xl': borderRadius['3xl'],
  '--border-radius-full': borderRadius.full,

  // Shadows
  '--shadow-sm': shadows.sm,
  '--shadow-base': shadows.base,
  '--shadow-md': shadows.md,
  '--shadow-lg': shadows.lg,
  '--shadow-xl': shadows.xl,
  '--shadow-2xl': shadows['2xl'],
  '--shadow-inner': shadows.inner,

  // Animation durations
  '--duration-instant': duration.instant,
  '--duration-fast': duration.fast,
  '--duration-normal': duration.normal,
  '--duration-moderate': duration.moderate,
  '--duration-slow': duration.slow,

  // Easing functions
  '--easing-smooth': easing.smooth,
  '--easing-snappy': easing.snappy,
  '--easing-ios-standard': easing.ios.standard,
  '--easing-material-standard': easing.material.standard,

  // Glass effects
  '--glass-backdrop-blur': '10px',
  '--glass-border-light': '1px solid rgba(255, 255, 255, 0.2)',
  '--glass-border-dark': '1px solid rgba(255, 255, 255, 0.1)',
  '--glass-bg-light': 'rgba(255, 255, 255, 0.8)',
  '--glass-bg-dark': 'rgba(0, 0, 0, 0.8)',
} as const

// Responsive motion preferences
export const motionPreferences = {
  // Reduced motion for accessibility
  reduced: {
    duration: duration.instant,
    easing: easing.linear,
    transform: 'none',
    animation: 'none',
  },

  // Standard motion
  standard: {
    duration: duration.normal,
    easing: easing.smooth,
  },

  // Enhanced motion for capable devices
  enhanced: {
    duration: duration.moderate,
    easing: easing.snappy,
    enableParallax: true,
    enableComplexAnimations: true,
  },
} as const

// Touch feedback effects
export const touchFeedback = {
  // Press feedback
  press: {
    transform: 'scale(0.98)',
    transition: `transform ${duration.fast} ${easing.smooth}`,
  },

  // Hover feedback (for devices that support it)
  hover: {
    transform: 'scale(1.02)',
    boxShadow: shadows.hover,
    transition: `all ${duration.normal} ${easing.smooth}`,
  },

  // Focus feedback
  focus: {
    boxShadow: shadows.focus,
    outline: 'none',
    transition: `box-shadow ${duration.fast} ${easing.smooth}`,
  },

  // Active feedback
  active: {
    transform: 'scale(0.95)',
    boxShadow: shadows.active,
    transition: `all ${duration.instant} ${easing.smooth}`,
  },
} as const

export type BorderRadiusKey = keyof typeof borderRadius
export type ShadowKey = keyof typeof shadows
export type EasingKey = keyof typeof easing
export type DurationKey = keyof typeof duration
export type KeyframeKey = keyof typeof keyframes