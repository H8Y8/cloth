'use client'

import { useState, useEffect, useRef, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { 
  Check, ChevronRight, Clock, Zap, Sparkles, 
  Upload, Camera, Settings, Download, Share2
} from 'lucide-react'

// Progress Types & Variants
type ProgressVariant = 'linear' | 'circular' | 'stepped' | 'radial'
type ProgressSize = 'sm' | 'md' | 'lg' | 'xl'
type ProgressType = 'default' | 'success' | 'error' | 'warning' | 'info'

// Base Progress Variants
const progressVariants = cva(
  [
    'relative overflow-hidden',
    'transform-gpu will-change-transform',
  ],
  {
    variants: {
      variant: {
        linear: 'rounded-full bg-neutral-200 dark:bg-neutral-700',
        circular: 'rounded-full',
        stepped: 'flex items-center',
        radial: 'rounded-full relative',
      },
      size: {
        sm: '',
        md: '',
        lg: '',
        xl: '',
      },
      type: {
        default: '',
        success: '',
        error: '',
        warning: '',
        info: '',
      },
    },
    compoundVariants: [
      // Linear sizes
      {
        variant: 'linear',
        size: 'sm',
        className: 'h-1',
      },
      {
        variant: 'linear',
        size: 'md',
        className: 'h-2',
      },
      {
        variant: 'linear',
        size: 'lg',
        className: 'h-3',
      },
      {
        variant: 'linear',
        size: 'xl',
        className: 'h-4',
      },
      // Circular sizes
      {
        variant: 'circular',
        size: 'sm',
        className: 'w-8 h-8',
      },
      {
        variant: 'circular',
        size: 'md',
        className: 'w-12 h-12',
      },
      {
        variant: 'circular',
        size: 'lg',
        className: 'w-16 h-16',
      },
      {
        variant: 'circular',
        size: 'xl',
        className: 'w-20 h-20',
      },
      // Radial sizes
      {
        variant: 'radial',
        size: 'sm',
        className: 'w-16 h-16',
      },
      {
        variant: 'radial',
        size: 'md',
        className: 'w-20 h-20',
      },
      {
        variant: 'radial',
        size: 'lg',
        className: 'w-24 h-24',
      },
      {
        variant: 'radial',
        size: 'xl',
        className: 'w-32 h-32',
      },
    ],
    defaultVariants: {
      variant: 'linear',
      size: 'md',
      type: 'default',
    },
  }
)

// Progress Colors
const progressColors = {
  default: 'var(--color-primary-500)',
  success: 'var(--color-success-500)',
  error: 'var(--color-danger-500)',
  warning: 'var(--color-warning-500)',
  info: 'var(--color-info-500)',
}

// Base Progress Interface
export interface BaseProgressProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof progressVariants> {
  /** Progress value (0-100) */
  value: number
  /** Maximum value */
  max?: number
  /** Show percentage text */
  showValue?: boolean
  /** Custom label */
  label?: string
  /** Animate progress changes */
  animated?: boolean
  /** Indeterminate state */
  indeterminate?: boolean
}

// Linear Progress Component
export interface LinearProgressProps extends BaseProgressProps {
  /** Show gradient */
  gradient?: boolean
  /** Buffer progress for streaming */
  buffer?: number
  /** Pulse animation */
  pulse?: boolean
}

export function LinearProgress({
  className,
  value,
  max = 100,
  showValue = false,
  label,
  animated = true,
  indeterminate = false,
  gradient = false,
  buffer,
  pulse = false,
  type = 'default',
  size = 'md',
  ...props
}: LinearProgressProps) {
  const normalizedValue = Math.min(100, Math.max(0, (value / max) * 100))
  const normalizedBuffer = buffer ? Math.min(100, Math.max(0, (buffer / max) * 100)) : undefined

  const progressColor = progressColors[type]

  return (
    <div className="space-y-2">
      {/* Label and Value */}
      {(label || showValue) && (
        <div className="flex items-center justify-between text-sm">
          {label && <span className="font-medium">{label}</span>}
          {showValue && !indeterminate && (
            <span className="text-neutral-500 dark:text-neutral-400">
              {Math.round(normalizedValue)}%
            </span>
          )}
        </div>
      )}

      {/* Progress Bar */}
      <div
        className={cn(
          progressVariants({ variant: 'linear', size, type }),
          pulse && 'animate-pulse-gentle',
          className
        )}
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : normalizedValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        {...props}
      >
        {/* Buffer Progress */}
        {normalizedBuffer && (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-neutral-300 dark:bg-neutral-600 opacity-50"
            style={{ width: `${normalizedBuffer}%` }}
          />
        )}

        {/* Main Progress */}
        {indeterminate ? (
          <div
            className={cn(
              'absolute inset-y-0 w-1/3 rounded-full animate-pulse',
              gradient 
                ? `bg-gradient-to-r from-transparent via-[${progressColor}] to-transparent`
                : `bg-[${progressColor}]`
            )}
            style={{ 
              animation: 'indeterminate 1.5s ease-in-out infinite',
              background: gradient 
                ? `linear-gradient(to right, transparent, ${progressColor}, transparent)`
                : progressColor
            }}
          />
        ) : (
          <div
            className={cn(
              'h-full rounded-full transition-all ease-out',
              animated ? 'duration-300' : 'duration-75',
              gradient 
                ? `bg-gradient-to-r from-[${progressColor}]/80 to-[${progressColor}]`
                : `bg-[${progressColor}]`
            )}
            style={{ 
              width: `${normalizedValue}%`,
              background: gradient 
                ? `linear-gradient(to right, ${progressColor}80, ${progressColor})`
                : progressColor
            }}
          />
        )}
      </div>
    </div>
  )
}

// Circular Progress Component
export interface CircularProgressProps extends BaseProgressProps {
  /** Stroke width */
  strokeWidth?: number
  /** Show center content */
  children?: ReactNode
}

export function CircularProgress({
  className,
  value,
  max = 100,
  showValue = false,
  strokeWidth,
  indeterminate = false,
  animated = true,
  type = 'default',
  size = 'md',
  children,
  ...props
}: CircularProgressProps) {
  const normalizedValue = Math.min(100, Math.max(0, (value / max) * 100))
  
  // Size-based stroke width
  const defaultStrokeWidths = {
    sm: 2,
    md: 3,
    lg: 4,
    xl: 5,
  }
  
  const stroke = strokeWidth || defaultStrokeWidths[size]
  const radius = 50 - stroke / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (normalizedValue / 100) * circumference

  const progressColor = progressColors[type]

  return (
    <div
      className={cn(
        progressVariants({ variant: 'circular', size, type }),
        'relative inline-flex items-center justify-center',
        className
      )}
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : normalizedValue}
      aria-valuemin={0}
      aria-valuemax={100}
      {...props}
    >
      <svg
        className="transform -rotate-90"
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
      >
        {/* Background Circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke="currentColor"
          strokeWidth={stroke}
          fill="none"
          className="text-neutral-200 dark:text-neutral-700"
        />
        
        {/* Progress Circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke={progressColor}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={indeterminate ? 0 : strokeDashoffset}
          className={cn(
            animated && 'transition-all duration-300 ease-out',
            indeterminate && 'animate-spin'
          )}
          style={{
            strokeDasharray: indeterminate ? `${circumference * 0.25} ${circumference}` : circumference,
          }}
        />
      </svg>

      {/* Center Content */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children || (showValue && !indeterminate && (
          <span className="text-sm font-semibold">
            {Math.round(normalizedValue)}%
          </span>
        ))}
      </div>
    </div>
  )
}

// Step Interface
export interface ProgressStep {
  id: string
  label: string
  description?: string
  icon?: ReactNode
  status?: 'pending' | 'current' | 'completed' | 'error'
  optional?: boolean
}

// Stepped Progress Component
export interface SteppedProgressProps extends Omit<BaseProgressProps, 'value'> {
  /** Array of steps */
  steps: ProgressStep[]
  /** Current step index */
  currentStep: number
  /** Orientation */
  orientation?: 'horizontal' | 'vertical'
  /** Show step numbers */
  showNumbers?: boolean
  /** Show descriptions */
  showDescriptions?: boolean
  /** Click handler for steps */
  onStepClick?: (stepIndex: number) => void
  /** Allow clicking future steps */
  allowFutureSteps?: boolean
}

export function SteppedProgress({
  className,
  steps,
  currentStep,
  orientation = 'horizontal',
  showNumbers = true,
  showDescriptions = false,
  onStepClick,
  allowFutureSteps = false,
  type = 'default',
  size = 'md',
  ...props
}: SteppedProgressProps) {
  const progressColor = progressColors[type]

  const getStepStatus = (index: number): ProgressStep['status'] => {
    const step = steps[index]
    if (step.status) return step.status
    
    if (index < currentStep) return 'completed'
    if (index === currentStep) return 'current'
    return 'pending'
  }

  const isClickable = (index: number) => {
    if (!onStepClick) return false
    return allowFutureSteps || index <= currentStep
  }

  const sizeClasses = {
    sm: {
      step: 'w-8 h-8 text-xs',
      line: 'h-px',
      text: 'text-xs',
    },
    md: {
      step: 'w-10 h-10 text-sm',
      line: 'h-0.5',
      text: 'text-sm',
    },
    lg: {
      step: 'w-12 h-12 text-base',
      line: 'h-0.5',
      text: 'text-base',
    },
    xl: {
      step: 'w-14 h-14 text-lg',
      line: 'h-1',
      text: 'text-lg',
    },
  }

  const classes = sizeClasses[size]

  if (orientation === 'vertical') {
    return (
      <div className={cn('space-y-4', className)} {...props}>
        {steps.map((step, index) => {
          const status = getStepStatus(index)
          const clickable = isClickable(index)

          return (
            <div key={step.id} className="relative flex items-start gap-4">
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div 
                  className="absolute left-5 top-10 w-px bg-neutral-200 dark:bg-neutral-700 -ml-px"
                  style={{ 
                    height: 'calc(100% + 1rem)',
                    backgroundColor: status === 'completed' ? progressColor : undefined,
                  }}
                />
              )}

              {/* Step Circle */}
              <button
                type={clickable ? 'button' : undefined}
                disabled={!clickable}
                className={cn(
                  classes.step,
                  'relative flex items-center justify-center rounded-full border-2 font-medium transition-all duration-200',
                  'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                  {
                    pending: 'bg-neutral-100 border-neutral-300 text-neutral-400 dark:bg-neutral-800 dark:border-neutral-600',
                    current: `bg-white border-[${progressColor}] text-[${progressColor}]`,
                    completed: `bg-[${progressColor}] border-[${progressColor}] text-white`,
                    error: 'bg-danger-50 border-danger-500 text-danger-600',
                  }[status],
                  clickable && 'cursor-pointer hover:scale-105',
                  !clickable && 'cursor-default'
                )}
                style={{
                  borderColor: status === 'current' || status === 'completed' ? progressColor : undefined,
                  backgroundColor: status === 'completed' ? progressColor : undefined,
                  color: status === 'current' ? progressColor : status === 'completed' ? 'white' : undefined,
                }}
                onClick={() => clickable && onStepClick?.(index)}
              >
                {status === 'completed' ? (
                  <Check className="w-5 h-5" />
                ) : step.icon ? (
                  step.icon
                ) : showNumbers ? (
                  index + 1
                ) : null}
              </button>

              {/* Step Content */}
              <div className="flex-1 min-w-0">
                <div className={cn(
                  'font-medium',
                  classes.text,
                  {
                    pending: 'text-neutral-400 dark:text-neutral-500',
                    current: 'text-foreground',
                    completed: 'text-neutral-600 dark:text-neutral-300',
                    error: 'text-danger-600',
                  }[status]
                )}>
                  {step.label}
                  {step.optional && (
                    <span className="ml-2 text-xs opacity-60">(optional)</span>
                  )}
                </div>
                {showDescriptions && step.description && (
                  <p className="mt-1 text-xs opacity-60">{step.description}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn('flex items-center', className)} {...props}>
      {steps.map((step, index) => {
        const status = getStepStatus(index)
        const clickable = isClickable(index)

        return (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center text-center">
              {/* Step Circle */}
              <button
                type={clickable ? 'button' : undefined}
                disabled={!clickable}
                className={cn(
                  classes.step,
                  'relative flex items-center justify-center rounded-full border-2 font-medium transition-all duration-200',
                  'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                  {
                    pending: 'bg-neutral-100 border-neutral-300 text-neutral-400 dark:bg-neutral-800 dark:border-neutral-600',
                    current: `bg-white border-[${progressColor}] text-[${progressColor}]`,
                    completed: `bg-[${progressColor}] border-[${progressColor}] text-white`,
                    error: 'bg-danger-50 border-danger-500 text-danger-600',
                  }[status],
                  clickable && 'cursor-pointer hover:scale-105',
                  !clickable && 'cursor-default'
                )}
                style={{
                  borderColor: status === 'current' || status === 'completed' ? progressColor : undefined,
                  backgroundColor: status === 'completed' ? progressColor : undefined,
                  color: status === 'current' ? progressColor : status === 'completed' ? 'white' : undefined,
                }}
                onClick={() => clickable && onStepClick?.(index)}
              >
                {status === 'completed' ? (
                  <Check className="w-4 h-4" />
                ) : step.icon ? (
                  step.icon
                ) : showNumbers ? (
                  index + 1
                ) : null}
              </button>

              {/* Step Label */}
              <div className="mt-2 max-w-20">
                <div className={cn(
                  'font-medium truncate',
                  classes.text,
                  {
                    pending: 'text-neutral-400 dark:text-neutral-500',
                    current: 'text-foreground',
                    completed: 'text-neutral-600 dark:text-neutral-300', 
                    error: 'text-danger-600',
                  }[status]
                )}>
                  {step.label}
                </div>
                {showDescriptions && step.description && (
                  <p className="mt-1 text-xs opacity-60 truncate">{step.description}</p>
                )}
              </div>
            </div>

            {/* Connector Line */}
            {index < steps.length - 1 && (
              <div 
                className={cn(
                  'flex-1 mx-4',
                  classes.line,
                  'bg-neutral-200 dark:bg-neutral-700'
                )}
                style={{
                  backgroundColor: status === 'completed' ? progressColor : undefined,
                }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

// Radial Progress Component (for completion percentages)
export interface RadialProgressProps extends BaseProgressProps {
  /** Stroke width */
  strokeWidth?: number
  /** Show center content */
  children?: ReactNode
  /** Show sparkles effect */
  sparkles?: boolean
}

export function RadialProgress({
  className,
  value,
  max = 100,
  showValue = false,
  strokeWidth = 8,
  animated = true,
  type = 'default',
  size = 'md',
  sparkles = false,
  children,
  ...props
}: RadialProgressProps) {
  const normalizedValue = Math.min(100, Math.max(0, (value / max) * 100))
  const radius = 90
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (normalizedValue / 100) * circumference
  
  const progressColor = progressColors[type]

  return (
    <div
      className={cn(
        progressVariants({ variant: 'radial', size, type }),
        'relative inline-flex items-center justify-center',
        className
      )}
      role="progressbar"
      aria-valuenow={normalizedValue}
      aria-valuemin={0}
      aria-valuemax={100}
      {...props}
    >
      {/* Sparkles Effect */}
      {sparkles && normalizedValue > 50 && (
        <>
          <div className="absolute top-2 right-2 animate-bounce-gentle animation-delay-100">
            <Sparkles className="h-3 w-3 text-primary-400" />
          </div>
          <div className="absolute bottom-3 left-3 animate-bounce-gentle animation-delay-300">
            <Sparkles className="h-2 w-2 text-secondary-400" />
          </div>
        </>
      )}

      <svg
        className="transform -rotate-90"
        width="200"
        height="200"
        viewBox="0 0 200 200"
      >
        {/* Background Circle */}
        <circle
          cx="100"
          cy="100"
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-neutral-200 dark:text-neutral-700"
        />
        
        {/* Progress Circle */}
        <circle
          cx="100"
          cy="100"
          r={radius}
          stroke={progressColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={animated ? 'transition-all duration-500 ease-out' : ''}
        />
      </svg>

      {/* Center Content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children || (
          <>
            {showValue && (
              <div className="text-3xl font-bold" style={{ color: progressColor }}>
                {Math.round(normalizedValue)}%
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// Virtual Try-On Specific Progress Components
export interface TryOnProgressProps {
  /** Current processing stage */
  stage: string
  /** Overall progress (0-100) */
  progress: number
  /** Time elapsed */
  timeElapsed?: number
  /** Estimated time remaining */
  timeRemaining?: number
  /** Processing steps */
  steps?: ProgressStep[]
  /** Current step index */
  currentStep?: number
  /** Show quality indicators */
  showQuality?: boolean
  /** Quality metrics */
  quality?: {
    lpips?: number
    ssim?: number
    arcface?: number
  }
}

export function TryOnProgress({
  stage,
  progress,
  timeElapsed,
  timeRemaining,
  steps,
  currentStep,
  showQuality = false,
  quality,
}: TryOnProgressProps) {
  const defaultSteps: ProgressStep[] = [
    { id: 'upload', label: 'Upload', icon: <Upload className="w-4 h-4" /> },
    { id: 'analyze', label: 'Analyze', icon: <Camera className="w-4 h-4" /> },
    { id: 'process', label: 'Process', icon: <Settings className="w-4 h-4" /> },
    { id: 'complete', label: 'Complete', icon: <Check className="w-4 h-4" /> },
  ]

  const progressSteps = steps || defaultSteps
  const activeStep = currentStep !== undefined ? currentStep : Math.floor((progress / 100) * progressSteps.length)

  return (
    <div className="space-y-6">
      {/* Main Progress */}
      <div className="text-center space-y-4">
        <CircularProgress
          value={progress}
          size="xl"
          type="default"
          showValue
        >
          <div className="text-center">
            <div className="text-2xl font-bold text-primary-500">{Math.round(progress)}%</div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">{stage}</div>
          </div>
        </CircularProgress>

        {/* Time Information */}
        {(timeElapsed || timeRemaining) && (
          <div className="flex items-center justify-center gap-6 text-sm text-neutral-500 dark:text-neutral-400">
            {timeElapsed && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{Math.round(timeElapsed / 1000)}s elapsed</span>
              </div>
            )}
            {timeRemaining && (
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                <span>~{Math.round(timeRemaining / 1000)}s remaining</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Step Progress */}
      {progressSteps && (
        <div className="px-4">
          <SteppedProgress
            steps={progressSteps}
            currentStep={activeStep}
            orientation="horizontal"
            showNumbers={false}
            size="sm"
          />
        </div>
      )}

      {/* Quality Indicators */}
      {showQuality && quality && (
        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
          {quality.ssim !== undefined && (
            <div className="text-center">
              <div className="text-lg font-semibold text-primary-500">
                {(quality.ssim * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Structure</div>
            </div>
          )}
          {quality.lpips !== undefined && (
            <div className="text-center">
              <div className="text-lg font-semibold text-secondary-500">
                {(quality.lpips * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Perception</div>
            </div>
          )}
          {quality.arcface !== undefined && (
            <div className="text-center">
              <div className="text-lg font-semibold text-success-500">
                {(quality.arcface * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Identity</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Export all progress components and types
export {
  progressVariants,
  progressColors,
  LinearProgress,
  CircularProgress,
  SteppedProgress,
  RadialProgress,
  TryOnProgress,
}

export type {
  BaseProgressProps,
  LinearProgressProps,
  CircularProgressProps,
  SteppedProgressProps,
  RadialProgressProps,
  ProgressStep,
  ProgressVariant,
  ProgressSize,
  ProgressType,
  TryOnProgressProps,
}