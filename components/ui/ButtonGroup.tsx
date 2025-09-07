'use client'

import React, { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { Button, type ButtonProps } from './Button'

const buttonGroupVariants = cva(
  [
    'inline-flex items-center justify-center',
    'rounded-xl border border-border shadow-sm',
    'overflow-hidden', // Ensures proper border radius clipping
  ],
  {
    variants: {
      orientation: {
        horizontal: 'flex-row',
        vertical: 'flex-col',
      },
      size: {
        sm: 'gap-0',
        md: 'gap-0', 
        lg: 'gap-0',
        xl: 'gap-0',
      },
      variant: {
        default: 'bg-surface',
        glass: 'glass-card backdrop-blur-xl border-glass-border',
      },
      fullWidth: {
        true: 'w-full',
        false: 'w-auto',
      },
    },
    defaultVariants: {
      orientation: 'horizontal',
      size: 'md',
      variant: 'default',
      fullWidth: false,
    },
  }
)

export interface ButtonGroupProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof buttonGroupVariants> {
  /** Button group items */
  children: React.ReactNode
  /** Exclusive selection (radio-like behavior) */
  exclusive?: boolean
  /** Currently selected value for exclusive groups */
  value?: string
  /** Callback for exclusive selection changes */
  onValueChange?: (value: string) => void
  /** Disabled state for entire group */
  disabled?: boolean
}

export interface ButtonGroupItemProps extends ButtonProps {
  /** Value for exclusive selection */
  value?: string
  /** Selected state for exclusive groups */
  selected?: boolean
}

const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(
  ({
    className,
    orientation,
    size,
    variant,
    fullWidth,
    children,
    exclusive = false,
    value,
    onValueChange,
    disabled,
    ...props
  }, ref) => {
    // Process children to handle exclusive selection and styling
    const processedChildren = React.Children.map(children, (child, index) => {
      if (!React.isValidElement(child)) return child
      
      // Skip if not a Button component
      if (child.type !== Button && child.type !== ButtonGroupItem) return child
      
      const isFirst = index === 0
      const isLast = index === React.Children.count(children) - 1
      const isMiddle = !isFirst && !isLast
      
      // Generate border radius classes based on position
      const getBorderRadius = () => {
        if (orientation === 'horizontal') {
          if (isFirst) return 'rounded-l-xl rounded-r-none'
          if (isLast) return 'rounded-r-xl rounded-l-none'
          if (isMiddle) return 'rounded-none'
        } else {
          if (isFirst) return 'rounded-t-xl rounded-b-none'
          if (isLast) return 'rounded-b-xl rounded-t-none'  
          if (isMiddle) return 'rounded-none'
        }
        return 'rounded-xl'
      }
      
      // Handle exclusive selection
      const childValue = (child.props as ButtonGroupItemProps).value
      const isSelected = exclusive && value && childValue === value
      
      const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        if (exclusive && childValue && onValueChange) {
          onValueChange(childValue)
        }
        
        // Call original onClick if provided
        if (child.props.onClick) {
          child.props.onClick(event)
        }
      }
      
      // Clone child with additional props
      return React.cloneElement(child as React.ReactElement<ButtonProps>, {
        className: cn(
          // Remove default border radius
          'rounded-none border-0 shadow-none',
          getBorderRadius(),
          // Add borders between items
          orientation === 'horizontal' ? (
            !isLast && 'border-r border-border/50'
          ) : (
            !isLast && 'border-b border-border/50'
          ),
          // Selected styling for exclusive groups
          isSelected && [
            'bg-primary-500 text-white',
            'hover:bg-primary-600',
            'active:bg-primary-700',
          ],
          child.props.className
        ),
        size: child.props.size || size,
        disabled: disabled || child.props.disabled,
        fullWidth: fullWidth,
        onClick: handleClick,
      })
    })
    
    return (
      <div
        ref={ref}
        className={cn(buttonGroupVariants({ 
          orientation, 
          size, 
          variant, 
          fullWidth, 
          className 
        }))}
        role={exclusive ? 'radiogroup' : 'group'}
        aria-disabled={disabled}
        {...props}
      >
        {processedChildren}
      </div>
    )
  }
)

ButtonGroup.displayName = 'ButtonGroup'

// ButtonGroupItem component for better ergonomics
const ButtonGroupItem = forwardRef<HTMLButtonElement, ButtonGroupItemProps>(
  ({ selected, ...props }, ref) => {
    return <Button ref={ref} {...props} />
  }
)

ButtonGroupItem.displayName = 'ButtonGroupItem'

export { ButtonGroup, ButtonGroupItem, buttonGroupVariants }
export type { ButtonGroupProps, ButtonGroupItemProps }