'use client'

import { forwardRef, useState, useEffect, useMemo } from 'react'
import { cn, isValidUrl, debounce } from '@/lib/utils'
import { TextField, TextFieldProps } from './text-field'
import Image from 'next/image'

interface URLFieldProps extends Omit<TextFieldProps, 'type' | 'rightIcon'> {
  /** Show preview when URL is valid */
  showPreview?: boolean
  /** Allowed domains for validation */
  allowedDomains?: string[]
  /** Custom URL validator function */
  validator?: (url: string) => boolean | Promise<boolean>
  /** Preview size */
  previewSize?: 'sm' | 'md' | 'lg'
  /** Custom preview component */
  customPreview?: (url: string, isValid: boolean) => React.ReactNode
  /** Callback when URL validation changes */
  onValidationChange?: (isValid: boolean, url: string) => void
}

const FASHION_DOMAINS = [
  'amazon.com',
  'zara.com',
  'hm.com',
  'uniqlo.com',
  'nike.com',
  'adidas.com',
  'shopify.com',
  'etsy.com',
  'asos.com',
  'nordstrom.com',
  'macys.com',
  'gap.com',
  'target.com',
  'walmart.com',
  'shein.com',
  'aliexpress.com',
]

const URLField = forwardRef<HTMLInputElement, URLFieldProps>(
  ({
    showPreview = true,
    allowedDomains = FASHION_DOMAINS,
    validator,
    previewSize = 'md',
    customPreview,
    onValidationChange,
    value,
    onChange,
    className,
    containerClassName,
    ...props
  }, ref) => {
    const [urlValue, setUrlValue] = useState(value || '')
    const [isValidating, setIsValidating] = useState(false)
    const [isValidUrl, setIsValidUrl] = useState(false)
    const [previewData, setPreviewData] = useState<{
      title?: string
      description?: string
      image?: string
      siteName?: string
    } | null>(null)
    const [validationError, setValidationError] = useState<string>('')

    // Controlled vs uncontrolled value
    const currentValue = value !== undefined ? value : urlValue

    // Debounced URL validation
    const debouncedValidation = useMemo(
      () => debounce(async (url: string) => {
        if (!url) {
          setIsValidUrl(false)
          setPreviewData(null)
          setValidationError('')
          onValidationChange?.(false, url)
          return
        }

        setIsValidating(true)
        setValidationError('')

        try {
          // Basic URL format validation
          if (!isValidUrl(url)) {
            throw new Error('Invalid URL format')
          }

          const urlObj = new URL(url)
          
          // Domain validation
          if (allowedDomains.length > 0) {
            const isAllowedDomain = allowedDomains.some(domain => 
              urlObj.hostname === domain || 
              urlObj.hostname.endsWith(`.${domain}`)
            )
            
            if (!isAllowedDomain) {
              throw new Error(`Domain not supported. Please use URLs from: ${allowedDomains.slice(0, 3).join(', ')}...`)
            }
          }

          // Custom validator
          if (validator) {
            const customValid = await validator(url)
            if (!customValid) {
              throw new Error('URL validation failed')
            }
          }

          // Fetch preview data if URL is valid
          if (showPreview) {
            try {
              const response = await fetch('/api/url-preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url }),
              })

              if (response.ok) {
                const data = await response.json()
                setPreviewData(data)
              }
            } catch (previewError) {
              // Preview fetch failed, but URL is still valid
              console.warn('Failed to fetch URL preview:', previewError)
            }
          }

          setIsValidUrl(true)
          onValidationChange?.(true, url)
        } catch (error) {
          setIsValidUrl(false)
          setPreviewData(null)
          setValidationError(error instanceof Error ? error.message : 'Invalid URL')
          onValidationChange?.(false, url)
        } finally {
          setIsValidating(false)
        }
      }, 500),
      [allowedDomains, validator, showPreview, onValidationChange]
    )

    // Validate URL when value changes
    useEffect(() => {
      debouncedValidation(currentValue)
    }, [currentValue, debouncedValidation])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value
      
      if (value === undefined) {
        setUrlValue(newValue)
      }
      
      onChange?.(e)
    }

    const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
      const pastedText = e.clipboardData.getData('text')
      
      // Auto-detect and clean common URL formats
      let cleanUrl = pastedText.trim()
      
      // Add protocol if missing
      if (cleanUrl && !cleanUrl.match(/^https?:\/\//)) {
        cleanUrl = `https://${cleanUrl}`
      }

      // Create synthetic event with cleaned URL
      const syntheticEvent = {
        ...e,
        target: { ...e.target, value: cleanUrl },
        currentTarget: { ...e.currentTarget, value: cleanUrl },
      } as React.ChangeEvent<HTMLInputElement>

      if (value === undefined) {
        setUrlValue(cleanUrl)
      }
      
      onChange?.(syntheticEvent)
    }

    // Right icon based on validation state
    const getRightIcon = () => {
      if (isValidating) {
        return (
          <div className="w-4 h-4 animate-spin">
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
              <circle 
                cx="12" 
                cy="12" 
                r="10" 
                stroke="currentColor" 
                strokeWidth="2"
                strokeDasharray="32"
                strokeDashoffset="32"
                className="animate-spin"
              />
            </svg>
          </div>
        )
      }

      if (isValidUrl) {
        return (
          <div className="w-4 h-4 text-success">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.236 4.53L7.53 10.06a.75.75 0 00-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
            </svg>
          </div>
        )
      }

      if (validationError && currentValue) {
        return (
          <div className="w-4 h-4 text-danger">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
            </svg>
          </div>
        )
      }

      return (
        <div className="w-4 h-4 text-muted">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path d="M12.232 4.232a2.5 2.5 0 013.536 3.536l-1.225 1.224a.75.75 0 001.061 1.061l1.224-1.224a4 4 0 00-5.656-5.656l-3 3a4 4 0 00.225 5.865.75.75 0 00.977-1.138 2.5 2.5 0 01-.142-3.667l3-3z" />
            <path d="M11.603 7.963a.75.75 0 00-.977 1.138 2.5 2.5 0 01.142 3.667l-3 3a2.5 2.5 0 01-3.536-3.536l1.225-1.224a.75.75 0 00-1.061-1.061l-1.224 1.224a4 4 0 105.656 5.656l3-3a4 4 0 00-.225-5.865z" />
          </svg>
        </div>
      )
    }

    const previewSizes = {
      sm: 'h-12',
      md: 'h-16',
      lg: 'h-20'
    }

    return (
      <div className={cn('space-y-3', containerClassName)}>
        <TextField
          ref={ref}
          type="url"
          value={currentValue}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder="https://example.com/product-page"
          rightIcon={getRightIcon()}
          variant={validationError ? 'error' : isValidUrl ? 'success' : 'default'}
          loading={isValidating}
          clearable
          className={className}
          {...props}
        />

        {/* Validation Error */}
        {validationError && currentValue && (
          <div className="text-sm text-danger flex items-start gap-2">
            <svg className="w-4 h-4 mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
            <span>{validationError}</span>
          </div>
        )}

        {/* URL Preview */}
        {showPreview && isValidUrl && (customPreview ? customPreview(currentValue, isValidUrl) : previewData && (
          <div className={cn(
            'glass-card rounded-lg p-4 space-y-3',
            'border border-glass-border',
            'animate-fade-in'
          )}>
            <div className="flex items-start gap-3">
              {/* Preview Image */}
              {previewData.image && (
                <div className={cn(
                  'flex-shrink-0 rounded-md overflow-hidden bg-neutral-100 dark:bg-neutral-800',
                  previewSizes[previewSize],
                  'aspect-square'
                )}>
                  <Image
                    src={previewData.image}
                    alt={previewData.title || 'Preview'}
                    width={80}
                    height={80}
                    className="w-full h-full object-cover"
                    unoptimized // External URLs
                  />
                </div>
              )}

              {/* Preview Content */}
              <div className="flex-1 min-w-0 space-y-1">
                {previewData.title && (
                  <h3 className="font-medium text-foreground text-sm line-clamp-2">
                    {previewData.title}
                  </h3>
                )}
                
                {previewData.description && (
                  <p className="text-muted text-xs line-clamp-2">
                    {previewData.description}
                  </p>
                )}
                
                {previewData.siteName && (
                  <p className="text-muted text-xs flex items-center gap-1">
                    <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M12.232 4.232a2.5 2.5 0 013.536 3.536l-1.225 1.224a.75.75 0 001.061 1.061l1.224-1.224a4 4 0 00-5.656-5.656l-3 3a4 4 0 00.225 5.865.75.75 0 00.977-1.138 2.5 2.5 0 01-.142-3.667l3-3z" />
                    </svg>
                    {previewData.siteName}
                  </p>
                )}
              </div>
            </div>

            {/* Success indicator */}
            <div className="flex items-center gap-2 text-success text-xs">
              <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.236 4.53L7.53 10.06a.75.75 0 00-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
              </svg>
              <span>Valid product URL detected</span>
            </div>
          </div>
        ))}

        {/* Suggested Domains */}
        {!isValidUrl && !currentValue && allowedDomains.length > 0 && (
          <div className="text-xs text-muted">
            <p className="mb-2">Supported fashion retailers:</p>
            <div className="flex flex-wrap gap-1">
              {allowedDomains.slice(0, 6).map((domain) => (
                <span 
                  key={domain} 
                  className="px-2 py-1 bg-neutral-100 dark:bg-neutral-800 rounded text-xs"
                >
                  {domain}
                </span>
              ))}
              {allowedDomains.length > 6 && (
                <span className="px-2 py-1 text-muted">
                  +{allowedDomains.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }
)

URLField.displayName = 'URLField'

export { URLField }
export type { URLFieldProps }