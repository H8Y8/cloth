import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    // Custom breakpoint system: xs(360) / sm(480) / md(768) / lg(1024) / xl(1280) / 2xl(1536)
    screens: {
      'xs': '360px',
      'sm': '480px', 
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      // Color System
      colors: {
        // Primary brand colors
        primary: {
          50: "var(--color-primary-50)",
          100: "var(--color-primary-100)",
          200: "var(--color-primary-200)",
          300: "var(--color-primary-300)",
          400: "var(--color-primary-400)",
          500: "var(--color-primary-500)",
          600: "var(--color-primary-600)",
          700: "var(--color-primary-700)",
          800: "var(--color-primary-800)",
          900: "var(--color-primary-900)",
          950: "var(--color-primary-950)",
          DEFAULT: "var(--color-primary-500)",
        },
        // Secondary brand colors
        secondary: {
          50: "var(--color-secondary-50)",
          100: "var(--color-secondary-100)",
          200: "var(--color-secondary-200)",
          300: "var(--color-secondary-300)",
          400: "var(--color-secondary-400)",
          500: "var(--color-secondary-500)",
          600: "var(--color-secondary-600)",
          700: "var(--color-secondary-700)",
          800: "var(--color-secondary-800)",
          900: "var(--color-secondary-900)",
          950: "var(--color-secondary-950)",
          DEFAULT: "var(--color-secondary-500)",
        },
        // Semantic colors
        success: "var(--color-success-500)",
        warning: "var(--color-warning-500)",
        danger: "var(--color-danger-500)",
        info: "var(--color-info-500)",
        // Neutral colors
        neutral: {
          50: "var(--color-neutral-50)",
          100: "var(--color-neutral-100)",
          200: "var(--color-neutral-200)",
          300: "var(--color-neutral-300)",
          400: "var(--color-neutral-400)",
          500: "var(--color-neutral-500)",
          600: "var(--color-neutral-600)",
          700: "var(--color-neutral-700)",
          800: "var(--color-neutral-800)",
          900: "var(--color-neutral-900)",
          950: "var(--color-neutral-950)",
        },
        // App-specific semantic colors
        background: "var(--color-background)",
        foreground: "var(--color-foreground)",
        surface: "var(--color-surface)",
        border: "var(--color-border)",
        muted: "var(--color-muted)",
        accent: "var(--color-accent)",
        // Glass colors
        glass: {
          primary: "var(--color-glass-primary)",
          secondary: "var(--color-glass-secondary)",
          border: "var(--color-glass-border)",
        },
      },
      
      // Typography
      fontFamily: {
        primary: "var(--font-family-primary)".split(", "),
        secondary: "var(--font-family-secondary)".split(", "),
        mono: "var(--font-family-mono)".split(", "),
        sans: "var(--font-family-primary)".split(", "),
      },
      fontSize: {
        xs: "var(--font-size-xs)",
        sm: "var(--font-size-sm)",
        base: "var(--font-size-base)",
        lg: "var(--font-size-lg)",
        xl: "var(--font-size-xl)",
        "2xl": "var(--font-size-2xl)",
        "3xl": "var(--font-size-3xl)",
        "4xl": "var(--font-size-4xl)",
        "5xl": "var(--font-size-5xl)",
        "6xl": "var(--font-size-6xl)",
        "7xl": "var(--font-size-7xl)",
      },
      lineHeight: {
        none: "var(--line-height-none)",
        tight: "var(--line-height-tight)",
        snug: "var(--line-height-snug)",
        normal: "var(--line-height-normal)",
        relaxed: "var(--line-height-relaxed)",
        loose: "var(--line-height-loose)",
      },
      
      // Spacing (8px grid system)
      spacing: {
        1: "var(--spacing-1)",
        2: "var(--spacing-2)",
        3: "var(--spacing-3)",
        4: "var(--spacing-4)",
        6: "var(--spacing-6)",
        8: "var(--spacing-8)",
        12: "var(--spacing-12)",
        16: "var(--spacing-16)",
        24: "var(--spacing-24)",
        32: "var(--spacing-32)",
        // Touch-friendly spacing
        "touch-min": "var(--spacing-touch-minimum)",
        "touch-comfortable": "var(--spacing-touch-comfortable)",
        "touch-large": "var(--spacing-touch-large)",
      },
      
      // Border radius
      borderRadius: {
        sm: "var(--border-radius-sm)",
        DEFAULT: "var(--border-radius-base)",
        md: "var(--border-radius-md)",
        lg: "var(--border-radius-lg)",
        xl: "var(--border-radius-xl)",
        "2xl": "var(--border-radius-2xl)",
        "3xl": "var(--border-radius-3xl)",
        full: "var(--border-radius-full)",
      },
      
      // Box shadows
      boxShadow: {
        sm: "var(--shadow-sm)",
        DEFAULT: "var(--shadow-base)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
        "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
        inner: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",
        none: "none",
        // Glass shadows
        glass: "0 8px 32px 0 rgb(31 38 135 / 0.15)",
        "glass-dark": "0 8px 32px 0 rgb(0 0 0 / 0.3)",
      },
      
      // Animation durations
      transitionDuration: {
        instant: "var(--duration-instant)",
        fast: "var(--duration-fast)",
        DEFAULT: "var(--duration-normal)",
        moderate: "var(--duration-moderate)",
        slow: "var(--duration-slow)",
      },
      
      // Animation timing functions
      transitionTimingFunction: {
        smooth: "var(--easing-smooth)",
        ios: "var(--easing-ios-standard)",
      },
      
      // Custom keyframes for animations
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { transform: "translateY(100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "slide-down": {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "scale-in": {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "tryon-reveal": {
          "0%": { 
            transform: "scale(0.9) rotateY(-10deg)", 
            opacity: "0",
            filter: "blur(8px)"
          },
          "50%": {
            transform: "scale(1.02) rotateY(5deg)",
            opacity: "0.8",
            filter: "blur(2px)"
          },
          "100%": { 
            transform: "scale(1) rotateY(0deg)", 
            opacity: "1",
            filter: "blur(0px)"
          },
        },
        "bounce-gentle": {
          "0%, 20%, 53%, 80%, 100%": {
            animationTimingFunction: "cubic-bezier(0.215, 0.61, 0.355, 1)",
            transform: "translate3d(0, 0, 0)",
          },
          "40%, 43%": {
            animationTimingFunction: "cubic-bezier(0.755, 0.05, 0.855, 0.06)",
            transform: "translate3d(0, -8px, 0)",
          },
          "70%": {
            animationTimingFunction: "cubic-bezier(0.755, 0.05, 0.855, 0.06)",
            transform: "translate3d(0, -4px, 0)",
          },
          "90%": {
            transform: "translate3d(0, -1px, 0)",
          },
        },
        "pulse-gentle": {
          "0%, 100%": {
            opacity: "1",
          },
          "50%": {
            opacity: "0.7",
          },
        },
        "shake": {
          "0%, 100%": {
            transform: "translateX(0)",
          },
          "10%, 30%, 50%, 70%, 90%": {
            transform: "translateX(-2px)",
          },
          "20%, 40%, 60%, 80%": {
            transform: "translateX(2px)",
          },
        },
        "float": {
          "0%, 100%": {
            transform: "translateY(0px)",
          },
          "50%": {
            transform: "translateY(-4px)",
          },
        },
        "glow": {
          "0%, 100%": {
            boxShadow: "0 0 5px rgba(59, 130, 246, 0.3)",
          },
          "50%": {
            boxShadow: "0 0 20px rgba(59, 130, 246, 0.6)",
          },
        },
        // Toast and Modal animations
        "toast-progress": {
          "0%": { width: "0%" },
          "100%": { width: "100%" },
        },
        "slide-left": {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "slide-right": {
          "0%": { transform: "translateX(-100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "scale-out": {
          "0%": { transform: "scale(1)", opacity: "1" },
          "100%": { transform: "scale(0.8)", opacity: "0" },
        },
        "fade-out": {
          "0%": { opacity: "1" },
          "100%": { opacity: "0" },
        },
        // Progress animations
        "indeterminate": {
          "0%": { transform: "translateX(-100%)" },
          "50%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(100%)" },
        },
        // Drawer animations
        "drawer-slide-up": {
          "0%": { transform: "translateY(100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "drawer-slide-down": {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "drawer-slide-left": {
          "0%": { transform: "translateX(-100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "drawer-slide-right": {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
      },
      
      // Custom animations
      animation: {
        "fade-in": "fade-in var(--duration-normal) var(--easing-smooth)",
        "slide-up": "slide-up var(--duration-moderate) var(--easing-smooth)",
        "slide-down": "slide-down var(--duration-moderate) var(--easing-smooth)",
        "scale-in": "scale-in var(--duration-normal) var(--easing-smooth)",
        shimmer: "shimmer 1.5s infinite",
        "tryon-reveal": "tryon-reveal 600ms var(--easing-smooth)",
        "bounce-gentle": "bounce-gentle 1s ease-in-out",
        "pulse-gentle": "pulse-gentle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "shake": "shake 0.4s ease-in-out",
        "float": "float 3s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite",
        // Toast and Modal animations
        "slide-left": "slide-left var(--duration-normal) var(--easing-smooth)",
        "slide-right": "slide-right var(--duration-normal) var(--easing-smooth)",
        "scale-out": "scale-out var(--duration-normal) var(--easing-smooth)",
        "fade-out": "fade-out var(--duration-normal) var(--easing-smooth)",
        // Progress animations
        "indeterminate": "indeterminate 1.5s ease-in-out infinite",
        // Drawer animations
        "drawer-slide-up": "drawer-slide-up var(--duration-moderate) var(--easing-smooth)",
        "drawer-slide-down": "drawer-slide-down var(--duration-moderate) var(--easing-smooth)",
        "drawer-slide-left": "drawer-slide-left var(--duration-moderate) var(--easing-smooth)",
        "drawer-slide-right": "drawer-slide-right var(--duration-moderate) var(--easing-smooth)",
      },
      
      // Z-index scale
      zIndex: {
        hide: "-1",
        auto: "auto",
        base: "0",
        docked: "10",
        dropdown: "1000",
        sticky: "1100",
        banner: "1200",
        overlay: "1300",
        modal: "1400",
        popover: "1500",
        skipLink: "1600",
        toast: "1700",
        tooltip: "1800",
      },
      
      // Aspect ratios
      aspectRatio: {
        auto: "auto",
        square: "1 / 1",
        video: "16 / 9",
        photo: "4 / 3",
        portrait: "3 / 4",
        golden: "1.618 / 1",
        // App-specific ratios
        card: "1 / 1.2",
        'mobile-screen': "9 / 19.5",
        'desktop-screen': "16 / 10",
      },
      
      // Container sizes matching requirements: md(720), lg(960), xl(1140), 2xl(1320)
      maxWidth: {
        'xs': '20rem',
        'sm': '24rem',
        'md': '28rem',
        'lg': '32rem',
        'xl': '36rem',
        '2xl': '42rem',
        '3xl': '48rem',
        '4xl': '56rem',
        '5xl': '64rem',
        '6xl': '72rem',
        '7xl': '80rem',
        'container-sm': '640px',
        'container-md': '720px',  // Task requirement
        'container-lg': '960px',  // Task requirement  
        'container-xl': '1140px', // Task requirement
        'container-2xl': '1320px', // Task requirement
      },
      
      // Grid template columns for 12-column system
      gridTemplateColumns: {
        '13': 'repeat(13, minmax(0, 1fr))',
        '14': 'repeat(14, minmax(0, 1fr))',
        '15': 'repeat(15, minmax(0, 1fr))',
        '16': 'repeat(16, minmax(0, 1fr))',
        // Auto-fit patterns
        'auto-fit': 'repeat(auto-fit, minmax(min(100%, var(--item-min-width, 280px)), 1fr))',
        'auto-fill': 'repeat(auto-fill, minmax(min(100%, var(--item-min-width, 280px)), 1fr))',
        // Common responsive patterns
        'responsive-cards': 'repeat(auto-fit, minmax(280px, 1fr))',
        'responsive-gallery': 'repeat(auto-fill, minmax(240px, 1fr))',
      },
      
      // Extended column spans
      gridColumn: {
        'span-13': 'span 13 / span 13',
        'span-14': 'span 14 / span 14', 
        'span-15': 'span 15 / span 15',
        'span-16': 'span 16 / span 16',
      },
      
      // Touch-friendly spacing
      gap: {
        'touch': '0.75rem', // 12px - thumb-friendly
        'touch-lg': '1rem',  // 16px
        'card': '1.5rem',    // 24px - card internal spacing requirement
      },
      
      // Safe area utilities
      padding: {
        'safe': 'var(--safe-area-inset-top, 0) var(--safe-area-inset-right, 0) var(--safe-area-inset-bottom, 0) var(--safe-area-inset-left, 0)',
        'safe-t': 'var(--safe-area-inset-top, 0)',
        'safe-r': 'var(--safe-area-inset-right, 0)', 
        'safe-b': 'var(--safe-area-inset-bottom, 0)',
        'safe-l': 'var(--safe-area-inset-left, 0)',
        // Padding requirements: Desktop(96px), Mobile(20px)
        'container': '1.25rem', // 20px mobile
        'container-md': '6rem',  // 96px desktop
      },
      
      margin: {
        'safe': 'var(--safe-area-inset-top, 0) var(--safe-area-inset-right, 0) var(--safe-area-inset-bottom, 0) var(--safe-area-inset-left, 0)',
        'safe-t': 'var(--safe-area-inset-top, 0)',
        'safe-r': 'var(--safe-area-inset-right, 0)',
        'safe-b': 'var(--safe-area-inset-bottom, 0)', 
        'safe-l': 'var(--safe-area-inset-left, 0)',
      },
      
      // Minimum heights for full viewport handling
      minHeight: {
        'screen-safe': 'calc(100vh - var(--safe-area-inset-top, 0) - var(--safe-area-inset-bottom, 0))',
        'touch': 'var(--touch-target-min, 44px)', // Touch target compliance
      },
      
      height: {
        'screen-safe': 'calc(100vh - var(--safe-area-inset-top, 0) - var(--safe-area-inset-bottom, 0))',
        'touch': 'var(--touch-target-min, 44px)',
      },
      
      width: {
        'touch': 'var(--touch-target-min, 44px)',
      },
      
      minWidth: {
        'touch': 'var(--touch-target-min, 44px)',
        'scroll-item': 'var(--item-min-width, 280px)',
      },
    },
  },
  plugins: [
    // Custom plugin for grid utilities
    function({ addUtilities, addBase }: any) {
      // Add CSS custom properties to base
      addBase({
        ':root': {
          '--touch-target-min': '44px',
          '--item-min-width': '280px',
        },
        // Improved focus styles for animations
        '*:focus-visible': {
          outline: '2px solid var(--color-primary-500)',
          'outline-offset': '2px',
          'border-radius': '0.125rem',
        },
        // Reduced motion base styles
        '@media (prefers-reduced-motion: reduce)': {
          '*': {
            'animation-duration': '0.01ms !important',
            'animation-iteration-count': '1 !important',
            'transition-duration': '0.01ms !important',
            'scroll-behavior': 'auto !important',
          },
        },
      })
      
      // Add custom grid utilities
      addUtilities({
        '.grid-auto-fit': {
          'grid-template-columns': 'repeat(auto-fit, minmax(min(100%, var(--item-min-width)), 1fr))',
        },
        '.grid-auto-fill': {
          'grid-template-columns': 'repeat(auto-fill, minmax(min(100%, var(--item-min-width)), 1fr))',
        },
        '.touch-target': {
          'min-height': 'var(--touch-target-min)',
          'min-width': 'var(--touch-target-min)',
        },
        // Hardware acceleration utilities
        '.gpu-accelerated': {
          'transform': 'translateZ(0)',
          'will-change': 'transform',
          'backface-visibility': 'hidden',
        },
        '.transform-gpu': {
          'transform': 'translateZ(0)',
        },
        // Animation utilities
        '.animate-reduced-motion': {
          '@media (prefers-reduced-motion: reduce)': {
            'animation': 'none !important',
            'transition': 'none !important',
          },
        },
        '.transition-smooth': {
          'transition-duration': 'var(--duration-normal)',
          'transition-timing-function': 'var(--easing-smooth)',
        },
        '.transition-ios': {
          'transition-duration': 'var(--duration-normal)',
          'transition-timing-function': 'var(--easing-ios-standard)',
        },
        // Scrollbar utilities
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
          },
        },
        '.scrollbar-thin': {
          'scrollbar-width': 'thin',
          'scrollbar-color': 'rgb(203 213 225) rgb(241 245 249)',
          '&::-webkit-scrollbar': {
            width: '6px',
            height: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'rgb(241 245 249)',
            'border-radius': '3px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgb(203 213 225)',
            'border-radius': '3px',
            '&:hover': {
              background: 'rgb(148 163 184)',
            },
          },
        },
      })
    },
  ],
};
export default config;
