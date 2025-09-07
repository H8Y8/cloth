'use client'

import { forwardRef, useState, InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const textFieldVariants = cva(
  [
    // Base styles - iOS Safari optimized
    'w-full rounded-lg border font-primary transition-smooth',
    'touch-target min-h-touch px-4 py-3',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
    'placeholder:text-muted placeholder:transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-50',
    // Typography - prevent iOS zoom
    'text-base sm:text-sm',
    // Performance optimizations
    'will-change-[border-color,box-shadow] gpu-accelerated',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-surface border-border text-foreground',
          'hover:border-primary-300 focus:border-primary-500',
          'dark:bg-neutral-900 dark:border-neutral-700',
        ],
        filled: [
          'bg-neutral-100 border-transparent text-foreground',
          'hover:bg-neutral-200 focus:bg-surface focus:border-primary-500',
          'dark:bg-neutral-800 dark:hover:bg-neutral-700',
        ],
        glass: [
          'glass-card bg-glass-primary border-glass-border text-foreground',
          'hover:border-glass-border focus:border-primary-500',
        ],
        error: [
          'bg-surface border-danger text-foreground',
          'focus:border-danger-500 focus:ring-danger-500',
          'placeholder:text-danger-300',
        ],
        success: [
          'bg-surface border-success text-foreground',
          'focus:border-success-500 focus:ring-success-500',
        ],
      },
      size: {
        sm: 'px-3 py-2 text-sm min-h-10',
        md: 'px-4 py-3 text-base min-h-touch',
        lg: 'px-6 py-4 text-lg min-h-12',
      },
      rounded: {
        none: 'rounded-none',
        sm: 'rounded-sm',
        md: 'rounded-md',
        lg: 'rounded-lg',
        xl: 'rounded-xl',
        full: 'rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      rounded: 'lg',
    },
  }
)

interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof textFieldVariants> {
  /** Show loading state */
  loading?: boolean
  /** Left icon slot */
  leftIcon?: React.ReactNode
  /** Right icon slot */
  rightIcon?: React.ReactNode
  /** Clear button functionality */
  clearable?: boolean
  /** Character counter */
  showCount?: boolean
  /** Debounce delay for onChange */
  debounceDelay?: number
  /** Custom container className */
  containerClassName?: string
}

const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({
    className,
    variant,
    size,
    rounded,
    loading,
    leftIcon,
    rightIcon,
    clearable,
    showCount,
    maxLength,
    value,
    onChange,
    debounceDelay = 300,
    containerClassName,
    disabled,
    ...props
  }, ref) => {
    const [internalValue, setInternalValue] = useState(value || '')
    const [isFocused, setIsFocused] = useState(false)
    const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout>()

    const controlledValue = value !== undefined ? value : internalValue
    const hasValue = String(controlledValue).length > 0
    const characterCount = String(controlledValue).length
    const isOverLimit = maxLength ? characterCount > maxLength : false

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value
      
      if (value === undefined) {
        setInternalValue(newValue)
      }

      // Debounced onChange for performance
      if (onChange) {
        if (debounceTimer) {
          clearTimeout(debounceTimer)
        }
        
        const timer = setTimeout(() => {
          onChange(e)
        }, debounceDelay)
        
        setDebounceTimer(timer)
      }
    }

    const handleClear = () => {
      const syntheticEvent = {
        target: { value: '' },
        currentTarget: { value: '' },
      } as React.ChangeEvent<HTMLInputElement>

      if (value === undefined) {
        setInternalValue('')
      }
      
      if (onChange) {
        onChange(syntheticEvent)
      }
    }

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true)
      props.onFocus?.(e)
    }

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false)
      props.onBlur?.(e)
    }

    // Dynamic variant based on state
    const currentVariant = isOverLimit ? 'error' : variant

    return (
      <div className={cn('relative w-full', containerClassName)}>
        <div className="relative flex items-center">
          {/* Left Icon */}
          {leftIcon && (
            <div className="absolute left-3 z-10 flex items-center pointer-events-none">
              <div className="w-5 h-5 text-muted transition-colors duration-fast">
                {leftIcon}
              </div>
            </div>
          )}

          {/* Input Field */}
          <input
            ref={ref}
            className={cn(
              textFieldVariants({ variant: currentVariant, size, rounded }),
              leftIcon && 'pl-10',
              (rightIcon || clearable || loading) && 'pr-10',
              isFocused && 'animate-glow',
              className
            )}
            value={controlledValue}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            disabled={disabled || loading}
            maxLength={maxLength}
            {...props}
          />

          {/* Right Side Icons */}
          <div className="absolute right-3 z-10 flex items-center gap-1">
            {/* Loading Spinner */}
            {loading && (
              <div className="w-5 h-5 animate-spin text-muted">
                <svg 
                  viewBox="0 0 24 24" 
                  fill="none"
                  className="w-full h-full"
                >
                  <circle 
                    cx="12" 
                    cy="12" 
                    r="10" 
                    stroke="currentColor" 
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="32"
                    strokeDashoffset="32"
                    className="animate-spin"
                  />
                </svg>
              </div>
            )}

            {/* Clear Button */}
            {clearable && hasValue && !loading && (
              <button
                type="button"
                onClick={handleClear}
                className={cn(
                  'w-5 h-5 flex items-center justify-center rounded-full',
                  'text-muted hover:text-foreground hover:bg-neutral-200',
                  'transition-colors duration-fast touch-target-small',
                  'dark:hover:bg-neutral-700',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
                )}
                aria-label="Clear input"
                tabIndex={-1}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            )}

            {/* Right Icon */}
            {rightIcon && !loading && (
              <div className="w-5 h-5 text-muted transition-colors duration-fast">
                {rightIcon}
              </div>
            )}
          </div>
        </div>

        {/* Character Counter */}
        {showCount && maxLength && (
          <div className="mt-1 flex justify-end">
            <span 
              className={cn(
                'text-xs transition-colors duration-fast',
                isOverLimit ? 'text-danger' : 'text-muted'
              )}
            >
              {characterCount}/{maxLength}
            </span>
          </div>
        )}
      </div>
    )
  }
)

TextField.displayName = 'TextField'

export { TextField, textFieldVariants }
export type { TextFieldProps }