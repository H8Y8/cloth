/**
 * Animated Button Component
 * 
 * A highly interactive button component that provides rich feedback through
 * animations. Implements the visual storytelling principles with proper
 * accessibility support and iOS Safari optimizations.
 */

'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { primaryButton, secondaryButton, glassButton } from '@/lib/animations/interactions';
import { HapticFeedback } from '@/lib/animations/interactions';

// =============================================================================
// BUTTON VARIANTS & STYLING
// =============================================================================

const buttonVariants = cva(
  [
    // Base styles with hardware acceleration
    'inline-flex items-center justify-center gap-2',
    'rounded-lg border font-medium transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    'select-none touch-manipulation', // iOS optimizations
    'transform-gpu will-change-transform', // Hardware acceleration
    
    // Touch-friendly sizing
    'min-h-touch min-w-touch',
  ],
  {
    variants: {
      variant: {
        primary: [
          'bg-primary-500 text-white border-primary-500',
          'hover:bg-primary-600 hover:border-primary-600',
          'active:bg-primary-700 active:border-primary-700',
        ],
        secondary: [
          'bg-transparent text-foreground border-border',
          'hover:bg-primary-50 hover:border-primary-300 hover:text-primary-700',
          'active:bg-primary-100 active:border-primary-500',
        ],
        glass: [
          'bg-glass-primary backdrop-blur-sm border-glass-border text-foreground',
          'hover:bg-glass-secondary hover:backdrop-blur-md',
          'active:bg-glass-primary active:backdrop-blur-sm',
        ],
        ghost: [
          'bg-transparent border-transparent text-foreground',
          'hover:bg-neutral-100 hover:text-foreground',
          'active:bg-neutral-200',
        ],
        destructive: [
          'bg-danger-500 text-white border-danger-500',
          'hover:bg-danger-600 hover:border-danger-600',
          'active:bg-danger-700 active:border-danger-700',
        ],
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-10 px-4 py-2 text-sm',
        lg: 'h-11 px-8 text-base',
        xl: 'h-12 px-8 text-lg',
        icon: 'h-10 w-10 p-0',
      },
      animation: {
        standard: '',
        bouncy: '',
        minimal: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      animation: 'standard',
    },
  }
);\n\n// =============================================================================\n// COMPONENT INTERFACE\n// =============================================================================\n\ninterface AnimatedButtonProps\n  extends Omit<HTMLMotionProps<'button'>, 'variants' | 'initial' | 'animate' | 'whileHover' | 'whileTap'>,\n    VariantProps<typeof buttonVariants> {\n  loading?: boolean;\n  success?: boolean;\n  icon?: React.ReactNode;\n  iconRight?: React.ReactNode;\n  hapticFeedback?: 'light' | 'medium' | 'heavy' | 'none';\n  reducedMotion?: boolean;\n  children: React.ReactNode;\n}\n\n// =============================================================================\n// ANIMATION VARIANT SELECTION\n// =============================================================================\n\nfunction getAnimationVariants(\n  variant: NonNullable<AnimatedButtonProps['variant']>,\n  animation: NonNullable<AnimatedButtonProps['animation']>\n) {\n  const variantMap = {\n    primary: primaryButton,\n    secondary: secondaryButton,\n    glass: glassButton,\n    ghost: secondaryButton, // Use secondary animation for ghost\n    destructive: primaryButton, // Use primary animation for destructive\n  };\n  \n  const baseVariants = variantMap[variant];\n  \n  // Modify based on animation preference\n  if (animation === 'minimal') {\n    return {\n      idle: baseVariants.idle,\n      hover: {\n        ...baseVariants.hover,\n        scale: 1.01, // Reduced scale\n        y: -1, // Reduced lift\n      },\n      tap: {\n        ...baseVariants.tap,\n        scale: 0.99, // Minimal press\n      },\n    };\n  }\n  \n  if (animation === 'bouncy') {\n    return {\n      ...baseVariants,\n      hover: {\n        ...baseVariants.hover,\n        scale: 1.05, // More pronounced\n        y: -4, // Higher lift\n      },\n      tap: {\n        ...baseVariants.tap,\n        scale: 0.95, // More compression\n      },\n    };\n  }\n  \n  return baseVariants;\n}\n\n// =============================================================================\n// COMPONENT IMPLEMENTATION\n// =============================================================================\n\nexport const AnimatedButton = React.forwardRef<HTMLButtonElement, AnimatedButtonProps>(\n  (\n    {\n      className,\n      variant = 'primary',\n      size = 'md',\n      animation = 'standard',\n      loading = false,\n      success = false,\n      icon,\n      iconRight,\n      hapticFeedback = 'light',\n      reducedMotion = false,\n      children,\n      onClick,\n      disabled,\n      ...props\n    },\n    ref\n  ) => {\n    const [isPressed, setIsPressed] = React.useState(false);\n    \n    // Get appropriate animation variants\n    const variants = React.useMemo(\n      () => getAnimationVariants(variant, animation),\n      [variant, animation]\n    );\n    \n    // Handle click with haptic feedback\n    const handleClick = React.useCallback(\n      (event: React.MouseEvent<HTMLButtonElement>) => {\n        if (disabled || loading) return;\n        \n        // Provide haptic feedback on supporting devices\n        if (hapticFeedback !== 'none') {\n          HapticFeedback[hapticFeedback]();\n        }\n        \n        onClick?.(event);\n      },\n      [disabled, loading, hapticFeedback, onClick]\n    );\n    \n    // Determine current animation state\n    const getCurrentState = () => {\n      if (loading) return 'loading';\n      if (success) return 'success';\n      if (isPressed) return 'tap';\n      return 'idle';\n    };\n    \n    // Content with loading and success states\n    const renderContent = () => {\n      if (loading) {\n        return (\n          <>\n            <motion.div\n              animate={{ rotate: 360 }}\n              transition={{\n                duration: 1,\n                repeat: Infinity,\n                ease: 'linear',\n              }}\n              className=\"w-4 h-4 border-2 border-current border-t-transparent rounded-full\"\n              aria-hidden=\"true\"\n            />\n            <span>Loading...</span>\n          </>\n        );\n      }\n      \n      if (success) {\n        return (\n          <>\n            <motion.div\n              initial={{ scale: 0 }}\n              animate={{ scale: 1 }}\n              transition={{\n                type: 'spring',\n                damping: 25,\n                stiffness: 200,\n              }}\n              className=\"w-4 h-4 flex items-center justify-center\"\n            >\n              <svg\n                viewBox=\"0 0 24 24\"\n                fill=\"none\"\n                stroke=\"currentColor\"\n                strokeWidth={2}\n                className=\"w-full h-full\"\n              >\n                <path d=\"M20 6L9 17l-5-5\" />\n              </svg>\n            </motion.div>\n            <span>Success!</span>\n          </>\n        );\n      }\n      \n      return (\n        <>\n          {icon && (\n            <span className=\"w-4 h-4 flex items-center justify-center\" aria-hidden=\"true\">\n              {icon}\n            </span>\n          )}\n          <span>{children}</span>\n          {iconRight && (\n            <span className=\"w-4 h-4 flex items-center justify-center\" aria-hidden=\"true\">\n              {iconRight}\n            </span>\n          )}\n        </>\n      );\n    };\n    \n    return (\n      <motion.button\n        ref={ref}\n        className={cn(buttonVariants({ variant, size, animation }), className)}\n        variants={reducedMotion ? { idle: {}, hover: {}, tap: {} } : variants}\n        initial=\"idle\"\n        animate={getCurrentState()}\n        whileHover={!disabled && !loading ? 'hover' : undefined}\n        whileTap={!disabled && !loading ? 'tap' : undefined}\n        onTapStart={() => setIsPressed(true)}\n        onTap={() => setIsPressed(false)}\n        onTapCancel={() => setIsPressed(false)}\n        onClick={handleClick}\n        disabled={disabled || loading}\n        // Accessibility\n        aria-disabled={disabled || loading}\n        aria-busy={loading}\n        {...props}\n      >\n        {renderContent()}\n      </motion.button>\n    );\n  }\n);\n\nAnimatedButton.displayName = 'AnimatedButton';\n\n// =============================================================================\n// PRESET BUTTON COMPONENTS\n// Common button patterns for the virtual try-on journey\n// =============================================================================\n\nexport const TryOnButton = React.forwardRef<\n  HTMLButtonElement,\n  Omit<AnimatedButtonProps, 'variant' | 'size' | 'icon'>\n>((props, ref) => (\n  <AnimatedButton\n    ref={ref}\n    variant=\"primary\"\n    size=\"lg\"\n    animation=\"bouncy\"\n    hapticFeedback=\"medium\"\n    icon={\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth={2}>\n        <path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5Z\" />\n        <path d=\"M12 5L8 21l4-7 4 7-4-16Z\" />\n      </svg>\n    }\n    {...props}\n  />\n));\n\nTryOnButton.displayName = 'TryOnButton';\n\nexport const ShareButton = React.forwardRef<\n  HTMLButtonElement,\n  Omit<AnimatedButtonProps, 'variant' | 'icon'>\n>((props, ref) => (\n  <AnimatedButton\n    ref={ref}\n    variant=\"glass\"\n    animation=\"standard\"\n    hapticFeedback=\"light\"\n    icon={\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth={2}>\n        <path d=\"M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8\" />\n        <polyline points=\"16,6 12,2 8,6\" />\n        <line x1=\"12\" y1=\"2\" x2=\"12\" y2=\"15\" />\n      </svg>\n    }\n    {...props}\n  />\n));\n\nShareButton.displayName = 'ShareButton';\n\nexport const RetryButton = React.forwardRef<\n  HTMLButtonElement,\n  Omit<AnimatedButtonProps, 'variant' | 'icon'>\n>((props, ref) => (\n  <AnimatedButton\n    ref={ref}\n    variant=\"secondary\"\n    animation=\"minimal\"\n    hapticFeedback=\"light\"\n    icon={\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth={2}>\n        <path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" />\n        <path d=\"M21 3v5h-5\" />\n        <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" />\n        <path d=\"M8 16H3v5\" />\n      </svg>\n    }\n    {...props}\n  />\n));\n\nRetryButton.displayName = 'RetryButton';"