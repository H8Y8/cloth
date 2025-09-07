'use client'

import { forwardRef, useEffect, useRef } from 'react'
import { cn } from '../../lib/utils'
import { addTouchFeedback, triggerHapticFeedback } from '../../lib/touch-utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'

export interface TouchButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'gradient'
  size?: 'sm' | 'default' | 'lg' | 'xl'
  hapticFeedback?: boolean
  touchFeedback?: boolean
  minTouchTarget?: boolean
  children: React.ReactNode
}

export const TouchButton = forwardRef<HTMLButtonElement, TouchButtonProps>(
  ({
    className,
    variant = 'default',
    size = 'default',
    hapticFeedback = true,
    touchFeedback = true,
    minTouchTarget = true,
    disabled,
    onClick,
    onTouchStart,
    children,
    ...props
  }, ref) => {
    const buttonRef = useRef<HTMLButtonElement>()
    const { isIOSSafari } = useIOSSafari()

    // Setup touch feedback
    useEffect(() => {
      const element = buttonRef.current
      if (!element || !touchFeedback) return

      return addTouchFeedback(element)
    }, [touchFeedback])

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return

      // Trigger haptic feedback on iOS
      if (hapticFeedback && isIOSSafari) {
        triggerHapticFeedback('light')
      }

      onClick?.(event)
    }

    const handleTouchStart = (event: React.TouchEvent<HTMLButtonElement>) => {
      if (disabled) return

      onTouchStart?.(event)
    }

    const baseClasses = cn(
      // Base styles
      'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
      
      // Touch optimizations
      'touch-manipulation select-none',
      '-webkit-tap-highlight-color: transparent',
      
      // Minimum touch target for mobile
      minTouchTarget && 'min-h-[44px] min-w-[44px]',
      
      // Touch feedback
      touchFeedback && 'touch-feedback active:scale-[0.98]',
      
      // Size variants
      {
        'h-8 px-3 text-xs': size === 'sm',
        'h-10 px-4 text-sm': size === 'default',
        'h-12 px-6 text-base': size === 'lg',
        'h-14 px-8 text-lg': size === 'xl',
      },
      
      // Style variants
      {
        'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-sm': variant === 'default',
        'bg-gray-100 text-gray-900 hover:bg-gray-200 active:bg-gray-300': variant === 'secondary',
        'border border-gray-300 bg-transparent hover:bg-gray-50 active:bg-gray-100': variant === 'outline',
        'hover:bg-gray-100 active:bg-gray-200': variant === 'ghost',
        'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm': variant === 'destructive',
        'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 active:from-blue-800 active:to-purple-800 shadow-md': variant === 'gradient',
      },
      
      className
    )

    return (
      <button
        ref={(node) => {
          buttonRef.current = node || undefined
          if (typeof ref === 'function') {
            ref(node)
          } else if (ref) {
            ref.current = node
          }
        }}
        className={baseClasses}
        disabled={disabled}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        {...props}
      >
        {children}
      </button>
    )
  }
)

TouchButton.displayName = 'TouchButton'

// Specialized button variants for common use cases
export const PrimaryButton = forwardRef<HTMLButtonElement, Omit<TouchButtonProps, 'variant'>>(
  (props, ref) => (
    <TouchButton ref={ref} variant="default" {...props} />
  )
)

PrimaryButton.displayName = 'PrimaryButton'

export const SecondaryButton = forwardRef<HTMLButtonElement, Omit<TouchButtonProps, 'variant'>>(
  (props, ref) => (
    <TouchButton ref={ref} variant="secondary" {...props} />
  )
)

SecondaryButton.displayName = 'SecondaryButton'

export const GradientButton = forwardRef<HTMLButtonElement, Omit<TouchButtonProps, 'variant'>>(
  (props, ref) => (
    <TouchButton ref={ref} variant="gradient" {...props} />
  )
)

GradientButton.displayName = 'GradientButton'

// Floating Action Button (FAB) for mobile
export interface FABProps extends Omit<TouchButtonProps, 'size' | 'variant'> {
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center'
  size?: 'default' | 'large'
}

export const FloatingActionButton = forwardRef<HTMLButtonElement, FABProps>(
  ({ position = 'bottom-right', size = 'default', className, children, ...props }, ref) => {
    const { withSafeArea } = useIOSSafari()
    
    const positionClasses = {
      'bottom-right': `fixed bottom-4 right-4 ${withSafeArea('', 'bottom')} ${withSafeArea('', 'right')}`,
      'bottom-left': `fixed bottom-4 left-4 ${withSafeArea('', 'bottom')} ${withSafeArea('', 'left')}`,
      'bottom-center': `fixed bottom-4 left-1/2 transform -translate-x-1/2 ${withSafeArea('', 'bottom')}`,
    }

    const sizeClasses = {
      default: 'h-14 w-14',
      large: 'h-16 w-16',
    }

    return (
      <TouchButton
        ref={ref}
        variant="gradient"
        className={cn(
          positionClasses[position],
          sizeClasses[size],
          'rounded-full shadow-lg hover:shadow-xl active:shadow-md z-50',
          className
        )}
        {...props}
      >
        {children}
      </TouchButton>
    )
  }
)

FloatingActionButton.displayName = 'FloatingActionButton'