'use client'

import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Validation rule types
export interface ValidationRule {
  required?: boolean | string
  minLength?: number | { value: number; message: string }
  maxLength?: number | { value: number; message: string }
  pattern?: RegExp | { value: RegExp; message: string }
  validate?: (value: any) => boolean | string | Promise<boolean | string>
  custom?: (value: any, formData: Record<string, any>) => boolean | string | Promise<boolean | string>
}

export interface FieldError {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'validate' | 'custom'
  message: string
}

export interface FormState {
  values: Record<string, any>
  errors: Record<string, FieldError>
  touched: Record<string, boolean>
  isSubmitting: boolean
  isValid: boolean
  submitCount: number
}

export interface FormValidationContextType {
  formState: FormState
  register: (name: string, rules?: ValidationRule) => {
    name: string
    value: any
    onChange: (value: any) => void
    onBlur: () => void
    error?: FieldError
    isValid: boolean
    isTouched: boolean
  }
  setValue: (name: string, value: any) => void
  setError: (name: string, error: FieldError) => void
  clearError: (name: string) => void
  validateField: (name: string, value?: any) => Promise<boolean>
  validateForm: () => Promise<boolean>
  reset: (values?: Record<string, any>) => void
  handleSubmit: (onValid: (data: Record<string, any>) => void | Promise<void>) => (e?: React.FormEvent) => Promise<void>
}

const FormValidationContext = createContext<FormValidationContextType | null>(null)

export interface FormProviderProps {
  children: ReactNode
  defaultValues?: Record<string, any>
  mode?: 'onChange' | 'onBlur' | 'onSubmit'
  reValidateMode?: 'onChange' | 'onBlur' | 'onSubmit'
  onSubmit?: (data: Record<string, any>) => void | Promise<void>
}

export function FormProvider({
  children,
  defaultValues = {},
  mode = 'onBlur',
  reValidateMode = 'onChange',
  onSubmit,
}: FormProviderProps) {
  const [formState, setFormState] = useState<FormState>({
    values: defaultValues,
    errors: {},
    touched: {},
    isSubmitting: false,
    isValid: true,
    submitCount: 0,
  })

  const [fieldRules, setFieldRules] = useState<Record<string, ValidationRule>>({})

  // Validation helper
  const validateFieldValue = useCallback(async (
    name: string, 
    value: any, 
    rules: ValidationRule,
    allValues: Record<string, any>
  ): Promise<FieldError | null> => {
    // Required validation
    if (rules.required) {
      const isEmpty = value === undefined || value === null || value === '' || 
        (Array.isArray(value) && value.length === 0)
      
      if (isEmpty) {
        const message = typeof rules.required === 'string' 
          ? rules.required 
          : `${name} is required`
        return { type: 'required', message }
      }
    }

    // Skip other validations if empty (unless required)
    if (!value && !rules.required) return null

    // Min length validation
    if (rules.minLength && typeof value === 'string') {
      const minLength = typeof rules.minLength === 'number' 
        ? rules.minLength 
        : rules.minLength.value
      const message = typeof rules.minLength === 'object' 
        ? rules.minLength.message 
        : `Minimum length is ${minLength} characters`
      
      if (value.length < minLength) {
        return { type: 'minLength', message }
      }
    }

    // Max length validation
    if (rules.maxLength && typeof value === 'string') {
      const maxLength = typeof rules.maxLength === 'number' 
        ? rules.maxLength 
        : rules.maxLength.value
      const message = typeof rules.maxLength === 'object' 
        ? rules.maxLength.message 
        : `Maximum length is ${maxLength} characters`
      
      if (value.length > maxLength) {
        return { type: 'maxLength', message }
      }
    }

    // Pattern validation
    if (rules.pattern && typeof value === 'string') {
      const pattern = rules.pattern instanceof RegExp 
        ? rules.pattern 
        : rules.pattern.value
      const message = rules.pattern instanceof RegExp 
        ? `${name} format is invalid` 
        : rules.pattern.message
      
      if (!pattern.test(value)) {
        return { type: 'pattern', message }
      }
    }

    // Custom validate function
    if (rules.validate) {
      try {
        const result = await rules.validate(value)
        if (result !== true) {
          const message = typeof result === 'string' ? result : `${name} is invalid`
          return { type: 'validate', message }
        }
      } catch (error) {
        return { 
          type: 'validate', 
          message: error instanceof Error ? error.message : `${name} validation failed` 
        }
      }
    }

    // Custom validation with form context
    if (rules.custom) {
      try {
        const result = await rules.custom(value, allValues)
        if (result !== true) {
          const message = typeof result === 'string' ? result : `${name} is invalid`
          return { type: 'custom', message }
        }
      } catch (error) {
        return { 
          type: 'custom', 
          message: error instanceof Error ? error.message : `${name} validation failed` 
        }
      }
    }

    return null
  }, [])

  // Validate single field
  const validateField = useCallback(async (name: string, value?: any): Promise<boolean> => {
    const rules = fieldRules[name]
    if (!rules) return true

    const fieldValue = value !== undefined ? value : formState.values[name]
    const error = await validateFieldValue(name, fieldValue, rules, formState.values)

    setFormState(prev => {
      const newErrors = { ...prev.errors }
      if (error) {
        newErrors[name] = error
      } else {
        delete newErrors[name]
      }

      return {
        ...prev,
        errors: newErrors,
        isValid: Object.keys(newErrors).length === 0,
      }
    })

    return !error
  }, [fieldRules, formState.values, validateFieldValue])

  // Validate entire form
  const validateForm = useCallback(async (): Promise<boolean> => {
    const newErrors: Record<string, FieldError> = {}
    
    const validationPromises = Object.entries(fieldRules).map(async ([name, rules]) => {
      const value = formState.values[name]
      const error = await validateFieldValue(name, value, rules, formState.values)
      if (error) {
        newErrors[name] = error
      }
    })

    await Promise.all(validationPromises)

    setFormState(prev => ({
      ...prev,
      errors: newErrors,
      isValid: Object.keys(newErrors).length === 0,
    }))

    return Object.keys(newErrors).length === 0
  }, [fieldRules, formState.values, validateFieldValue])

  // Set field value
  const setValue = useCallback((name: string, value: any) => {
    setFormState(prev => ({
      ...prev,
      values: { ...prev.values, [name]: value },
    }))

    // Validate on change if revalidation mode is onChange and field has been touched
    if (reValidateMode === 'onChange' && formState.touched[name]) {
      validateField(name, value)
    }
  }, [reValidateMode, formState.touched, validateField])

  // Set field error
  const setError = useCallback((name: string, error: FieldError) => {
    setFormState(prev => ({
      ...prev,
      errors: { ...prev.errors, [name]: error },
      isValid: false,
    }))
  }, [])

  // Clear field error
  const clearError = useCallback((name: string) => {
    setFormState(prev => {
      const newErrors = { ...prev.errors }
      delete newErrors[name]
      
      return {
        ...prev,
        errors: newErrors,
        isValid: Object.keys(newErrors).length === 0,
      }
    })
  }, [])

  // Register field
  const register = useCallback((name: string, rules: ValidationRule = {}) => {
    // Store field rules
    setFieldRules(prev => ({ ...prev, [name]: rules }))

    // Initialize field value if not exists
    if (!(name in formState.values)) {
      setFormState(prev => ({
        ...prev,
        values: { ...prev.values, [name]: '' },
      }))
    }

    return {
      name,
      value: formState.values[name] || '',
      onChange: (value: any) => setValue(name, value),
      onBlur: () => {
        // Mark field as touched
        setFormState(prev => ({
          ...prev,
          touched: { ...prev.touched, [name]: true },
        }))

        // Validate on blur if validation mode is onBlur
        if (mode === 'onBlur' || (reValidateMode === 'onBlur' && formState.touched[name])) {
          validateField(name)
        }
      },
      error: formState.errors[name],
      isValid: !formState.errors[name],
      isTouched: !!formState.touched[name],
    }
  }, [formState.values, formState.errors, formState.touched, setValue, validateField, mode, reValidateMode])

  // Reset form
  const reset = useCallback((values?: Record<string, any>) => {
    const resetValues = values || defaultValues
    setFormState({
      values: resetValues,
      errors: {},
      touched: {},
      isSubmitting: false,
      isValid: true,
      submitCount: 0,
    })
  }, [defaultValues])

  // Handle form submission
  const handleSubmit = useCallback((onValid: (data: Record<string, any>) => void | Promise<void>) => {
    return async (e?: React.FormEvent) => {
      e?.preventDefault()
      
      setFormState(prev => ({ 
        ...prev, 
        isSubmitting: true,
        submitCount: prev.submitCount + 1,
      }))

      try {
        // Mark all fields as touched
        const touchedFields = Object.keys(fieldRules).reduce((acc, name) => {
          acc[name] = true
          return acc
        }, {} as Record<string, boolean>)

        setFormState(prev => ({
          ...prev,
          touched: { ...prev.touched, ...touchedFields },
        }))

        // Validate form
        const isValid = await validateForm()

        if (isValid) {
          await onValid(formState.values)
        }
      } finally {
        setFormState(prev => ({ ...prev, isSubmitting: false }))
      }
    }
  }, [fieldRules, validateForm, formState.values])

  const contextValue: FormValidationContextType = {
    formState,
    register,
    setValue,
    setError,
    clearError,
    validateField,
    validateForm,
    reset,
    handleSubmit,
  }

  return (
    <FormValidationContext.Provider value={contextValue}>
      {children}
    </FormValidationContext.Provider>
  )
}

// Hook to use form validation
export function useFormValidation() {
  const context = useContext(FormValidationContext)
  if (!context) {
    throw new Error('useFormValidation must be used within a FormProvider')
  }
  return context
}

// Form status component
interface FormStatusProps {
  showFieldCount?: boolean
  showSubmitCount?: boolean
  className?: string
}

export function FormStatus({ 
  showFieldCount = true, 
  showSubmitCount = false, 
  className 
}: FormStatusProps) {
  const { formState } = useFormValidation()
  
  const totalFields = Object.keys(formState.values).length
  const touchedFields = Object.keys(formState.touched).filter(name => formState.touched[name]).length
  const errorFields = Object.keys(formState.errors).length

  return (
    <div className={cn('text-xs text-muted space-y-1', className)}>
      {showFieldCount && (
        <div className="flex items-center justify-between">
          <span>Fields: {touchedFields}/{totalFields} touched</span>
          <span className={cn(
            errorFields === 0 ? 'text-success' : 'text-danger'
          )}>
            {errorFields === 0 ? '✓ Valid' : `${errorFields} error${errorFields !== 1 ? 's' : ''}`}
          </span>
        </div>
      )}
      
      {showSubmitCount && formState.submitCount > 0 && (
        <div>
          Submit attempts: {formState.submitCount}
        </div>
      )}
    </div>
  )
}

// Field error display component
interface FieldErrorProps {
  name: string
  className?: string
}

export function FieldError({ name, className }: FieldErrorProps) {
  const { formState } = useFormValidation()
  const error = formState.errors[name]
  const isTouched = formState.touched[name]

  if (!error || !isTouched) return null

  return (
    <div 
      className={cn('text-sm text-danger flex items-start gap-2 mt-1', className)}
      role="alert"
      aria-live="polite"
    >
      <svg className="w-4 h-4 mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      </svg>
      <span>{error.message}</span>
    </div>
  )
}

// Success message component
interface FieldSuccessProps {
  name: string
  message?: string
  className?: string
}

export function FieldSuccess({ name, message = 'Valid', className }: FieldSuccessProps) {
  const { formState } = useFormValidation()
  const error = formState.errors[name]
  const isTouched = formState.touched[name]
  const value = formState.values[name]

  if (error || !isTouched || !value) return null

  return (
    <div className={cn('text-sm text-success flex items-center gap-2 mt-1', className)}>
      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.236 4.53L7.53 10.06a.75.75 0 00-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
      </svg>
      <span>{message}</span>
    </div>
  )
}

// Form progress indicator
interface FormProgressProps {
  className?: string
}

export function FormProgress({ className }: FormProgressProps) {
  const { formState } = useFormValidation()
  
  const totalFields = Object.keys(formState.values).length
  const validFields = Object.keys(formState.values).filter(name => 
    formState.touched[name] && !formState.errors[name] && formState.values[name]
  ).length
  
  const progress = totalFields > 0 ? (validFields / totalFields) * 100 : 0

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">Form Progress</span>
        <span className="font-medium">{Math.round(progress)}%</span>
      </div>
      <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all duration-moderate"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

// Pre-built validation rules for common use cases
export const validationRules = {
  required: (message?: string): ValidationRule => ({
    required: message || 'This field is required',
  }),
  
  email: (message?: string): ValidationRule => ({
    pattern: {
      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
      message: message || 'Please enter a valid email address',
    },
  }),
  
  url: (message?: string): ValidationRule => ({
    pattern: {
      value: /^https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&=]*)$/,
      message: message || 'Please enter a valid URL',
    },
  }),
  
  minLength: (length: number, message?: string): ValidationRule => ({
    minLength: {
      value: length,
      message: message || `Minimum length is ${length} characters`,
    },
  }),
  
  maxLength: (length: number, message?: string): ValidationRule => ({
    maxLength: {
      value: length,
      message: message || `Maximum length is ${length} characters`,
    },
  }),
  
  fileSize: (maxSizeMB: number, message?: string): ValidationRule => ({
    validate: (file: File) => {
      if (!file) return true
      const maxSizeBytes = maxSizeMB * 1024 * 1024
      return file.size <= maxSizeBytes || message || `File size must be less than ${maxSizeMB}MB`
    },
  }),
  
  imageType: (message?: string): ValidationRule => ({
    validate: (file: File) => {
      if (!file) return true
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
      return allowedTypes.includes(file.type) || message || 'Only JPEG, PNG, and WebP images are allowed'
    },
  }),
}