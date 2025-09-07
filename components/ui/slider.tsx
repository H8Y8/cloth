'use client'

import { forwardRef, useState, useRef, useCallback, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const sliderVariants = cva(
  [
    'relative w-full touch-none select-none',
    'focus-visible:outline-none',
  ],
  {
    variants: {
      size: {
        sm: 'h-4',
        md: 'h-6',
        lg: 'h-8',
      },
      orientation: {
        horizontal: 'w-full',
        vertical: 'h-full w-6 flex-col',
      },
    },
    defaultVariants: {
      size: 'md',
      orientation: 'horizontal',
    },
  }
)

const sliderTrackVariants = cva(
  [
    'relative rounded-full bg-neutral-200 dark:bg-neutral-700',
    'overflow-hidden',
  ],
  {
    variants: {
      size: {
        sm: 'h-2',
        md: 'h-3',
        lg: 'h-4',
      },
      orientation: {
        horizontal: 'w-full',
        vertical: 'w-full h-full',
      },
    },
    defaultVariants: {
      size: 'md',
      orientation: 'horizontal',
    },
  }
)

const sliderRangeVariants = cva(
  [
    'absolute rounded-full transition-all duration-fast',
    'bg-gradient-to-r from-primary-500 to-primary-600',
    'dark:from-primary-400 dark:to-primary-500',
  ],
  {
    variants: {
      size: {
        sm: 'h-2',
        md: 'h-3',
        lg: 'h-4',
      },
      orientation: {
        horizontal: 'h-full',
        vertical: 'w-full',
      },
    },
    defaultVariants: {
      size: 'md',
      orientation: 'horizontal',
    },
  }
)

const sliderThumbVariants = cva(
  [
    'absolute rounded-full border-2 border-white bg-primary-600 shadow-lg',
    'transition-all duration-fast cursor-grab active:cursor-grabbing',
    'hover:scale-110 focus-visible:scale-110',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100',
    'touch-target',
    'dark:border-neutral-800 dark:bg-primary-500',
  ],
  {
    variants: {
      size: {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-6 h-6',
      },
      dragging: {
        true: 'scale-110 cursor-grabbing',
        false: '',
      },
    },
    defaultVariants: {
      size: 'md',
      dragging: false,
    },
  }
)

interface SliderProps extends VariantProps<typeof sliderVariants> {
  /** Current value(s) */
  value?: number[]
  /** Default value(s) for uncontrolled mode */
  defaultValue?: number[]
  /** Value change handler */
  onValueChange?: (value: number[]) => void
  /** Value commit handler (on mouse up) */
  onValueCommit?: (value: number[]) => void
  /** Minimum value */
  min?: number
  /** Maximum value */
  max?: number
  /** Step increment */
  step?: number
  /** Multiple thumbs for range selection */
  range?: boolean
  /** Disabled state */
  disabled?: boolean
  /** Show value labels */
  showValue?: boolean
  /** Show tick marks */
  showTicks?: boolean
  /** Tick mark positions */
  ticks?: number[]
  /** Custom thumb content */
  thumbContent?: (value: number, index: number) => React.ReactNode
  /** Custom value formatter */
  formatValue?: (value: number) => string
  className?: string
  trackClassName?: string
  rangeClassName?: string
  thumbClassName?: string
}

const Slider = forwardRef<HTMLDivElement, SliderProps>(
  ({
    value,
    defaultValue = [0],
    onValueChange,
    onValueCommit,
    min = 0,
    max = 100,
    step = 1,
    range = false,
    disabled = false,
    showValue = false,
    showTicks = false,
    ticks,
    thumbContent,
    formatValue = (val) => val.toString(),
    size,
    orientation = 'horizontal',
    className,
    trackClassName,
    rangeClassName,
    thumbClassName,
    ...props
  }, ref) => {
    const [internalValue, setInternalValue] = useState(
      defaultValue.length > 0 ? defaultValue : range ? [0, 50] : [0]
    )
    const [isDragging, setIsDragging] = useState<number | null>(null)
    const [dragOffset, setDragOffset] = useState(0)
    
    const sliderRef = useRef<HTMLDivElement>(null)
    const thumbRefs = useRef<(HTMLDivElement | null)[]>([])
    
    // Controlled vs uncontrolled
    const currentValue = value !== undefined ? value : internalValue
    const isHorizontal = orientation === 'horizontal'

    // Ensure we have the right number of values
    const normalizedValue = range 
      ? (currentValue.length === 2 ? currentValue : [currentValue[0] || min, currentValue[1] || max])
      : [currentValue[0] || min]

    // Clamp value to bounds
    const clampValue = useCallback((val: number) => {
      return Math.max(min, Math.min(max, Math.round(val / step) * step))
    }, [min, max, step])

    // Convert pixel position to value
    const getValueFromPosition = useCallback((clientX: number, clientY: number) => {
      if (!sliderRef.current) return min

      const rect = sliderRef.current.getBoundingClientRect()
      const pos = isHorizontal 
        ? (clientX - rect.left) / rect.width
        : 1 - (clientY - rect.top) / rect.height
      
      return clampValue(min + pos * (max - min))
    }, [isHorizontal, min, max, clampValue])

    // Get position percentage from value
    const getPositionFromValue = useCallback((val: number) => {
      return ((val - min) / (max - min)) * 100
    }, [min, max])

    // Update value
    const updateValue = useCallback((newValue: number[]) => {
      const clampedValue = newValue.map(clampValue)
      
      if (value === undefined) {
        setInternalValue(clampedValue)
      }
      
      onValueChange?.(clampedValue)
    }, [clampValue, value, onValueChange])

    // Mouse/touch event handlers
    const handlePointerDown = useCallback((e: React.PointerEvent, thumbIndex: number) => {
      if (disabled) return
      
      e.preventDefault()
      setIsDragging(thumbIndex)
      
      const thumb = thumbRefs.current[thumbIndex]
      if (thumb) {
        const rect = thumb.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        setDragOffset(isHorizontal ? e.clientX - centerX : e.clientY - centerY)
      }
    }, [disabled, isHorizontal])

    const handlePointerMove = useCallback((e: PointerEvent) => {
      if (isDragging === null || disabled) return
      
      e.preventDefault()
      const newValue = getValueFromPosition(
        e.clientX - dragOffset, 
        e.clientY - dragOffset
      )
      
      const updatedValues = [...normalizedValue]
      updatedValues[isDragging] = newValue
      
      // Ensure range values don't cross over
      if (range && updatedValues.length === 2) {
        if (isDragging === 0 && updatedValues[0] > updatedValues[1]) {
          updatedValues[0] = updatedValues[1]
        } else if (isDragging === 1 && updatedValues[1] < updatedValues[0]) {
          updatedValues[1] = updatedValues[0]
        }
      }
      
      updateValue(updatedValues)
    }, [isDragging, disabled, dragOffset, getValueFromPosition, normalizedValue, range, updateValue])

    const handlePointerUp = useCallback(() => {
      if (isDragging !== null) {
        setIsDragging(null)
        setDragOffset(0)
        onValueCommit?.(normalizedValue)
      }
    }, [isDragging, onValueCommit, normalizedValue])

    // Track click handler
    const handleTrackClick = useCallback((e: React.MouseEvent) => {
      if (disabled || isDragging !== null) return
      
      const newValue = getValueFromPosition(e.clientX, e.clientY)
      
      if (range) {
        // Find closest thumb and move it
        const distances = normalizedValue.map(val => Math.abs(val - newValue))
        const closestIndex = distances.indexOf(Math.min(...distances))
        const updatedValues = [...normalizedValue]
        updatedValues[closestIndex] = newValue
        
        // Ensure order is maintained
        if (updatedValues[0] > updatedValues[1]) {
          updatedValues.sort((a, b) => a - b)
        }
        
        updateValue(updatedValues)
      } else {
        updateValue([newValue])
      }
    }, [disabled, isDragging, getValueFromPosition, range, normalizedValue, updateValue])

    // Keyboard navigation
    const handleKeyDown = useCallback((e: React.KeyboardEvent, thumbIndex: number) => {
      if (disabled) return
      
      let delta = 0
      const largeStep = (max - min) / 10
      
      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          delta = -step
          break
        case 'ArrowRight':
        case 'ArrowUp':
          delta = step
          break
        case 'PageDown':
          delta = -largeStep
          break
        case 'PageUp':
          delta = largeStep
          break
        case 'Home':
          delta = min - normalizedValue[thumbIndex]
          break
        case 'End':
          delta = max - normalizedValue[thumbIndex]
          break
        default:
          return
      }
      
      e.preventDefault()
      const updatedValues = [...normalizedValue]
      updatedValues[thumbIndex] = clampValue(updatedValues[thumbIndex] + delta)
      
      // Ensure range values don't cross over
      if (range && updatedValues.length === 2) {
        if (thumbIndex === 0 && updatedValues[0] > updatedValues[1]) {
          updatedValues[0] = updatedValues[1]
        } else if (thumbIndex === 1 && updatedValues[1] < updatedValues[0]) {
          updatedValues[1] = updatedValues[0]
        }
      }
      
      updateValue(updatedValues)
    }, [disabled, step, max, min, normalizedValue, range, clampValue, updateValue])

    // Set up global pointer event listeners
    useEffect(() => {
      if (isDragging !== null) {
        document.addEventListener('pointermove', handlePointerMove)
        document.addEventListener('pointerup', handlePointerUp)
        
        return () => {
          document.removeEventListener('pointermove', handlePointerMove)
          document.removeEventListener('pointerup', handlePointerUp)
        }
      }
    }, [isDragging, handlePointerMove, handlePointerUp])

    // Generate tick marks
    const tickMarks = ticks || (showTicks 
      ? Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step)
      : []
    )

    const rangeStart = range ? getPositionFromValue(Math.min(...normalizedValue)) : 0
    const rangeEnd = getPositionFromValue(Math.max(...normalizedValue))
    const rangeWidth = range ? rangeEnd - rangeStart : rangeEnd

    return (
      <div
        ref={(element) => {
          if (typeof ref === 'function') ref(element)
          else if (ref) ref.current = element
          sliderRef.current = element
        }}
        className={cn(sliderVariants({ size, orientation }), className)}
        {...props}
      >
        {/* Value Labels */}
        {showValue && (
          <div className={cn(
            'absolute flex gap-4 mb-2',
            isHorizontal ? 'bottom-full left-0' : 'right-full top-0 flex-col'
          )}>
            {normalizedValue.map((val, index) => (
              <div
                key={index}
                className="text-xs font-medium text-muted px-2 py-1 bg-surface border rounded shadow-sm"
                style={{
                  [isHorizontal ? 'left' : 'top']: `${getPositionFromValue(val)}%`,
                  transform: isHorizontal ? 'translateX(-50%)' : 'translateY(-50%)',
                }}
              >
                {formatValue(val)}
              </div>
            ))}
          </div>
        )}

        {/* Track */}
        <div
          className={cn(
            sliderTrackVariants({ size, orientation }),
            trackClassName
          )}
          onClick={handleTrackClick}
        >
          {/* Filled Range */}
          <div
            className={cn(sliderRangeVariants({ size, orientation }), rangeClassName)}
            style={{
              [isHorizontal ? 'left' : 'bottom']: `${rangeStart}%`,
              [isHorizontal ? 'width' : 'height']: `${rangeWidth}%`,
            }}
          />

          {/* Tick Marks */}
          {tickMarks.length > 0 && (
            <div className={cn(
              'absolute inset-0 pointer-events-none',
              isHorizontal ? 'flex items-center' : 'flex flex-col justify-center'
            )}>
              {tickMarks.map((tick) => (
                <div
                  key={tick}
                  className={cn(
                    'absolute bg-neutral-400 dark:bg-neutral-600',
                    size === 'sm' && (isHorizontal ? 'w-0.5 h-3' : 'h-0.5 w-3'),
                    size === 'md' && (isHorizontal ? 'w-0.5 h-4' : 'h-0.5 w-4'),
                    size === 'lg' && (isHorizontal ? 'w-1 h-5' : 'h-1 w-5'),
                  )}
                  style={{
                    [isHorizontal ? 'left' : 'top']: `${getPositionFromValue(tick)}%`,
                    transform: isHorizontal ? 'translateX(-50%)' : 'translateY(-50%)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Thumbs */}
        {normalizedValue.map((val, index) => (
          <div
            key={index}
            ref={(el) => thumbRefs.current[index] = el}
            className={cn(
              sliderThumbVariants({ size, dragging: isDragging === index }),
              thumbClassName
            )}
            style={{
              [isHorizontal ? 'left' : 'top']: `${getPositionFromValue(val)}%`,
              transform: isHorizontal ? 'translateX(-50%)' : 'translateY(-50%)',
            }}
            onPointerDown={(e) => handlePointerDown(e, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            tabIndex={disabled ? -1 : 0}
            role="slider"
            aria-valuenow={val}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-disabled={disabled}
            aria-label={range ? `Slider thumb ${index + 1}` : 'Slider thumb'}
          >
            {thumbContent?.(val, index)}
          </div>
        ))}

        {/* Screen reader only value announcements */}
        <div className="sr-only" aria-live="polite">
          {normalizedValue.map((val, index) => (
            <span key={index}>
              {range ? `${index === 0 ? 'Minimum' : 'Maximum'} value: ` : 'Value: '}
              {formatValue(val)}
            </span>
          ))}
        </div>
      </div>
    )
  }
)

Slider.displayName = 'Slider'

// Before/After Comparison Slider
interface BeforeAfterSliderProps {
  beforeImage: string
  afterImage: string
  beforeLabel?: string
  afterLabel?: string
  defaultValue?: number
  onValueChange?: (value: number) => void
  className?: string
  imageClassName?: string
}

const BeforeAfterSlider = forwardRef<HTMLDivElement, BeforeAfterSliderProps>(
  ({
    beforeImage,
    afterImage,
    beforeLabel = 'Before',
    afterLabel = 'After',
    defaultValue = 50,
    onValueChange,
    className,
    imageClassName,
    ...props
  }, ref) => {
    const [value, setValue] = useState(defaultValue)

    const handleValueChange = (newValue: number[]) => {
      setValue(newValue[0])
      onValueChange?.(newValue[0])
    }

    return (
      <div ref={ref} className={cn('relative overflow-hidden rounded-lg', className)} {...props}>
        {/* Images */}
        <div className="relative aspect-square">
          {/* After Image (background) */}
          <img
            src={afterImage}
            alt={afterLabel}
            className={cn('absolute inset-0 w-full h-full object-cover', imageClassName)}
          />
          
          {/* Before Image (clipped) */}
          <div 
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
          >
            <img
              src={beforeImage}
              alt={beforeLabel}
              className={cn('w-full h-full object-cover', imageClassName)}
            />
          </div>

          {/* Divider Line */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
            style={{ left: `${value}%`, transform: 'translateX(-50%)' }}
          />

          {/* Labels */}
          <div className="absolute top-4 left-4">
            <span className="px-2 py-1 bg-black/50 text-white text-sm rounded backdrop-blur">
              {beforeLabel}
            </span>
          </div>
          <div className="absolute top-4 right-4">
            <span className="px-2 py-1 bg-black/50 text-white text-sm rounded backdrop-blur">
              {afterLabel}
            </span>
          </div>
        </div>

        {/* Slider Control */}
        <div className="absolute inset-x-4 bottom-4">
          <Slider
            value={[value]}
            onValueChange={handleValueChange}
            min={0}
            max={100}
            step={1}
            className="w-full"
            thumbContent={() => (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-1 h-4 bg-white rounded" />
              </div>
            )}
          />
        </div>
      </div>
    )
  }
)

BeforeAfterSlider.displayName = 'BeforeAfterSlider'

export { 
  Slider, 
  BeforeAfterSlider,
  sliderVariants, 
  sliderTrackVariants, 
  sliderRangeVariants, 
  sliderThumbVariants 
}
export type { SliderProps, BeforeAfterSliderProps }