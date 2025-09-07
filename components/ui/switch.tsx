'use client'

import { forwardRef, useState, InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const switchVariants = cva(
  [
    'relative inline-flex items-center rounded-full transition-all duration-moderate',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'cursor-pointer touch-target',
    'will-change-[background-color]',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-neutral-200 dark:bg-neutral-700',
          'data-[checked=true]:bg-primary-600 dark:data-[checked=true]:bg-primary-500',
        ],
        success: [
          'bg-neutral-200 dark:bg-neutral-700',
          'data-[checked=true]:bg-success-600 dark:data-[checked=true]:bg-success-500',
        ],
        warning: [
          'bg-neutral-200 dark:bg-neutral-700',
          'data-[checked=true]:bg-warning-600 dark:data-[checked=true]:bg-warning-500',
        ],
        danger: [
          'bg-neutral-200 dark:bg-neutral-700',
          'data-[checked=true]:bg-danger-600 dark:data-[checked=true]:bg-danger-500',
        ],
      },
      size: {
        sm: 'h-5 w-9',
        md: 'h-6 w-11',
        lg: 'h-7 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

const switchThumbVariants = cva(
  [
    'absolute left-0.5 inline-block rounded-full bg-white shadow-lg transition-all duration-moderate',
    'will-change-transform',
    'dark:bg-neutral-100',
  ],
  {
    variants: {
      size: {
        sm: 'h-4 w-4 data-[checked=true]:translate-x-4',
        md: 'h-5 w-5 data-[checked=true]:translate-x-5',
        lg: 'h-6 w-6 data-[checked=true]:translate-x-5',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
)

const switchLabelVariants = cva(
  [
    'flex items-center gap-3 cursor-pointer group',
    'min-h-touch touch-target-large',
  ],
  {
    variants: {
      disabled: {
        true: 'cursor-not-allowed opacity-50',
        false: '',
      },
      size: {
        sm: 'gap-2',
        md: 'gap-3',
        lg: 'gap-4',
      },
    },
    defaultVariants: {
      disabled: false,
      size: 'md',
    },
  }
)

interface SwitchProps 
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>,
    VariantProps<typeof switchVariants> {
  /** Controlled checked state */
  checked?: boolean
  /** Default checked state for uncontrolled mode */
  defaultChecked?: boolean
  /** Change handler */
  onCheckedChange?: (checked: boolean) => void
  /** Label text */
  children?: React.ReactNode
  /** Description text */
  description?: string
  /** Left icon */
  icon?: React.ReactNode
  /** Show loading state */
  loading?: boolean
  /** Custom thumb content */
  thumbContent?: React.ReactNode
  /** Label position */
  labelPosition?: 'left' | 'right'
  className?: string
  labelClassName?: string
  descriptionClassName?: string
}

const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({
    checked,
    defaultChecked = false,
    onCheckedChange,
    children,
    description,
    icon,
    loading = false,
    thumbContent,
    labelPosition = 'right',
    variant,
    size,
    disabled,
    className,
    labelClassName,
    descriptionClassName,
    onChange,
    ...props
  }, ref) => {
    const [internalChecked, setInternalChecked] = useState(defaultChecked)
    
    // Controlled vs uncontrolled
    const isChecked = checked !== undefined ? checked : internalChecked

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newChecked = e.target.checked
      
      if (checked === undefined) {
        setInternalChecked(newChecked)
      }
      
      onCheckedChange?.(newChecked)
      onChange?.(e)
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (!disabled && !loading) {
          const newChecked = !isChecked
          const syntheticEvent = {
            target: { checked: newChecked },
            currentTarget: { checked: newChecked },
          } as React.ChangeEvent<HTMLInputElement>
          
          handleChange(syntheticEvent)
        }
      }
    }

    const switchElement = (
      <div className="relative">
        <input
          ref={ref}
          type="checkbox"
          checked={isChecked}
          onChange={handleChange}
          disabled={disabled || loading}
          className="sr-only peer"
          {...props}
        />
        
        <div
          data-checked={isChecked}
          className={cn(
            switchVariants({ variant, size }),
            loading && 'pointer-events-none',
            className
          )}
          onKeyDown={handleKeyDown}
          tabIndex={disabled ? -1 : 0}
          role="switch"
          aria-checked={isChecked}
          aria-disabled={disabled}
        >
          {/* Track background pattern (optional) */}
          {isChecked && variant === 'default' && (
            <div className="absolute inset-0 rounded-full opacity-20">
              <div className="w-full h-full rounded-full bg-gradient-to-r from-transparent via-white to-transparent" />
            </div>
          )}
          
          {/* Thumb */}
          <div
            data-checked={isChecked}
            className={cn(
              switchThumbVariants({ size }),
              loading && 'animate-pulse'
            )}
          >
            {/* Loading spinner or custom thumb content */}
            {loading ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className={cn(
                  'animate-spin text-neutral-400',
                  size === 'sm' && 'w-2 h-2',
                  size === 'md' && 'w-3 h-3',
                  size === 'lg' && 'w-4 h-4',
                )}>
                  <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
                    <circle 
                      cx="12" 
                      cy="12" 
                      r="10" 
                      stroke="currentColor" 
                      strokeWidth="4"
                      strokeDasharray="32"
                      strokeDashoffset="32"
                    />
                  </svg>
                </div>
              </div>
            ) : thumbContent ? (
              <div className="w-full h-full flex items-center justify-center text-xs">
                {thumbContent}
              </div>
            ) : null}
          </div>
          
          {/* Optional track icons */}
          {size !== 'sm' && (
            <div className="absolute inset-0 flex items-center justify-between px-1 pointer-events-none">
              {/* Left icon (off state) */}
              <div className={cn(
                'transition-opacity duration-moderate',
                isChecked ? 'opacity-0' : 'opacity-60',
                size === 'md' && 'w-3 h-3',
                size === 'lg' && 'w-4 h-4',
                'text-neutral-500'
              )}>
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </div>
              
              {/* Right icon (on state) */}
              <div className={cn(
                'transition-opacity duration-moderate',
                isChecked ? 'opacity-80' : 'opacity-0',
                size === 'md' && 'w-3 h-3',
                size === 'lg' && 'w-4 h-4',
                'text-white'
              )}>
                <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
                  <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>
    )

    // Return switch without label if no children/description
    if (!children && !description) {
      return switchElement
    }

    // Return switch with label
    return (
      <label 
        className={cn(
          switchLabelVariants({ disabled, size }),
          labelPosition === 'left' && 'flex-row-reverse justify-between',
          labelClassName
        )}
      >
        {switchElement}
        
        <div className={cn(
          'flex-1',
          labelPosition === 'left' ? 'text-right' : 'text-left'
        )}>
          {children && (
            <div className={cn(
              'font-medium text-foreground transition-colors duration-fast',
              'group-hover:text-primary-700 dark:group-hover:text-primary-300',
              disabled && 'opacity-50',
              size === 'sm' && 'text-sm',
              size === 'md' && 'text-base',
              size === 'lg' && 'text-lg',
            )}>
              <div className="flex items-center gap-2">
                {icon && (
                  <div className={cn(
                    'flex-shrink-0 text-foreground',
                    disabled && 'opacity-50',
                    size === 'sm' && 'w-4 h-4',
                    size === 'md' && 'w-5 h-5',
                    size === 'lg' && 'w-6 h-6',
                  )}>
                    {icon}
                  </div>
                )}
                {children}
              </div>
            </div>
          )}
          
          {description && (
            <p className={cn(
              'mt-1 text-muted transition-colors duration-fast',
              disabled && 'opacity-50',
              size === 'sm' && 'text-xs',
              size === 'md' && 'text-sm',
              size === 'lg' && 'text-base',
              descriptionClassName
            )}>
              {description}
            </p>
          )}
        </div>
      </label>
    )
  }
)

Switch.displayName = 'Switch'

// Switch Card variant for enhanced selections
interface SwitchCardProps extends Omit<SwitchProps, 'children'> {
  title: string
  description?: string
  icon?: React.ReactNode
  badge?: React.ReactNode
  cardClassName?: string
}

const SwitchCard = forwardRef<HTMLInputElement, SwitchCardProps>(
  ({
    title,
    description,
    icon,
    badge,
    variant = 'default',
    disabled = false,
    cardClassName,
    ...props
  }, ref) => {
    return (
      <div className={cn(
        'relative rounded-lg border p-4 transition-all duration-fast',
        'hover:border-primary-300 hover:bg-primary-50/50',
        'dark:hover:bg-primary-950/20',
        'focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-1',
        disabled && 'opacity-50',
        cardClassName
      )}>
        <Switch
          ref={ref}
          variant={variant}
          disabled={disabled}
          labelPosition="left"
          className="w-full"
          {...props}
        >
          <div className="flex items-start gap-4 flex-1">
            {/* Icon */}
            {icon && (
              <div className="flex-shrink-0 w-6 h-6 text-foreground">
                {icon}
              </div>
            )}

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-medium text-foreground">
                    {title}
                  </h3>
                  
                  {description && (
                    <p className="mt-1 text-sm text-muted">
                      {description}
                    </p>
                  )}
                </div>

                {/* Badge */}
                {badge && (
                  <div className="flex-shrink-0">
                    {badge}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Switch>
      </div>
    )
  }
)

SwitchCard.displayName = 'SwitchCard'

export { Switch, SwitchCard, switchVariants, switchThumbVariants, switchLabelVariants }
export type { SwitchProps, SwitchCardProps }