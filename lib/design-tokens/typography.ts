/**
 * Typography Design Tokens
 * 
 * Comprehensive typography system for AI Virtual Try-On application
 * - Noto Sans TC + Inter font stack with optimized loading
 * - Mobile-first responsive type scales
 * - WCAG 2.2 AA compliant line heights and spacing
 * - Performance optimized font subsetting strategy
 */

// Font Family Definitions
export const fontFamilies = {
  // Primary: Noto Sans TC for multilingual support
  primary: [
    'Noto Sans TC',
    'Inter',
    '-apple-system',
    'BlinkMacSystemFont',
    'system-ui',
    'sans-serif'
  ],
  
  // Secondary: Inter for Latin characters
  secondary: [
    'Inter',
    'Noto Sans TC',
    '-apple-system',
    'BlinkMacSystemFont',
    'system-ui',
    'sans-serif'
  ],
  
  // Monospace: For code/technical content
  mono: [
    'SF Mono',
    'Monaco',
    'Inconsolata',
    'Roboto Mono',
    'monospace'
  ],
} as const

// Font Weight Scale
export const fontWeights = {
  thin: 100,
  extralight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
} as const

// Font Size Scale (Mobile-first with rem units)
export const fontSizes = {
  // Base sizes (mobile)
  xs: '0.75rem',     // 12px
  sm: '0.875rem',    // 14px
  base: '1rem',      // 16px
  lg: '1.125rem',    // 18px
  xl: '1.25rem',     // 20px
  '2xl': '1.5rem',   // 24px
  '3xl': '1.875rem', // 30px
  '4xl': '2.25rem',  // 36px
  '5xl': '3rem',     // 48px
  '6xl': '3.75rem',  // 60px
  '7xl': '4.5rem',   // 72px
} as const

// Line Height Scale (WCAG compliant)
export const lineHeights = {
  none: '1',
  tight: '1.25',
  snug: '1.375',
  normal: '1.5',     // WCAG recommended minimum
  relaxed: '1.625',
  loose: '2',
  '3': '0.75rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '7': '1.75rem',
  '8': '2rem',
  '9': '2.25rem',
  '10': '2.5rem',
} as const

// Letter Spacing Scale
export const letterSpacings = {
  tighter: '-0.05em',
  tight: '-0.025em',
  normal: '0em',
  wide: '0.025em',
  wider: '0.05em',
  widest: '0.1em',
} as const

// Typography Hierarchy Definitions
export const typography = {
  // Display Typography (Hero sections)
  display: {
    '2xl': {
      fontSize: fontSizes['7xl'],  // 72px
      lineHeight: lineHeights.none,
      fontWeight: fontWeights.black,
      letterSpacing: letterSpacings.tighter,
      fontFamily: fontFamilies.primary.join(', '),
    },
    xl: {
      fontSize: fontSizes['6xl'],  // 60px
      lineHeight: lineHeights.none,
      fontWeight: fontWeights.bold,
      letterSpacing: letterSpacings.tighter,
      fontFamily: fontFamilies.primary.join(', '),
    },
    lg: {
      fontSize: fontSizes['5xl'],  // 48px
      lineHeight: lineHeights.tight,
      fontWeight: fontWeights.bold,
      letterSpacing: letterSpacings.tight,
      fontFamily: fontFamilies.primary.join(', '),
    },
    md: {
      fontSize: fontSizes['4xl'],  // 36px
      lineHeight: lineHeights.tight,
      fontWeight: fontWeights.bold,
      letterSpacing: letterSpacings.tight,
      fontFamily: fontFamilies.primary.join(', '),
    },
    sm: {
      fontSize: fontSizes['3xl'],  // 30px
      lineHeight: lineHeights.snug,
      fontWeight: fontWeights.semibold,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
    },
  },

  // Heading Typography
  heading: {
    h1: {
      fontSize: fontSizes['3xl'],  // 30px
      lineHeight: lineHeights.snug, // 1.375
      fontWeight: fontWeights.bold,
      letterSpacing: letterSpacings.tight,
      fontFamily: fontFamilies.primary.join(', '),
      marginBottom: '1.5rem',
    },
    h2: {
      fontSize: fontSizes['2xl'],  // 24px
      lineHeight: lineHeights.normal, // 1.5
      fontWeight: fontWeights.semibold,
      letterSpacing: letterSpacings.tight,
      fontFamily: fontFamilies.primary.join(', '),
      marginBottom: '1.25rem',
    },
    h3: {
      fontSize: fontSizes.xl,      // 20px
      lineHeight: lineHeights.normal, // 1.5
      fontWeight: fontWeights.semibold,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
      marginBottom: '1rem',
    },
    h4: {
      fontSize: fontSizes.lg,      // 18px
      lineHeight: lineHeights.relaxed, // 1.625
      fontWeight: fontWeights.medium,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
      marginBottom: '0.875rem',
    },
    h5: {
      fontSize: fontSizes.base,    // 16px
      lineHeight: lineHeights.relaxed, // 1.625
      fontWeight: fontWeights.medium,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
      marginBottom: '0.75rem',
    },
    h6: {
      fontSize: fontSizes.sm,      // 14px
      lineHeight: lineHeights.relaxed, // 1.625
      fontWeight: fontWeights.medium,
      letterSpacing: letterSpacings.wide,
      fontFamily: fontFamilies.primary.join(', '),
      marginBottom: '0.5rem',
    },
  },

  // Body Typography
  body: {
    large: {
      fontSize: fontSizes.lg,      // 18px
      lineHeight: lineHeights.relaxed, // 1.625
      fontWeight: fontWeights.normal,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
    },
    base: {
      fontSize: fontSizes.base,    // 16px
      lineHeight: lineHeights.normal, // 1.5
      fontWeight: fontWeights.normal,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
    },
    small: {
      fontSize: fontSizes.sm,      // 14px
      lineHeight: lineHeights.relaxed, // 1.625
      fontWeight: fontWeights.normal,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.primary.join(', '),
    },
  },

  // UI Typography (Labels, buttons, etc.)
  ui: {
    button: {
      large: {
        fontSize: fontSizes.base,    // 16px
        lineHeight: lineHeights.none, // 1
        fontWeight: fontWeights.semibold,
        letterSpacing: letterSpacings.wide,
        fontFamily: fontFamilies.secondary.join(', '),
      },
      base: {
        fontSize: fontSizes.sm,      // 14px
        lineHeight: lineHeights.none, // 1
        fontWeight: fontWeights.medium,
        letterSpacing: letterSpacings.wide,
        fontFamily: fontFamilies.secondary.join(', '),
      },
      small: {
        fontSize: fontSizes.xs,      // 12px
        lineHeight: lineHeights.none, // 1
        fontWeight: fontWeights.medium,
        letterSpacing: letterSpacings.wider,
        fontFamily: fontFamilies.secondary.join(', '),
      },
    },
    label: {
      fontSize: fontSizes.sm,      // 14px
      lineHeight: lineHeights.snug, // 1.375
      fontWeight: fontWeights.medium,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.secondary.join(', '),
    },
    caption: {
      fontSize: fontSizes.xs,      // 12px
      lineHeight: lineHeights.normal, // 1.5
      fontWeight: fontWeights.normal,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.secondary.join(', '),
    },
  },

  // Code Typography
  code: {
    inline: {
      fontSize: fontSizes.sm,      // 14px
      lineHeight: lineHeights.normal, // 1.5
      fontWeight: fontWeights.normal,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.mono.join(', '),
    },
    block: {
      fontSize: fontSizes.sm,      // 14px
      lineHeight: lineHeights.relaxed, // 1.625
      fontWeight: fontWeights.normal,
      letterSpacing: letterSpacings.normal,
      fontFamily: fontFamilies.mono.join(', '),
    },
  },
} as const

// CSS Custom Properties for Typography
export const typographyVariables = {
  // Font families
  '--font-family-primary': fontFamilies.primary.join(', '),
  '--font-family-secondary': fontFamilies.secondary.join(', '),
  '--font-family-mono': fontFamilies.mono.join(', '),

  // Font weights
  '--font-weight-thin': fontWeights.thin.toString(),
  '--font-weight-light': fontWeights.light.toString(),
  '--font-weight-normal': fontWeights.normal.toString(),
  '--font-weight-medium': fontWeights.medium.toString(),
  '--font-weight-semibold': fontWeights.semibold.toString(),
  '--font-weight-bold': fontWeights.bold.toString(),
  '--font-weight-black': fontWeights.black.toString(),

  // Font sizes
  '--font-size-xs': fontSizes.xs,
  '--font-size-sm': fontSizes.sm,
  '--font-size-base': fontSizes.base,
  '--font-size-lg': fontSizes.lg,
  '--font-size-xl': fontSizes.xl,
  '--font-size-2xl': fontSizes['2xl'],
  '--font-size-3xl': fontSizes['3xl'],
  '--font-size-4xl': fontSizes['4xl'],
  '--font-size-5xl': fontSizes['5xl'],
  '--font-size-6xl': fontSizes['6xl'],
  '--font-size-7xl': fontSizes['7xl'],

  // Line heights
  '--line-height-none': lineHeights.none,
  '--line-height-tight': lineHeights.tight,
  '--line-height-snug': lineHeights.snug,
  '--line-height-normal': lineHeights.normal,
  '--line-height-relaxed': lineHeights.relaxed,
  '--line-height-loose': lineHeights.loose,

  // Letter spacing
  '--letter-spacing-tighter': letterSpacings.tighter,
  '--letter-spacing-tight': letterSpacings.tight,
  '--letter-spacing-normal': letterSpacings.normal,
  '--letter-spacing-wide': letterSpacings.wide,
  '--letter-spacing-wider': letterSpacings.wider,
  '--letter-spacing-widest': letterSpacings.widest,
} as const

// Font Loading and Optimization Strategy
export const fontOptimization = {
  // Critical font subsets for performance
  subsets: {
    latin: 'U+0020-007F',
    latinExt: 'U+0100-017F,U+0180-024F',
    chinese: 'U+4E00-9FFF',
    symbols: 'U+2000-206F,U+2070-209F,U+20A0-20CF',
  },
  
  // Font display strategy
  display: 'swap' as const,
  
  // Preload critical fonts
  preload: [
    {
      href: '/fonts/noto-sans-tc/NotoSansTC-Regular.woff2',
      as: 'font',
      type: 'font/woff2',
      crossorigin: 'anonymous',
    },
    {
      href: '/fonts/inter/Inter-Regular.woff2',
      as: 'font',
      type: 'font/woff2',
      crossorigin: 'anonymous',
    },
  ],

  // Font face declarations
  fontFace: [
    {
      fontFamily: 'Noto Sans TC',
      src: [
        'url(/fonts/noto-sans-tc/NotoSansTC-Regular.woff2) format("woff2")',
        'url(/fonts/noto-sans-tc/NotoSansTC-Regular.woff) format("woff")',
      ],
      fontWeight: '400',
      fontStyle: 'normal',
      fontDisplay: 'swap',
    },
    {
      fontFamily: 'Inter',
      src: [
        'url(/fonts/inter/Inter-Regular.woff2) format("woff2")',
        'url(/fonts/inter/Inter-Regular.woff) format("woff")',
      ],
      fontWeight: '400',
      fontStyle: 'normal',
      fontDisplay: 'swap',
    },
  ],
} as const

// Responsive Typography Utilities
export const responsiveTypography = {
  // Mobile breakpoints
  mobile: {
    display: {
      fontSize: fontSizes['4xl'],    // 36px on mobile
      lineHeight: lineHeights.tight, // 1.25
    },
    h1: {
      fontSize: fontSizes['2xl'],    // 24px on mobile
      lineHeight: lineHeights.snug,  // 1.375
    },
    h2: {
      fontSize: fontSizes.xl,        // 20px on mobile
      lineHeight: lineHeights.normal, // 1.5
    },
  },
  
  // Tablet breakpoints
  tablet: {
    display: {
      fontSize: fontSizes['5xl'],    // 48px on tablet
      lineHeight: lineHeights.tight, // 1.25
    },
    h1: {
      fontSize: fontSizes['3xl'],    // 30px on tablet
      lineHeight: lineHeights.snug,  // 1.375
    },
  },
} as const

// Typography utility classes for consistent spacing
export const typographySpacing = {
  // Paragraph spacing
  paragraph: {
    marginBottom: '1rem',
    maxWidth: '65ch', // Optimal reading width
  },
  
  // List spacing
  list: {
    marginBottom: '1rem',
    paddingLeft: '1.5rem',
  },
  
  // Quote spacing
  blockquote: {
    marginY: '1.5rem',
    paddingLeft: '1rem',
    borderLeft: '4px solid var(--color-border)',
    fontStyle: 'italic',
  },
} as const

export type FontFamily = keyof typeof fontFamilies
export type FontWeight = keyof typeof fontWeights
export type FontSize = keyof typeof fontSizes
export type LineHeight = keyof typeof lineHeights
export type LetterSpacing = keyof typeof letterSpacings
export type TypographyVariant = keyof typeof typography