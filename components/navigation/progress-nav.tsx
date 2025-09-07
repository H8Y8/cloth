'use client'

/**
 * Progress Navigation Component
 * Step indicator and progress tracking for multi-step flows
 * Used in workroom experience and complex navigation flows
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

interface ProgressStep {
  id: string
  label: string
  description?: string
  icon?: React.ComponentType<{ className?: string }>
  optional?: boolean
  disabled?: boolean
  href?: string
  onClick?: () => void
}

interface ProgressNavProps {
  steps: ProgressStep[]
  currentStep: number
  onStepClick?: (stepIndex: number, step: ProgressStep) => void
  onNext?: () => void
  onPrevious?: () => void
  showLabels?: boolean
  showProgress?: boolean
  showNavButtons?: boolean
  allowSkipAhead?: boolean
  variant?: 'horizontal' | 'vertical' | 'compact'
  className?: string
  nextLabel?: string
  previousLabel?: string
  finishLabel?: string
}

export function ProgressNav({
  steps,
  currentStep,
  onStepClick,
  onNext,
  onPrevious,
  showLabels = true,
  showProgress = true,
  showNavButtons = true,
  allowSkipAhead = false,
  variant = 'horizontal',
  className = '',
  nextLabel = 'Next',
  previousLabel = 'Back',
  finishLabel = 'Finish'
}: ProgressNavProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set())
  
  // Update completed steps when current step changes
  useEffect(() => {
    setCompletedSteps(prev => {
      const newSet = new Set(prev)
      for (let i = 0; i < currentStep; i++) {
        newSet.add(i)
      }
      return newSet
    })
  }, [currentStep])

  const isStepCompleted = (index: number) => completedSteps.has(index)
  const isStepCurrent = (index: number) => index === currentStep
  const isStepAccessible = (index: number) => {
    return allowSkipAhead || index <= currentStep || isStepCompleted(index)
  }

  const handleStepClick = (index: number, step: ProgressStep) => {
    if (!isStepAccessible(index) || step.disabled) return
    
    if (step.onClick) {
      step.onClick()
    } else {
      onStepClick?.(index, step)
    }
  }

  const getStepStatus = (index: number) => {
    if (isStepCompleted(index)) return 'completed'
    if (isStepCurrent(index)) return 'current'
    if (isStepAccessible(index)) return 'upcoming'
    return 'disabled'
  }

  const progressPercentage = ((currentStep + 1) / steps.length) * 100

  // Render step indicator
  const renderStepIndicator = (step: ProgressStep, index: number) => {
    const status = getStepStatus(index)
    const IconComponent = step.icon

    const indicatorClasses = {
      completed: 'bg-success text-white border-success',
      current: 'bg-primary text-white border-primary ring-4 ring-primary/20',
      upcoming: 'bg-white text-neutral-600 border-neutral-300 hover:border-primary',
      disabled: 'bg-neutral-100 text-neutral-400 border-neutral-200'
    }[status]

    return (
      <div className="flex items-center justify-center relative">
        <button
          onClick={() => handleStepClick(index, step)}
          disabled={!isStepAccessible(index) || step.disabled}
          className={`
            w-10 h-10 rounded-full border-2 flex items-center justify-center
            transition-all duration-moderate ease-ios
            focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
            ${indicatorClasses}
            ${isStepAccessible(index) && !step.disabled ? 'cursor-pointer' : 'cursor-not-allowed'}
          `}
          aria-current={isStepCurrent(index) ? 'step' : undefined}
          aria-label={`Step ${index + 1}: ${step.label}`}
        >
          {isStepCompleted(index) ? (
            <CheckIcon className="w-5 h-5" />
          ) : IconComponent ? (
            <IconComponent className="w-5 h-5" />
          ) : (
            <span className="text-sm font-semibold">
              {index + 1}
            </span>
          )}
        </button>

        {/* Optional indicator */}
        {step.optional && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-warning rounded-full text-xs flex items-center justify-center">
            ?
          </span>
        )}
      </div>
    )
  }

  // Render step label
  const renderStepLabel = (step: ProgressStep, index: number) => {
    if (!showLabels) return null

    const status = getStepStatus(index)
    const isActive = isStepCurrent(index)

    return (
      <div className={`mt-2 text-center ${variant === 'vertical' ? 'text-left ml-4' : ''}`}>
        <div
          className={`
            text-sm font-medium transition-colors duration-fast
            ${isActive ? 'text-foreground' : 'text-neutral-600'}
          `}
        >
          {step.label}
          {step.optional && (
            <span className="text-xs text-neutral-500 ml-1">(Optional)</span>
          )}
        </div>
        {step.description && (
          <div className="text-xs text-neutral-500 mt-1 max-w-24">
            {step.description}
          </div>
        )}
      </div>
    )
  }

  // Render connector line
  const renderConnector = (index: number) => {
    if (index === steps.length - 1) return null

    const isCompleted = isStepCompleted(index + 1) || isStepCurrent(index + 1)

    if (variant === 'vertical') {
      return (
        <div className="flex items-center ml-5 my-4">
          <div
            className={`
              w-0.5 h-8 transition-colors duration-moderate
              ${isCompleted ? 'bg-success' : 'bg-neutral-200'}
            `}
          />
        </div>
      )
    }

    return (
      <div className="flex-1 flex items-center px-2">
        <div
          className={`
            h-0.5 flex-1 transition-colors duration-moderate
            ${isCompleted ? 'bg-success' : 'bg-neutral-200'}
          `}
        />
      </div>
    )
  }

  const isLastStep = currentStep === steps.length - 1
  const canGoNext = currentStep < steps.length - 1
  const canGoPrevious = currentStep > 0

  return (
    <div className={`w-full ${className}`} role="progressbar" aria-valuenow={currentStep + 1} aria-valuemax={steps.length}>
      {/* Progress Bar */}
      {showProgress && variant !== 'vertical' && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">
              Progress
            </span>
            <span className="text-sm text-neutral-500">
              {currentStep + 1} of {steps.length}
            </span>
          </div>
          <div className="w-full bg-neutral-200 rounded-full h-2">
            <motion.div
              className="bg-primary h-2 rounded-full transition-all duration-moderate ease-ios"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercentage}%` }}
              transition={{ duration: 0.5, ease: [0.4, 0.0, 0.2, 1] }}
            />
          </div>
        </div>
      )}

      {/* Steps Container */}
      <div
        className={`
          ${variant === 'horizontal' 
            ? 'flex items-start justify-between' 
            : variant === 'vertical'
            ? 'space-y-0'
            : 'flex items-center space-x-2'
          }
        `}
        role="navigation"
        aria-label="Progress steps"
      >
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`
              ${variant === 'horizontal' 
                ? 'flex flex-col items-center flex-1' 
                : variant === 'vertical'
                ? 'flex items-start'
                : 'flex-shrink-0'
              }
            `}
          >
            {variant === 'vertical' ? (
              <>
                <div className="flex items-start">
                  {renderStepIndicator(step, index)}
                  {renderStepLabel(step, index)}
                </div>
                {renderConnector(index)}
              </>
            ) : (
              <>
                {renderStepIndicator(step, index)}
                {renderStepLabel(step, index)}
              </>
            )}
          </div>
        ))}

        {/* Connectors for horizontal layout */}
        {variant === 'horizontal' && (
          <div className="absolute inset-x-0 top-5 flex items-center -z-10">
            {steps.slice(0, -1).map((_, index) => renderConnector(index))}
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      {showNavButtons && (
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
          <button
            onClick={onPrevious}
            disabled={!canGoPrevious}
            className={`
              flex items-center space-x-2 px-4 py-2 rounded-lg
              transition-all duration-fast ease-ios min-h-touch
              ${canGoPrevious
                ? 'text-neutral-600 hover:text-foreground hover:bg-neutral-100 focus:bg-neutral-100'
                : 'text-neutral-400 cursor-not-allowed'
              }
              focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
            `}
          >
            <ChevronLeftIcon className="w-4 h-4" />
            <span>{previousLabel}</span>
          </button>

          <button
            onClick={onNext}
            disabled={!canGoNext && !isLastStep}
            className={`
              flex items-center space-x-2 px-6 py-2 rounded-lg font-medium
              transition-all duration-fast ease-ios min-h-touch
              ${canGoNext || isLastStep
                ? 'bg-primary text-white hover:bg-primary-600 focus:bg-primary-600'
                : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
              }
              focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
            `}
          >
            <span>{isLastStep ? finishLabel : nextLabel}</span>
            {!isLastStep && <ChevronRightIcon className="w-4 h-4" />}
          </button>
        </div>
      )}
    </div>
  )
}

// Predefined step configurations for common flows
export const STEP_CONFIGS = {
  tryon: [
    { id: 'upload', label: 'Upload Photo', description: 'Add your photo' },
    { id: 'select', label: 'Select Item', description: 'Choose clothing' },
    { id: 'process', label: 'Processing', description: 'AI magic happens' },
    { id: 'result', label: 'Results', description: 'See your try-on' }
  ],
  onboarding: [
    { id: 'welcome', label: 'Welcome', description: 'Get started' },
    { id: 'permissions', label: 'Permissions', description: 'Camera & storage', optional: true },
    { id: 'profile', label: 'Profile', description: 'Basic info' },
    { id: 'complete', label: 'Complete', description: 'All set!' }
  ]
} as const

export type { ProgressNavProps, ProgressStep }