'use client'

import { useState, useEffect } from 'react'
import { CheckIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { cn } from '../../lib/utils'

interface ProgressStep {
  id: string
  title: string
  description: string
  estimatedTime: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
}

interface ProgressTrackerProps {
  session: any
  className?: string
}

const processingSteps: ProgressStep[] = [
  {
    id: 'upload',
    title: '處理圖片',
    description: '分析上傳的照片',
    estimatedTime: 3000, // 3s
    status: 'pending'
  },
  {
    id: 'pose',
    title: '姿勢識別',
    description: '檢測身體姿勢和關鍵點',
    estimatedTime: 5000, // 5s
    status: 'pending'
  },
  {
    id: 'segmentation',
    title: '圖像分割',
    description: '分離服裝和背景',
    estimatedTime: 6000, // 6s
    status: 'pending'
  },
  {
    id: 'generation',
    title: 'AI 生成',
    description: '生成虛擬試穿結果',
    estimatedTime: 10000, // 10s
    status: 'pending'
  },
  {
    id: 'optimization',
    title: '最後處理',
    description: '優化和水印處理',
    estimatedTime: 3000, // 3s
    status: 'pending'
  }
]

export function ProgressTracker({ session, className }: ProgressTrackerProps) {
  const [steps, setSteps] = useState(processingSteps)
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [totalProgress, setTotalProgress] = useState(0)
  const [elapsedTime, setElapsedTime] = useState(0)

  useEffect(() => {
    const startTime = Date.now()
    let stepIndex = 0

    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime
      setElapsedTime(elapsed)

      // Calculate total expected time
      const totalTime = processingSteps.reduce((sum, step) => sum + step.estimatedTime, 0)
      
      // Update progress based on elapsed time
      let accumulatedTime = 0
      let newSteps = [...processingSteps]
      let newCurrentStepIndex = 0

      for (let i = 0; i < newSteps.length; i++) {
        const step = newSteps[i]
        const stepStartTime = accumulatedTime
        const stepEndTime = accumulatedTime + step.estimatedTime

        if (elapsed < stepStartTime) {
          // Step hasn't started yet
          step.status = 'pending'
        } else if (elapsed >= stepStartTime && elapsed < stepEndTime) {
          // Step is currently processing
          step.status = 'processing'
          newCurrentStepIndex = i
        } else {
          // Step is completed
          step.status = 'completed'
        }

        accumulatedTime += step.estimatedTime
      }

      setSteps(newSteps)
      setCurrentStepIndex(newCurrentStepIndex)
      setTotalProgress(Math.min((elapsed / totalTime) * 100, 95)) // Cap at 95% until actually complete

      // Clear interval when processing is done (mock completion at 5 seconds)
      if (elapsed >= totalTime) {
        clearInterval(progressInterval)
        setTotalProgress(100)
        // Mark all steps as completed
        setSteps(prev => prev.map(step => ({ ...step, status: 'completed' as const })))
      }
    }, 100)

    return () => clearInterval(progressInterval)
  }, [])

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  }

  return (
    <div className={cn('max-w-2xl mx-auto', className)}>
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-4">
          <SparklesIcon className="w-8 h-8 text-white animate-pulse" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          AI 正在發揮魔法
        </h1>
        <p className="text-gray-600">
          正在處理您的虛擬試穿… 通常需要 25-30 秒
        </p>
      </div>

      {/* Overall Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>進度</span>
          <span>{Math.round(totalProgress)}% • {formatTime(elapsedTime)}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${totalProgress}%` }}
          >
            <div className="w-full h-full bg-white/30 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Step Details */}
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={cn(
              'flex items-center p-4 rounded-xl border transition-all duration-300',
              step.status === 'completed' 
                ? 'bg-green-50 border-green-200'
                : step.status === 'processing'
                ? 'bg-blue-50 border-blue-200 shadow-sm'
                : step.status === 'failed'
                ? 'bg-red-50 border-red-200'
                : 'bg-gray-50 border-gray-200'
            )}
          >
            {/* Status Icon */}
            <div className={cn(
              'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mr-4',
              step.status === 'completed'
                ? 'bg-green-500'
                : step.status === 'processing'
                ? 'bg-blue-500'
                : step.status === 'failed'
                ? 'bg-red-500'
                : 'bg-gray-300'
            )}>
              {step.status === 'completed' ? (
                <CheckIcon className="w-4 h-4 text-white" />
              ) : step.status === 'processing' ? (
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : step.status === 'failed' ? (
                <span className="text-white text-xs">!</span>
              ) : (
                <span className="text-white text-xs">{index + 1}</span>
              )}
            </div>

            {/* Step Content */}
            <div className="flex-grow min-w-0">
              <div className="flex items-center justify-between">
                <h3 className={cn(
                  'font-medium',
                  step.status === 'completed' 
                    ? 'text-green-900'
                    : step.status === 'processing'
                    ? 'text-blue-900'
                    : step.status === 'failed'
                    ? 'text-red-900'
                    : 'text-gray-500'
                )}>
                  {step.title}
                </h3>
                {step.status === 'processing' && (
                  <div className="flex items-center text-blue-600">
                    <div className="w-1 h-1 bg-blue-600 rounded-full mr-1 animate-pulse" />
                    <div className="w-1 h-1 bg-blue-600 rounded-full mr-1 animate-pulse delay-75" />
                    <div className="w-1 h-1 bg-blue-600 rounded-full animate-pulse delay-150" />
                  </div>
                )}
              </div>
              <p className={cn(
                'text-sm mt-1',
                step.status === 'completed' 
                  ? 'text-green-700'
                  : step.status === 'processing'
                  ? 'text-blue-700'
                  : step.status === 'failed'
                  ? 'text-red-700'
                  : 'text-gray-400'
              )}>
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}