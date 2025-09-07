'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeftIcon, SparklesIcon, CheckIcon } from '@heroicons/react/24/outline'
import { Button } from '../ui/button'
import { ImagePreview } from '../upload/image-upload'
import { TouchImageUpload } from '../upload/touch-image-upload'
import { ProgressTracker } from './progress-tracker'
import { ResultDisplay } from './result-display'
import { useAppStore, useCurrentImages, useCurrentSession } from '../../stores/app-state'
import { cn } from '../../lib/utils'

type Step = 'upload-person' | 'upload-product' | 'processing' | 'result'

const steps = [
  { id: 'upload-person', title: '上傳照片', description: '上傳您的照片' },
  { id: 'upload-product', title: '選擇服裝', description: '選擇服裝單品' },
  { id: 'processing', title: 'AI 處理中', description: '生成試穿效果' },
  { id: 'result', title: '完成', description: '查看試穿結果' },
] as const

export function TryOnInterface() {
  const [currentStep, setCurrentStep] = useState<Step>('upload-person')
  const [isTransitioning, setIsTransitioning] = useState(false)
  
  // Removed mobile detection - now using TouchImageUpload for all devices
  
  const { personImage, productImage } = useCurrentImages()
  const currentSession = useCurrentSession()
  
  // Removed mobile detection useEffect - no longer needed
  
  const { createTryOnSession, clearSession } = useAppStore((state) => ({
    createTryOnSession: state.createTryOnSession,
    clearSession: state.clearSession,
  }))

  // Auto-advance steps based on uploaded images
  useEffect(() => {
    if (currentStep === 'upload-person' && personImage) {
      setTimeout(() => setCurrentStep('upload-product'), 500)
    } else if (currentStep === 'upload-product' && personImage && productImage) {
      // Ready to process
    }
  }, [currentStep, personImage, productImage])

  const handleStartProcessing = async () => {
    if (!personImage || !productImage) return

    setIsTransitioning(true)
    setCurrentStep('processing')

    // Create try-on session
    const session = createTryOnSession(personImage, productImage)

    try {
      // Create FormData for the API call
      const formData = new FormData()
      formData.append('personImage', personImage.file)
      formData.append('productImage', productImage.file)

      // Call the simple try-on API
      const response = await fetch('/api/simple-tryon', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`)
      }

      const result = await response.json()
      
      // Update session with results
      if (session) {
        session.result = result.result
        session.status = 'completed'
      }

      setCurrentStep('result')
      setIsTransitioning(false)
    } catch (error) {
      console.error('Processing failed:', error)
      setIsTransitioning(false)
      // Could show error toast here
    }
  }

  const handleStartOver = () => {
    clearSession()
    setCurrentStep('upload-person')
  }

  const getCurrentStepIndex = () => steps.findIndex(step => step.id === currentStep)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-center justify-center">
            <div className="flex items-center space-x-3">
              <SparklesIcon className="h-6 w-6 text-blue-600" />
              <span className="font-semibold text-gray-900">虛擬試衣 AI</span>
            </div>
          </div>
        </div>
      </header>

      {/* Simplified Progress */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-center space-x-6">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium transition-all',
                  index < getCurrentStepIndex() 
                    ? 'bg-green-500 text-white'
                    : index === getCurrentStepIndex()
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-300 text-gray-600'
                )}>
                  {index < getCurrentStepIndex() ? (
                    <CheckIcon className="h-3 w-3" />
                  ) : (
                    index + 1
                  )}
                </div>
                <span className={cn(
                  'ml-2 text-sm hidden sm:inline',
                  index <= getCurrentStepIndex() ? 'text-gray-900' : 'text-gray-400'
                )}>
                  {step.title}
                </span>
                
                {index < steps.length - 1 && (
                  <div className={cn(
                    'mx-3 h-px w-8 transition-colors',
                    index < getCurrentStepIndex() ? 'bg-green-500' : 'bg-gray-300'
                  )} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className={cn(
          'transition-all duration-300',
          isTransitioning && 'opacity-50 pointer-events-none'
        )}>
          {currentStep === 'upload-person' && (
            <div className="space-y-8">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  上傳您的照片開始試穿
                </h1>
                <p className="text-gray-600">
                  請上傳清晰、光線充足的個人照片以獲得最佳效果
                </p>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
                {/* Always use TouchImageUpload for complete "click entire area" experience */}
                <TouchImageUpload type="person" />
                {personImage && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">您的照片</h3>
                    <ImagePreview 
                      image={personImage} 
                      className="aspect-[3/4] max-w-sm mx-auto"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 'upload-product' && (
            <div className="space-y-8">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  選擇您要試穿的服裝
                </h1>
                <p className="text-gray-600">
                  選擇一件服裝進行虛擬試穿
                </p>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
                {personImage && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900 text-center">您的照片</h3>
                    <ImagePreview 
                      image={personImage} 
                      className="aspect-[3/4]"
                    />
                  </div>
                )}
                
                {/* TouchImageUpload handles both upload and preview internally */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 text-center">服裝單品</h3>
                  <TouchImageUpload type="product" />
                </div>
              </div>

              {personImage && productImage && (
                <div className="flex justify-center pt-6">
                  <Button 
                    size="xl" 
                    variant="gradient" 
                    onClick={handleStartProcessing}
                    className="px-12"
                  >
                    <div className="flex items-center gap-2">
                      <SparklesIcon className="h-5 w-5" />
                      開始試穿
                    </div>
                  </Button>
                </div>
              )}
            </div>
          )}

          {currentStep === 'processing' && (
            <ProgressTracker session={currentSession} />
          )}

          {currentStep === 'result' && (
            <ResultDisplay 
              session={currentSession} 
              onStartOver={handleStartOver}
            />
          )}
        </div>
      </main>
    </div>
  )
}