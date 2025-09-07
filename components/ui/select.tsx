'use client'

import { forwardRef, useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const selectTriggerVariants = cva(
  [
    'w-full rounded-lg border font-primary transition-smooth',
    'touch-target min-h-touch px-4 py-3 text-left',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'text-base sm:text-sm', // iOS Safari font size fix
    'flex items-center justify-between gap-2',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-surface border-border text-foreground',
          'hover:border-primary-300 focus:border-primary-500',
        ],
        filled: [
          'bg-neutral-100 border-transparent text-foreground',
          'hover:bg-neutral-200 focus:bg-surface focus:border-primary-500',
        ],
        glass: [
          'glass-card bg-glass-primary border-glass-border text-foreground',
          'hover:border-glass-border focus:border-primary-500',
        ],
      },
      size: {
        sm: 'px-3 py-2 text-sm min-h-10',
        md: 'px-4 py-3 text-base min-h-touch',
        lg: 'px-6 py-4 text-lg min-h-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

const selectContentVariants = cva(
  [
    'absolute z-dropdown w-full mt-2 rounded-lg border bg-surface shadow-lg',
    'animate-fade-in',
    'max-h-60 overflow-y-auto scrollbar-thin',
  ],
  {
    variants: {
      variant: {
        default: 'border-border',
        filled: 'border-border',
        glass: 'glass-card border-glass-border backdrop-blur-md',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

const selectItemVariants = cva(
  [
    'w-full px-4 py-3 text-left transition-colors duration-fast',
    'hover:bg-primary-50 focus:bg-primary-50 focus:outline-none',
    'dark:hover:bg-primary-950/30 dark:focus:bg-primary-950/30',
    'cursor-pointer touch-target text-base sm:text-sm',
    'flex items-center justify-between gap-2',
  ],
  {
    variants: {
      selected: {
        true: [
          'bg-primary-50 text-primary-700 font-medium',
          'dark:bg-primary-950/30 dark:text-primary-300',
        ],
        false: 'text-foreground',
      },
      disabled: {
        true: 'cursor-not-allowed opacity-50 hover:bg-transparent',
        false: '',
      },
    },
    defaultVariants: {
      selected: false,
      disabled: false,
    },
  }
)

interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  description?: string
  icon?: React.ReactNode
}

interface SelectProps extends VariantProps<typeof selectTriggerVariants> {
  /** Select options */
  options: SelectOption[]
  /** Current value */
  value?: string
  /** Default value for uncontrolled mode */
  defaultValue?: string
  /** Placeholder text */
  placeholder?: string
  /** Change handler */
  onValueChange?: (value: string) => void
  /** Disabled state */
  disabled?: boolean
  /** Custom trigger content */
  customTrigger?: (selected: SelectOption | undefined, isOpen: boolean) => React.ReactNode
  /** Allow search/filter */
  searchable?: boolean
  /** Custom search placeholder */
  searchPlaceholder?: string
  /** Loading state */
  loading?: boolean
  /** Error state */
  error?: boolean
  /** Custom empty state */
  emptyState?: React.ReactNode
  className?: string
  triggerClassName?: string
  contentClassName?: string
}

const Select = forwardRef<HTMLButtonElement, SelectProps>(
  ({
    options = [],
    value,
    defaultValue,
    placeholder = 'Select an option...',
    onValueChange,
    disabled = false,
    customTrigger,
    searchable = false,
    searchPlaceholder = 'Search options...',
    loading = false,
    error = false,
    emptyState,
    variant,
    size,
    className,
    triggerClassName,
    contentClassName,
    ...props
  }, ref) => {
    const [isOpen, setIsOpen] = useState(false)
    const [internalValue, setInternalValue] = useState(defaultValue || '')
    const [searchQuery, setSearchQuery] = useState('')
    const [focusedIndex, setFocusedIndex] = useState(-1)
    
    const triggerRef = useRef<HTMLButtonElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)

    // Controlled vs uncontrolled value
    const currentValue = value !== undefined ? value : internalValue
    const selectedOption = options.find(option => option.value === currentValue)

    // Filter options based on search
    const filteredOptions = searchable && searchQuery
      ? options.filter(option =>
          option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          option.value.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : options

    // Close dropdown when clicking outside
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          contentRef.current &&
          !contentRef.current.contains(event.target as Node) &&
          !triggerRef.current?.contains(event.target as Node)
        ) {
          setIsOpen(false)
          setSearchQuery('')
          setFocusedIndex(-1)
        }
      }

      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
      }
    }, [isOpen])

    // Focus search input when dropdown opens
    useEffect(() => {
      if (isOpen && searchable) {
        setTimeout(() => searchInputRef.current?.focus(), 100)
      }
    }, [isOpen, searchable])

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault()
          setIsOpen(true)
          setFocusedIndex(0)
        }
        return
      }

      switch (e.key) {
        case 'Escape':
          e.preventDefault()
          setIsOpen(false)
          setSearchQuery('')
          setFocusedIndex(-1)
          triggerRef.current?.focus()
          break
        
        case 'ArrowDown':
          e.preventDefault()
          setFocusedIndex(prev => 
            prev < filteredOptions.length - 1 ? prev + 1 : prev
          )
          break
        
        case 'ArrowUp':
          e.preventDefault()
          setFocusedIndex(prev => prev > 0 ? prev - 1 : prev)
          break
        
        case 'Enter':
        case ' ':
          if (!searchable || e.key === 'Enter') {
            e.preventDefault()
            const focusedOption = filteredOptions[focusedIndex]
            if (focusedOption && !focusedOption.disabled) {
              handleSelect(focusedOption.value)
            }
          }
          break
        
        case 'Tab':
          setIsOpen(false)
          setSearchQuery('')
          setFocusedIndex(-1)
          break
      }
    }

    const handleSelect = (optionValue: string) => {
      if (value === undefined) {
        setInternalValue(optionValue)
      }
      
      onValueChange?.(optionValue)
      setIsOpen(false)
      setSearchQuery('')
      setFocusedIndex(-1)
      triggerRef.current?.focus()
    }

    const handleTriggerClick = () => {
      if (!disabled && !loading) {
        setIsOpen(!isOpen)
        if (!isOpen) {
          setFocusedIndex(selectedOption ? filteredOptions.indexOf(selectedOption) : 0)
        }
      }
    }

    const currentVariant = error ? 'default' : variant

    return (
      <div className={cn('relative w-full', className)}>
        {/* Trigger Button */}
        <button
          ref={(element) => {
            if (typeof ref === 'function') ref(element)
            else if (ref) ref.current = element
            triggerRef.current = element
          }}
          type="button"
          onClick={handleTriggerClick}
          onKeyDown={handleKeyDown}
          disabled={disabled || loading}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          className={cn(
            selectTriggerVariants({ variant: currentVariant, size }),
            error && 'border-danger focus:border-danger focus:ring-danger',
            triggerClassName
          )}
          {...props}
        >
          <div className="flex-1 min-w-0">
            {customTrigger ? (
              customTrigger(selectedOption, isOpen)
            ) : (
              <div className="flex items-center gap-3">
                {selectedOption?.icon && (
                  <div className="w-4 h-4 flex-shrink-0">
                    {selectedOption.icon}
                  </div>
                )}
                <div className="text-left min-w-0">
                  {selectedOption ? (
                    <>
                      <div className="font-medium">{selectedOption.label}</div>
                      {selectedOption.description && (
                        <div className="text-xs text-muted mt-0.5">
                          {selectedOption.description}
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-muted">{placeholder}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Loading Spinner or Chevron */}
          <div className="flex-shrink-0 ml-2">
            {loading ? (
              <div className="w-4 h-4 animate-spin text-muted">
                <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="32" strokeDashoffset="32" />
                </svg>
              </div>
            ) : (
              <div className={cn(
                'w-4 h-4 text-muted transition-transform duration-fast',
                isOpen && 'rotate-180'
              )}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>
        </button>

        {/* Dropdown Content */}
        {isOpen && (
          <div
            ref={contentRef}
            className={cn(
              selectContentVariants({ variant: currentVariant }),
              contentClassName
            )}
            role="listbox"
          >
            {/* Search Input */}
            {searchable && (
              <div className="p-2 border-b border-border">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className={cn(
                    'w-full px-3 py-2 text-sm rounded-md border border-border',
                    'focus:outline-none focus:ring-2 focus:ring-primary-500',
                    'bg-surface text-foreground'
                  )}
                />
              </div>
            )}

            {/* Options */}
            <div className="py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-8 text-center text-muted">
                  {emptyState || (
                    searchQuery ? 'No options match your search.' : 'No options available.'
                  )}
                </div>
              ) : (
                filteredOptions.map((option, index) => (
                  <div
                    key={option.value}
                    role="option"
                    aria-selected={option.value === currentValue}
                    className={cn(
                      selectItemVariants({ 
                        selected: option.value === currentValue,
                        disabled: option.disabled 
                      }),
                      index === focusedIndex && 'bg-primary-50 dark:bg-primary-950/30'
                    )}
                    onClick={() => {
                      if (!option.disabled) {
                        handleSelect(option.value)
                      }
                    }}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {option.icon && (
                        <div className="w-4 h-4 flex-shrink-0">
                          {option.icon}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-medium">{option.label}</div>
                        {option.description && (
                          <div className="text-xs text-muted mt-0.5">
                            {option.description}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Selected Indicator */}
                    {option.value === currentValue && (
                      <div className="w-4 h-4 text-primary-600 flex-shrink-0">
                        <svg viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    )
  }
)

Select.displayName = 'Select'

export { Select, selectTriggerVariants, selectContentVariants, selectItemVariants }
export type { SelectProps, SelectOption }