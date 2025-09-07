'use client'

import { forwardRef, useState, useId, ReactNode, ReactElement, cloneElement } from 'react'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const formFieldVariants = cva(
  'relative flex flex-col gap-2 w-full',
  {
    variants: {
      size: {
        sm: 'gap-1.5',
        md: 'gap-2',
        lg: 'gap-3',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
)

const labelVariants = cva(
  'block font-medium text-foreground transition-colors duration-fast',
  {
    variants: {
      size: {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg',
      },
      required: {
        true: "after:content-['*'] after:ml-1 after:text-danger",
        false: '',
      },
      disabled: {
        true: 'text-muted cursor-not-allowed',
        false: '',
      },
    },
    defaultVariants: {
      size: 'md',
      required: false,
      disabled: false,
    },
  }
)

const helpTextVariants = cva(
  'text-sm transition-colors duration-fast',
  {
    variants: {
      variant: {
        default: 'text-muted',
        error: 'text-danger',
        success: 'text-success',
        warning: 'text-warning',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

interface FormFieldProps extends VariantProps<typeof formFieldVariants> {
  children: ReactNode
  label?: string
  description?: string
  errorMessage?: string
  successMessage?: string
  warningMessage?: string
  required?: boolean
  disabled?: boolean
  className?: string
  labelClassName?: string
  contentClassName?: string
}

const FormField = forwardRef<HTMLDivElement, FormFieldProps>(
  ({ 
    children,
    label,
    description,
    errorMessage,
    successMessage,
    warningMessage,
    required = false,
    disabled = false,
    size,
    className,
    labelClassName,
    contentClassName,
    ...props
  }, ref) => {
    const fieldId = useId()
    
    const helpText = errorMessage || successMessage || warningMessage || description
    const helpTextVariant = errorMessage 
      ? 'error' 
      : successMessage 
        ? 'success' 
        : warningMessage 
          ? 'warning' 
          : 'default'

    return (
      <div
        ref={ref}
        className={cn(formFieldVariants({ size }), className)}
        {...props}
      >
        {label && (
          <label
            htmlFor={fieldId}
            className={cn(
              labelVariants({ size, required, disabled }),
              labelClassName
            )}
          >
            {label}
          </label>
        )}
        
        <div className={cn('relative', contentClassName)}>
          {/* Clone children to pass fieldId */}
          {typeof children === 'object' && children && 'props' in children 
            ? cloneElement(children as ReactElement, { 
                id: fieldId,
                'aria-describedby': helpText ? `${fieldId}-help` : undefined,
                'aria-invalid': !!errorMessage,
                disabled,
              })
            : children
          }
        </div>

        {helpText && (
          <div
            id={`${fieldId}-help`}
            className={cn(helpTextVariants({ variant: helpTextVariant }))}
            role={errorMessage ? 'alert' : 'status'}
            aria-live={errorMessage ? 'assertive' : 'polite'}
          >
            <div className="flex items-start gap-2">
              {errorMessage && (
                <svg 
                  className="w-4 h-4 mt-0.5 flex-shrink-0" 
                  viewBox="0 0 20 20" 
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              )}
              {successMessage && (
                <svg 
                  className="w-4 h-4 mt-0.5 flex-shrink-0" 
                  viewBox="0 0 20 20" 
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.236 4.53L7.53 10.06a.75.75 0 00-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                </svg>
              )}
              {warningMessage && (
                <svg 
                  className="w-4 h-4 mt-0.5 flex-shrink-0" 
                  viewBox="0 0 20 20" 
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              )}
              <span>{helpText}</span>
            </div>
          </div>
        )}
      </div>
    )
  }
)

FormField.displayName = 'FormField'

export { FormField, formFieldVariants, labelVariants, helpTextVariants }
export type { FormFieldProps }