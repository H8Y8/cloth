'use client'

import { forwardRef, useEffect, useRef } from 'react'
import { cn } from '../../lib/utils'
import { preventZoomOnFocus } from '../../lib/touch-utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'

export interface TouchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  preventZoom?: boolean
  touchOptimized?: boolean
}

export const TouchInput = forwardRef<HTMLInputElement, TouchInputProps>(
  ({
    className,
    type = 'text',
    label,
    error,
    helperText,
    leftIcon,
    rightIcon,
    preventZoom = true,
    touchOptimized = true,
    disabled,
    onFocus,
    onBlur,
    ...props
  }, ref) => {
    const inputRef = useRef<HTMLInputElement>()
    const { isIOSSafari, isKeyboardVisible } = useIOSSafari()

    // Handle focus to prevent zoom
    const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
      if (preventZoom && isIOSSafari) {
        preventZoomOnFocus(event.target)
      }
      
      onFocus?.(event)
    }

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      onBlur?.(event)
    }

    // Setup font size to prevent zoom
    useEffect(() => {
      const input = inputRef.current
      if (!input || !preventZoom || !isIOSSafari) return

      // Ensure minimum 16px font size to prevent zoom
      const computedStyle = window.getComputedStyle(input)
      const fontSize = parseFloat(computedStyle.fontSize)
      
      if (fontSize < 16) {
        input.style.fontSize = '16px'
      }
    }, [preventZoom, isIOSSafari])

    const inputClasses = cn(
      // Base styles
      'flex w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'transition-colors duration-200',
      
      // Touch optimizations
      touchOptimized && [
        'touch-manipulation',
        'min-h-[44px]', // iOS recommended touch target
        '-webkit-appearance-none', // Remove iOS styling
        'appearance-none',
      ],
      
      // Prevent zoom styles
      preventZoom && isIOSSafari && 'text-base', // 16px minimum
      
      // Error state
      error && 'border-red-300 focus-visible:ring-red-500',
      
      // Icon padding
      leftIcon && 'pl-10',
      rightIcon && 'pr-10',
      
      // Keyboard visible adjustments
      isKeyboardVisible && isIOSSafari && 'transform-gpu', // Force hardware acceleration
      
      className
    )

    const containerClasses = cn(
      'relative w-full',
      disabled && 'opacity-50 pointer-events-none'
    )

    return (
      <div className="space-y-2">
        {label && (
          <label 
            htmlFor={props.id} 
            className="block text-sm font-medium text-gray-700"
          >
            {label}
          </label>
        )}
        
        <div className={containerClasses}>
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              {leftIcon}
            </div>
          )}
          
          <input
            ref={(node) => {
              inputRef.current = node || undefined
              if (typeof ref === 'function') {
                ref(node)
              } else if (ref) {
                ref.current = node
              }
            }}
            type={type}
            className={inputClasses}
            disabled={disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
            autoComplete={type === 'email' ? 'email' : type === 'password' ? 'current-password' : 'off'}
            autoCapitalize={type === 'email' ? 'none' : 'sentences'}
            autoCorrect={type === 'email' || type === 'password' ? 'off' : 'on'}
            spellCheck={type === 'email' || type === 'password' ? false : true}
            {...props}
          />
          
          {rightIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              {rightIcon}
            </div>
          )}
        </div>
        
        {(error || helperText) && (
          <div className="text-sm">
            {error ? (
              <p className="text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            ) : (
              <p className="text-gray-500">{helperText}</p>
            )}
          </div>
        )}
      </div>
    )
  }
)

TouchInput.displayName = 'TouchInput'

// Specialized input components
export const EmailInput = forwardRef<HTMLInputElement, Omit<TouchInputProps, 'type'>>(
  (props, ref) => (
    <TouchInput
      ref={ref}
      type="email"
      autoComplete="email"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      leftIcon={
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
        </svg>
      }
      {...props}
    />
  )
)

EmailInput.displayName = 'EmailInput'

export const PasswordInput = forwardRef<HTMLInputElement, Omit<TouchInputProps, 'type'>>(
  (props, ref) => (
    <TouchInput
      ref={ref}
      type="password"
      autoComplete="current-password"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      leftIcon={
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      }
      {...props}
    />
  )
)

PasswordInput.displayName = 'PasswordInput'

export const SearchInput = forwardRef<HTMLInputElement, Omit<TouchInputProps, 'type'>>(
  (props, ref) => (
    <TouchInput
      ref={ref}
      type="search"
      placeholder="Search..."
      leftIcon={
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      }
      {...props}
    />
  )
)

SearchInput.displayName = 'SearchInput'

// Textarea component with touch optimization
export interface TouchTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  helperText?: string
  preventZoom?: boolean
  touchOptimized?: boolean
  autoResize?: boolean
}

export const TouchTextarea = forwardRef<HTMLTextAreaElement, TouchTextareaProps>(
  ({
    className,
    label,
    error,
    helperText,
    preventZoom = true,
    touchOptimized = true,
    autoResize = true,
    disabled,
    onFocus,
    onBlur,
    onChange,
    ...props
  }, ref) => {
    const textareaRef = useRef<HTMLTextAreaElement>()
    const { isIOSSafari, isKeyboardVisible } = useIOSSafari()

    const handleFocus = (event: React.FocusEvent<HTMLTextAreaElement>) => {
      if (preventZoom && isIOSSafari) {
        preventZoomOnFocus(event.target)
      }
      
      onFocus?.(event)
    }

    const handleBlur = (event: React.FocusEvent<HTMLTextAreaElement>) => {
      onBlur?.(event)
    }

    const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (autoResize && textareaRef.current) {
        const textarea = textareaRef.current
        textarea.style.height = 'auto'
        textarea.style.height = `${textarea.scrollHeight}px`
      }
      
      onChange?.(event)
    }

    // Setup auto-resize
    useEffect(() => {
      if (autoResize && textareaRef.current) {
        const textarea = textareaRef.current
        textarea.style.height = 'auto'
        textarea.style.height = `${textarea.scrollHeight}px`
      }
    }, [autoResize, props.value, props.defaultValue])

    const textareaClasses = cn(
      // Base styles
      'flex w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'transition-colors duration-200',
      'resize-none', // Disable manual resize if auto-resize is enabled
      
      // Touch optimizations
      touchOptimized && [
        'touch-manipulation',
        'min-h-[88px]', // Larger touch target for textarea
        '-webkit-appearance-none',
        'appearance-none',
      ],
      
      // Prevent zoom styles
      preventZoom && isIOSSafari && 'text-base',
      
      // Error state
      error && 'border-red-300 focus-visible:ring-red-500',
      
      // Keyboard visible adjustments
      isKeyboardVisible && isIOSSafari && 'transform-gpu',
      
      className
    )

    return (
      <div className="space-y-2">
        {label && (
          <label 
            htmlFor={props.id} 
            className="block text-sm font-medium text-gray-700"
          >
            {label}
          </label>
        )}
        
        <textarea
          ref={(node) => {
            textareaRef.current = node || undefined
            if (typeof ref === 'function') {
              ref(node)
            } else if (ref) {
              ref.current = node
            }
          }}
          className={textareaClasses}
          disabled={disabled}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleChange}
          rows={autoResize ? 1 : props.rows || 3}
          {...props}
        />
        
        {(error || helperText) && (
          <div className="text-sm">
            {error ? (
              <p className="text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            ) : (
              <p className="text-gray-500">{helperText}</p>
            )}
          </div>
        )}
      </div>
    )
  }
)

TouchTextarea.displayName = 'TouchTextarea'