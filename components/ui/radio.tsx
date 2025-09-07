'use client'

import { forwardRef, createContext, useContext, InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const radioVariants = cva(
  [
    'relative peer touch-target min-w-touch min-h-touch',
    'rounded-full border-2 transition-all duration-fast',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'cursor-pointer appearance-none',
    'flex items-center justify-center',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-border bg-surface',
          'hover:border-primary-300 checked:border-primary-500 checked:bg-primary-500',
          'dark:border-neutral-600 dark:bg-neutral-800',
          'dark:hover:border-primary-400 dark:checked:border-primary-400 dark:checked:bg-primary-400',
        ],
        filled: [
          'border-neutral-300 bg-neutral-100',
          'hover:border-primary-300 hover:bg-neutral-200',
          'checked:border-primary-500 checked:bg-primary-500',
          'dark:border-neutral-600 dark:bg-neutral-700',
          'dark:hover:border-primary-400 dark:hover:bg-neutral-600',
        ],
        glass: [
          'glass-card border-glass-border bg-glass-secondary',
          'hover:border-primary-300 checked:border-primary-500 checked:bg-primary-500',
        ],
      },
      size: {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-6 h-6',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

const radioGroupVariants = cva('space-y-2', {
  variants: {
    orientation: {
      vertical: 'space-y-2 space-x-0',
      horizontal: 'flex flex-wrap gap-4 space-y-0',
    },
    size: {
      sm: 'gap-3',
      md: 'gap-4',
      lg: 'gap-6',
    },
  },
  defaultVariants: {
    orientation: 'vertical',
    size: 'md',
  },
})

const radioLabelVariants = cva(
  [
    'flex items-start gap-3 cursor-pointer group',
    'focus-within:outline-none',
    'min-h-touch touch-target-large py-1',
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

// Context for RadioGroup
interface RadioGroupContextType {
  name?: string
  value?: string
  disabled?: boolean
  variant?: VariantProps<typeof radioVariants>['variant']
  size?: VariantProps<typeof radioVariants>['size']
  onChange?: (value: string) => void
}

const RadioGroupContext = createContext<RadioGroupContextType | null>(null)

interface RadioGroupProps extends VariantProps<typeof radioGroupVariants> {
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  variant?: VariantProps<typeof radioVariants>['variant']
  children: React.ReactNode
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}

const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  ({
    name,
    value,
    defaultValue,
    onValueChange,
    disabled = false,
    variant = 'default',
    orientation,
    size,
    children,
    className,
    ...props
  }, ref) => {
    const handleChange = (newValue: string) => {
      onValueChange?.(newValue)
    }

    return (
      <RadioGroupContext.Provider 
        value={{
          name,
          value: value ?? defaultValue,
          disabled,
          variant,
          size,
          onChange: handleChange,
        }}
      >
        <div
          ref={ref}
          role="radiogroup"
          className={cn(radioGroupVariants({ orientation, size }), className)}
          {...props}
        >
          {children}
        </div>
      </RadioGroupContext.Provider>
    )
  }
)

RadioGroup.displayName = 'RadioGroup'

interface RadioProps 
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>,
    VariantProps<typeof radioVariants> {
  value: string
  children?: React.ReactNode
  description?: string
  icon?: React.ReactNode
  labelClassName?: string
  descriptionClassName?: string
}

const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({
    value,
    children,
    description,
    icon,
    variant,
    size,
    disabled: propDisabled,
    className,
    labelClassName,
    descriptionClassName,
    ...props
  }, ref) => {
    const context = useContext(RadioGroupContext)
    const disabled = propDisabled || context?.disabled || false
    const isChecked = context?.value === value
    const currentVariant = variant || context?.variant || 'default'
    const currentSize = size || context?.size || 'md'

    const handleChange = () => {
      if (!disabled) {
        context?.onChange?.(value)
      }
    }

    return (
      <label className={cn(
        radioLabelVariants({ disabled, size: currentSize }),
        labelClassName
      )}>
        <div className="relative flex-shrink-0">
          <input
            ref={ref}
            type="radio"
            name={context?.name}
            value={value}
            checked={isChecked}
            onChange={handleChange}
            disabled={disabled}
            className={cn(
              radioVariants({ variant: currentVariant, size: currentSize }),
              className
            )}
            {...props}
          />
          
          {/* Custom radio indicator */}
          {isChecked && (
            <div 
              className={cn(
                'absolute inset-0 flex items-center justify-center pointer-events-none',
                'transition-all duration-fast',
                disabled ? 'opacity-50' : ''
              )}
            >
              <div className={cn(
                'rounded-full bg-white transition-all duration-fast',
                currentSize === 'sm' && 'w-1.5 h-1.5',
                currentSize === 'md' && 'w-2 h-2',
                currentSize === 'lg' && 'w-2.5 h-2.5',
              )} />
            </div>
          )}
        </div>

        {(children || description || icon) && (
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {icon && (
                <div className={cn(
                  'flex-shrink-0 text-foreground',
                  disabled && 'opacity-50',
                  currentSize === 'sm' && 'w-4 h-4',
                  currentSize === 'md' && 'w-5 h-5',
                  currentSize === 'lg' && 'w-6 h-6',
                )}>
                  {icon}
                </div>
              )}
              
              {children && (
                <div className={cn(
                  'font-medium text-foreground transition-colors duration-fast',
                  'group-hover:text-primary-700 dark:group-hover:text-primary-300',
                  disabled && 'opacity-50',
                  currentSize === 'sm' && 'text-sm',
                  currentSize === 'md' && 'text-base',
                  currentSize === 'lg' && 'text-lg',
                )}>
                  {children}
                </div>
              )}
            </div>
            
            {description && (
              <p className={cn(
                'mt-1 text-muted transition-colors duration-fast',
                disabled && 'opacity-50',
                currentSize === 'sm' && 'text-xs',
                currentSize === 'md' && 'text-sm',
                currentSize === 'lg' && 'text-base',
                descriptionClassName
              )}>
                {description}
              </p>
            )}
          </div>
        )}
      </label>
    )
  }
)

Radio.displayName = 'Radio'

// Radio Card variant for enhanced selections
interface RadioCardProps extends Omit<RadioProps, 'children'> {
  title: string
  description?: string
  icon?: React.ReactNode
  badge?: React.ReactNode
  image?: string
  recommended?: boolean
  cardClassName?: string
}

const RadioCard = forwardRef<HTMLInputElement, RadioCardProps>(
  ({
    value,
    title,
    description,
    icon,
    badge,
    image,
    recommended = false,
    variant = 'default',
    disabled = false,
    cardClassName,
    ...props
  }, ref) => {
    const context = useContext(RadioGroupContext)
    const isChecked = context?.value === value
    const currentDisabled = disabled || context?.disabled || false

    const handleChange = () => {
      if (!currentDisabled) {
        context?.onChange?.(value)
      }
    }

    return (
      <label 
        className={cn(
          'relative block cursor-pointer group',
          currentDisabled && 'cursor-not-allowed'
        )}
      >
        <input
          ref={ref}
          type="radio"
          name={context?.name}
          value={value}
          checked={isChecked}
          onChange={handleChange}
          disabled={currentDisabled}
          className="sr-only peer"
          {...props}
        />
        
        <div className={cn(
          'relative rounded-lg border-2 p-4 transition-all duration-fast',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-1',
          'hover:border-primary-300 hover:bg-primary-50/50',
          'dark:hover:bg-primary-950/20',
          isChecked 
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30' 
            : 'border-border bg-surface',
          currentDisabled && 'opacity-50',
          cardClassName
        )}>
          {/* Recommended Badge */}
          {recommended && (
            <div className="absolute -top-2 -right-2 px-2 py-1 bg-primary-500 text-white text-xs font-medium rounded-full">
              Recommended
            </div>
          )}

          <div className="flex items-start gap-4">
            {/* Icon or Image */}
            {(icon || image) && (
              <div className="flex-shrink-0">
                {image ? (
                  <img 
                    src={image} 
                    alt={title}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 text-foreground">
                    {icon}
                  </div>
                )}
              </div>
            )}

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className={cn(
                    'font-medium text-foreground transition-colors duration-fast',
                    'group-hover:text-primary-700 dark:group-hover:text-primary-300'
                  )}>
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

            {/* Radio Indicator */}
            <div className={cn(
              'flex-shrink-0 w-5 h-5 rounded-full border-2 transition-all duration-fast',
              'flex items-center justify-center',
              isChecked 
                ? 'border-primary-500 bg-primary-500' 
                : 'border-border bg-surface group-hover:border-primary-300'
            )}>
              {isChecked && (
                <div className="w-2 h-2 rounded-full bg-white" />
              )}
            </div>
          </div>
        </div>
      </label>
    )
  }
)

RadioCard.displayName = 'RadioCard'

export { RadioGroup, Radio, RadioCard, radioVariants, radioGroupVariants, radioLabelVariants }
export type { RadioGroupProps, RadioProps, RadioCardProps }