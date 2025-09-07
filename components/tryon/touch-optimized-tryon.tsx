'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeftIcon, SparklesIcon, CheckIcon } from '@heroicons/react/24/outline'
import { TouchButton, FloatingActionButton } from '../ui/touch-button'
import { TouchImage, ImageViewer } from '../ui/touch-image'
import { SwipeCard } from '../ui/swipe-card'
import { TouchImageUpload } from '../upload/touch-image-upload'
import { ProgressTracker } from './progress-tracker'
import { ResultDisplay } from './result-display'
import { useAppStore, useCurrentImages, useCurrentSession } from '../../stores/app-state'
import { useIOSInit } from '../../hooks/useIOSInit'
import { useTouch } from '../../hooks/useTouch'
import { cn } from '../../lib/utils'\n\ntype Step = 'upload-person' | 'upload-product' | 'processing' | 'result'\n\nconst steps = [\n  { id: 'upload-person', title: 'Upload Photo', description: 'Upload your photo' },\n  { id: 'upload-product', title: 'Select Clothing', description: 'Choose clothing item' },\n  { id: 'processing', title: 'AI Processing', description: 'Generating result' },\n  { id: 'result', title: 'Result', description: 'View your try-on' },\n] as const\n\nexport export function TouchOptimizedTryOn() {
  const [currentStep, setCurrentStep] = useState<Step>('upload-person')
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [showImageViewer, setShowImageViewer] = useState(false)
  const [viewerImage, setViewerImage] = useState<string | null>(null)
  
  const { personImage, productImage } = useCurrentImages()
  const currentSession = useCurrentSession()
  
  const { createTryOnSession, clearSession } = useAppStore((state) => ({
    createTryOnSession: state.createTryOnSession,
    clearSession: state.clearSession,
  }))

  // Initialize iOS Safari optimizations
  const iosState = useIOSInit()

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

    // Simulate processing (in production, this would call the API)
    try {
      // Mock processing steps - Extended to 15-20 seconds for realistic AI processing
      const processingTime = 15000 + Math.random() * 5000; // 15-20 seconds
      setTimeout(() => {
        setCurrentStep('result')
        setIsTransitioning(false)
      }, processingTime)
    } catch (error) {
      console.error('Processing failed:', error)
      setIsTransitioning(false)
    }
  }

  const handleStartOver = () => {
    clearSession()
    setCurrentStep('upload-person')
  }

  const getCurrentStepIndex = () => steps.findIndex(step => step.id === currentStep)

  // Handle swipe navigation between steps
  const handleSwipeNavigation = (direction: 'left' | 'right') => {
    const currentIndex = getCurrentStepIndex()
    
    if (direction === 'left' && currentIndex > 0) {
      // Go to previous step
      setCurrentStep(steps[currentIndex - 1].id as Step)
    } else if (direction === 'right' && currentIndex < steps.length - 1) {
      // Go to next step (if conditions are met)
      const nextStep = steps[currentIndex + 1].id as Step
      
      if (nextStep === 'upload-product' && personImage) {
        setCurrentStep(nextStep)
      } else if (nextStep === 'processing' && personImage && productImage) {
        handleStartProcessing()
      }
    }
  }

  // Touch handlers for the main interface
  const touchHandlers = useTouch({
    enableSwipe: true,
    enablePan: false,
    enablePinch: false,
    
    onSwipe: (swipe) => {
      if (swipe.direction === 'left' || swipe.direction === 'right') {
        handleSwipeNavigation(swipe.direction)
      }
    },
  })

  const renderStepContent = () => {
    const commonProps = {
      className: cn(
        'transition-all duration-300 transform',
        isTransitioning ? 'opacity-50 scale-95 pointer-events-none' : 'opacity-100 scale-100'
      )
    }

    switch (currentStep) {
      case 'upload-person':
        return (
          <SwipeCard
            {...commonProps}
            onSwipeRight={() => personImage && setCurrentStep('upload-product')}
            allowedDirections={['right']}
            swipeRightIndicator={personImage ? (
              <div className="text-green-500 flex items-center">
                <CheckIcon className="w-5 h-5 mr-1" />
                Next Step
              </div>
            ) : undefined}
          >
            <div className="space-y-8">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  Let's start with your photo
                </h1>
                <p className="text-gray-600">
                  Upload a clear, well-lit photo of yourself for the best results
                </p>
              </div>
              
              <div className="flex justify-center">
                <TouchImageUpload 
                  type="person" 
                  enableImageGestures={true}
                  onUpload={() => {
                    // Auto-advance after successful upload
                    setTimeout(() => setCurrentStep('upload-product'), 1000)
                  }}
                />
                {personImage && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900 flex items-center justify-between">
                      Your Photo
                      <TouchButton
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setViewerImage(personImage.preview)
                          setShowImageViewer(true)
                        }}
                      >
                        View Full
                      </TouchButton>
                    </h3>
                    <TouchImage 
                      src={personImage.preview}
                      alt="Person photo"
                      containerClassName="aspect-[3/4] max-w-sm mx-auto"
                      enableZoom={false} // Disable zoom in preview
                      onDoubleTap={() => {
                        setViewerImage(personImage.preview)
                        setShowImageViewer(true)
                      }}
                    />
                  </div>
                )}
              </div>

              {personImage && (
                <div className="text-center">
                  <p className="text-sm text-gray-500 mb-4">
                    Swipe right to continue →
                  </p>
                </div>
              )}
            </div>
          </SwipeCard>
        )

      case 'upload-product':
        return (
          <SwipeCard
            {...commonProps}
            onSwipeLeft={() => setCurrentStep('upload-person')}
            onSwipeRight={() => personImage && productImage && handleStartProcessing()}
            allowedDirections={['left', 'right']}
            swipeLeftIndicator={<div className="text-blue-500">← Previous</div>}
            swipeRightIndicator={personImage && productImage ? (
              <div className="text-green-500 flex items-center">
                <SparklesIcon className="w-5 h-5 mr-1" />
                Generate
              </div>
            ) : undefined}
          >
            <div className="space-y-8">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  Choose your clothing
                </h1>
                <p className="text-gray-600">
                  Select a clothing item to try on virtually
                </p>
              </div>
              
              <div className="flex justify-center">
                {personImage && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Your Photo</h3>
                    <TouchImage 
                      src={personImage.preview}
                      alt="Person photo"
                      containerClassName="aspect-[3/4]"
                      enableZoom={false}
                      onDoubleTap={() => {
                        setViewerImage(personImage.preview)
                        setShowImageViewer(true)
                      }}
                    />
                  </div>
                )}
                
                <TouchImageUpload 
                  type="product" 
                  enableImageGestures={true}
                />
                
                {productImage && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Clothing Item</h3>
                    <TouchImage 
                      src={productImage.preview}
                      alt="Product image"
                      containerClassName="aspect-[3/4]"
                      enableZoom={false}
                      onDoubleTap={() => {
                        setViewerImage(productImage.preview)
                        setShowImageViewer(true)
                      }}
                    />
                  </div>
                )}
              </div>

              {personImage && productImage && (
                <div className="text-center space-y-4">
                  <TouchButton 
                    size="xl" 
                    variant="gradient" 
                    onClick={handleStartProcessing}
                    className="px-12"
                    hapticFeedback={true}
                  >
                    <SparklesIcon className="mr-2 h-5 w-5" />
                    Generate Try-On
                  </TouchButton>
                  
                  <p className="text-sm text-gray-500">
                    Or swipe right to start processing →
                  </p>
                </div>
              )}
            </div>
          </SwipeCard>
        )

      case 'processing':
        return (
          <div {...commonProps}>
            <ProgressTracker session={currentSession} />
          </div>
        )

      case 'result':
        return (
          <SwipeCard
            {...commonProps}
            onSwipeLeft={handleStartOver}
            allowedDirections={['left']}
            swipeLeftIndicator={<div className="text-blue-500">← Start Over</div>}
          >
            <ResultDisplay 
              session={currentSession} 
              onStartOver={handleStartOver}
            />
          </SwipeCard>
        )

      default:
        return null
    }
  }

  return (
    <div 
      className={cn(
        'min-h-screen bg-gray-50',
        iosState.getViewportHeightCSS && `min-h-[${iosState.getViewportHeightCSS()}]`
      )}
      style={{
        paddingTop: iosState.withSafeArea('0px', 'top'),
        paddingBottom: iosState.withSafeArea('0px', 'bottom'),
      }}
    >
      {/* Header */}
      <header className={cn(
        'sticky top-0 z-40 bg-white border-b border-gray-200',
        iosState.withSafeArea && `top-[${iosState.withSafeArea('0px', 'top')}]`
      )}>
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-center justify-between">
            <Link 
              href="/" 
              className="flex items-center text-gray-600 hover:text-gray-900 touch-manipulation min-h-[44px]"
            >
              <ArrowLeftIcon className="h-5 w-5 mr-2" />
              Back to Home
            </Link>
            
            <div className="flex items-center space-x-3">
              <SparklesIcon className="h-6 w-6 text-blue-600" />
              <span className="font-semibold text-gray-900">VTON AI</span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex items-center">
                  <TouchButton
                    variant="ghost"
                    size="icon"
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-all',
                      index < getCurrentStepIndex() 
                        ? 'bg-green-500 border-green-500 text-white'
                        : index === getCurrentStepIndex()
                        ? 'bg-blue-500 border-blue-500 text-white'
                        : 'bg-gray-100 border-gray-300 text-gray-400'
                    )}
                    onClick={() => {
                      // Allow navigation to completed or current steps
                      if (index <= getCurrentStepIndex()) {
                        setCurrentStep(step.id as Step)
                      }
                    }}
                    disabled={index > getCurrentStepIndex()}
                  >
                    {index < getCurrentStepIndex() ? (
                      <CheckIcon className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </TouchButton>
                  <div className="ml-3 hidden sm:block">
                    <p className={cn(
                      'text-sm font-medium',
                      index <= getCurrentStepIndex() ? 'text-gray-900' : 'text-gray-400'
                    )}>
                      {step.title}
                    </p>
                    <p className={cn(
                      'text-xs',
                      index <= getCurrentStepIndex() ? 'text-gray-500' : 'text-gray-400'
                    )}>
                      {step.description}
                    </p>
                  </div>
                </div>
                
                {index < steps.length - 1 && (
                  <div className={cn(
                    'mx-4 h-px w-12 sm:w-20 transition-colors',
                    index < getCurrentStepIndex() ? 'bg-green-500' : 'bg-gray-300'
                  )} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main 
        ref={touchHandlers.ref}
        className="mx-auto max-w-4xl px-4 py-8 touch-manipulation"
        data-scrollable="true"
      >
        {renderStepContent()}
      </main>

      {/* Floating Action Button for quick actions */}
      {currentStep === 'result' && (
        <FloatingActionButton
          position="bottom-right"
          onClick={handleStartOver}
          hapticFeedback={true}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </FloatingActionButton>
      )}

      {/* Image Viewer Modal */}
      {showImageViewer && viewerImage && (
        <ImageViewer
          isOpen={showImageViewer}
          onClose={() => {
            setShowImageViewer(false)
            setViewerImage(null)
          }}
          src={viewerImage}
          alt="Full size image"
          enableZoom={true}
          enablePan={true}
          minScale={0.5}
          maxScale={5.0}
        />
      )}
    </div>
  )
}  // Initialize iOS Safari optimizations\n  const iosState = useIOSInit()\n\n  // Auto-advance steps based on uploaded images\n  useEffect(() => {\n    if (currentStep === 'upload-person' && personImage) {\n      setTimeout(() => setCurrentStep('upload-product'), 500)\n    } else if (currentStep === 'upload-product' && personImage && productImage) {\n      // Ready to process\n    }\n  }, [currentStep, personImage, productImage])\n\n  const handleStartProcessing = async () => {\n    if (!personImage || !productImage) return\n\n    setIsTransitioning(true)\n    setCurrentStep('processing')\n\n    // Create try-on session\n    const session = createTryOnSession(personImage, productImage)\n\n    // Simulate processing (in production, this would call the API)\n    try {\n      // Mock processing steps\n      setTimeout(() => {\n        setCurrentStep('result')\n        setIsTransitioning(false)\n      }, 3000)\n    } catch (error) {\n      console.error('Processing failed:', error)\n      setIsTransitioning(false)\n    }\n  }\n\n  const handleStartOver = () => {\n    clearSession()\n    setCurrentStep('upload-person')\n  }\n\n  const getCurrentStepIndex = () => steps.findIndex(step => step.id === currentStep)\n\n  // Handle swipe navigation between steps\n  const handleSwipeNavigation = (direction: 'left' | 'right') => {\n    const currentIndex = getCurrentStepIndex()\n    \n    if (direction === 'left' && currentIndex > 0) {\n      // Go to previous step\n      setCurrentStep(steps[currentIndex - 1].id as Step)\n    } else if (direction === 'right' && currentIndex < steps.length - 1) {\n      // Go to next step (if conditions are met)\n      const nextStep = steps[currentIndex + 1].id as Step\n      \n      if (nextStep === 'upload-product' && personImage) {\n        setCurrentStep(nextStep)\n      } else if (nextStep === 'processing' && personImage && productImage) {\n        handleStartProcessing()\n      }\n    }\n  }\n\n  // Touch handlers for the main interface\n  const touchHandlers = useTouch({\n    enableSwipe: true,\n    enablePan: false,\n    enablePinch: false,\n    \n    onSwipe: (swipe) => {\n      if (swipe.direction === 'left' || swipe.direction === 'right') {\n        handleSwipeNavigation(swipe.direction)\n      }\n    },\n  })\n\n  const renderStepContent = () => {\n    const commonProps = {\n      className: cn(\n        'transition-all duration-300 transform',\n        isTransitioning ? 'opacity-50 scale-95 pointer-events-none' : 'opacity-100 scale-100'\n      )\n    }\n\n    switch (currentStep) {\n      case 'upload-person':\n        return (\n          <SwipeCard\n            {...commonProps}\n            onSwipeRight={() => personImage && setCurrentStep('upload-product')}\n            allowedDirections={['right']}\n            swipeRightIndicator={personImage ? (\n              <div className=\"text-green-500 flex items-center\">\n                <CheckIcon className=\"w-5 h-5 mr-1\" />\n                Next Step\n              </div>\n            ) : undefined}\n          >\n            <div className=\"space-y-8\">\n              <div className=\"text-center\">\n                <h1 className=\"text-3xl font-bold text-gray-900 mb-4\">\n                  Let's start with your photo\n                </h1>\n                <p className=\"text-gray-600\">\n                  Upload a clear, well-lit photo of yourself for the best results\n                </p>\n              </div>\n              \n              <div className=\"grid grid-cols-1 lg:grid-cols-2 gap-8\">\n                <TouchImageUpload \n                  type=\"person\" \n                  enableImageGestures={true}\n                  onUpload={() => {\n                    // Auto-advance after successful upload\n                    setTimeout(() => setCurrentStep('upload-product'), 1000)\n                  }}\n                />\n                {personImage && (\n                  <div className=\"space-y-4\">\n                    <h3 className=\"font-semibold text-gray-900 flex items-center justify-between\">\n                      Your Photo\n                      <TouchButton\n                        variant=\"ghost\"\n                        size=\"sm\"\n                        onClick={() => {\n                          setViewerImage(personImage.preview)\n                          setShowImageViewer(true)\n                        }}\n                      >\n                        View Full\n                      </TouchButton>\n                    </h3>\n                    <TouchImage \n                      src={personImage.preview}\n                      alt=\"Person photo\"\n                      containerClassName=\"aspect-[3/4] max-w-sm mx-auto\"\n                      enableZoom={false} // Disable zoom in preview\n                      onDoubleTap={() => {\n                        setViewerImage(personImage.preview)\n                        setShowImageViewer(true)\n                      }}\n                    />\n                  </div>\n                )}\n              </div>\n\n              {personImage && (\n                <div className=\"text-center\">\n                  <p className=\"text-sm text-gray-500 mb-4\">\n                    Swipe right to continue →\n                  </p>\n                </div>\n              )}\n            </div>\n          </SwipeCard>\n        )\n\n      case 'upload-product':\n        return (\n          <SwipeCard\n            {...commonProps}\n            onSwipeLeft={() => setCurrentStep('upload-person')}\n            onSwipeRight={() => personImage && productImage && handleStartProcessing()}\n            allowedDirections={['left', 'right']}\n            swipeLeftIndicator={<div className=\"text-blue-500\">← Previous</div>}\n            swipeRightIndicator={personImage && productImage ? (\n              <div className=\"text-green-500 flex items-center\">\n                <SparklesIcon className=\"w-5 h-5 mr-1\" />\n                Generate\n              </div>\n            ) : undefined}\n          >\n            <div className=\"space-y-8\">\n              <div className=\"text-center\">\n                <h1 className=\"text-3xl font-bold text-gray-900 mb-4\">\n                  Choose your clothing\n                </h1>\n                <p className=\"text-gray-600\">\n                  Select a clothing item to try on virtually\n                </p>\n              </div>\n              \n              <div className=\"grid grid-cols-1 lg:grid-cols-3 gap-8\">\n                {personImage && (\n                  <div className=\"space-y-4\">\n                    <h3 className=\"font-semibold text-gray-900\">Your Photo</h3>\n                    <TouchImage \n                      src={personImage.preview}\n                      alt=\"Person photo\"\n                      containerClassName=\"aspect-[3/4]\"\n                      enableZoom={false}\n                      onDoubleTap={() => {\n                        setViewerImage(personImage.preview)\n                        setShowImageViewer(true)\n                      }}\n                    />\n                  </div>\n                )}\n                \n                <TouchImageUpload \n                  type=\"product\" \n                  enableImageGestures={true}\n                />\n                \n                {productImage && (\n                  <div className=\"space-y-4\">\n                    <h3 className=\"font-semibold text-gray-900\">Clothing Item</h3>\n                    <TouchImage \n                      src={productImage.preview}\n                      alt=\"Product image\"\n                      containerClassName=\"aspect-[3/4]\"\n                      enableZoom={false}\n                      onDoubleTap={() => {\n                        setViewerImage(productImage.preview)\n                        setShowImageViewer(true)\n                      }}\n                    />\n                  </div>\n                )}\n              </div>\n\n              {personImage && productImage && (\n                <div className=\"text-center space-y-4\">\n                  <TouchButton \n                    size=\"xl\" \n                    variant=\"gradient\" \n                    onClick={handleStartProcessing}\n                    className=\"px-12\"\n                    hapticFeedback={true}\n                  >\n                    <SparklesIcon className=\"mr-2 h-5 w-5\" />\n                    Generate Try-On\n                  </TouchButton>\n                  \n                  <p className=\"text-sm text-gray-500\">\n                    Or swipe right to start processing →\n                  </p>\n                </div>\n              )}\n            </div>\n          </SwipeCard>\n        )\n\n      case 'processing':\n        return (\n          <div {...commonProps}>\n            <ProgressTracker session={currentSession} />\n          </div>\n        )\n\n      case 'result':\n        return (\n          <SwipeCard\n            {...commonProps}\n            onSwipeLeft={handleStartOver}\n            allowedDirections={['left']}\n            swipeLeftIndicator={<div className=\"text-blue-500\">← Start Over</div>}\n          >\n            <ResultDisplay \n              session={currentSession} \n              onStartOver={handleStartOver}\n            />\n          </SwipeCard>\n        )\n\n      default:\n        return null\n    }\n  }\n\n  return (\n    <div \n      className={cn(\n        'min-h-screen bg-gray-50',\n        iosState.getViewportHeightCSS && `min-h-[${iosState.getViewportHeightCSS()}]`\n      )}\n      style={{\n        paddingTop: iosState.withSafeArea('0px', 'top'),\n        paddingBottom: iosState.withSafeArea('0px', 'bottom'),\n      }}\n    >\n      {/* Header */}\n      <header className={cn(\n        'sticky top-0 z-40 bg-white border-b border-gray-200',\n        iosState.withSafeArea && `top-[${iosState.withSafeArea('0px', 'top')}]`\n      )}>\n        <div className=\"mx-auto max-w-4xl px-4 py-4\">\n          <div className=\"flex items-center justify-between\">\n            <Link \n              href=\"/\" \n              className=\"flex items-center text-gray-600 hover:text-gray-900 touch-manipulation min-h-[44px]\"\n            >\n              <ArrowLeftIcon className=\"h-5 w-5 mr-2\" />\n              Back to Home\n            </Link>\n            \n            <div className=\"flex items-center space-x-3\">\n              <SparklesIcon className=\"h-6 w-6 text-blue-600\" />\n              <span className=\"font-semibold text-gray-900\">VTON AI</span>\n            </div>\n          </div>\n        </div>\n      </header>\n\n      {/* Progress Steps */}\n      <div className=\"sticky top-16 z-30 bg-white border-b border-gray-100\">\n        <div className=\"mx-auto max-w-4xl px-4 py-4\">\n          <div className=\"flex items-center justify-between\">\n            {steps.map((step, index) => (\n              <div key={step.id} className=\"flex items-center\">\n                <div className=\"flex items-center\">\n                  <TouchButton\n                    variant=\"ghost\"\n                    size=\"icon\"\n                    className={cn(\n                      'flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-all',\n                      index < getCurrentStepIndex() \n                        ? 'bg-green-500 border-green-500 text-white'\n                        : index === getCurrentStepIndex()\n                        ? 'bg-blue-500 border-blue-500 text-white'\n                        : 'bg-gray-100 border-gray-300 text-gray-400'\n                    )}\n                    onClick={() => {\n                      // Allow navigation to completed or current steps\n                      if (index <= getCurrentStepIndex()) {\n                        setCurrentStep(step.id as Step)\n                      }\n                    }}\n                    disabled={index > getCurrentStepIndex()}\n                  >\n                    {index < getCurrentStepIndex() ? (\n                      <CheckIcon className=\"h-4 w-4\" />\n                    ) : (\n                      index + 1\n                    )}\n                  </TouchButton>\n                  <div className=\"ml-3 hidden sm:block\">\n                    <p className={cn(\n                      'text-sm font-medium',\n                      index <= getCurrentStepIndex() ? 'text-gray-900' : 'text-gray-400'\n                    )}>\n                      {step.title}\n                    </p>\n                    <p className={cn(\n                      'text-xs',\n                      index <= getCurrentStepIndex() ? 'text-gray-500' : 'text-gray-400'\n                    )}>\n                      {step.description}\n                    </p>\n                  </div>\n                </div>\n                \n                {index < steps.length - 1 && (\n                  <div className={cn(\n                    'mx-4 h-px w-12 sm:w-20 transition-colors',\n                    index < getCurrentStepIndex() ? 'bg-green-500' : 'bg-gray-300'\n                  )} />\n                )}\n              </div>\n            ))}\n          </div>\n        </div>\n      </div>\n\n      {/* Main Content */}\n      <main \n        ref={touchHandlers.ref}\n        className=\"mx-auto max-w-4xl px-4 py-8 touch-manipulation\"\n        data-scrollable=\"true\"\n      >\n        {renderStepContent()}\n      </main>\n\n      {/* Floating Action Button for quick actions */}\n      {currentStep === 'result' && (\n        <FloatingActionButton\n          position=\"bottom-right\"\n          onClick={handleStartOver}\n          hapticFeedback={true}\n        >\n          <svg className=\"w-6 h-6\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\">\n            <path strokeLinecap=\"round\" strokeLinejoin=\"round\" strokeWidth={2} d=\"M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15\" />\n          </svg>\n        </FloatingActionButton>\n      )}\n\n      {/* Image Viewer Modal */}\n      {showImageViewer && viewerImage && (\n        <ImageViewer\n          isOpen={showImageViewer}\n          onClose={() => {\n            setShowImageViewer(false)\n            setViewerImage(null)\n          }}\n          src={viewerImage}\n          alt=\"Full size image\"\n          enableZoom={true}\n          enablePan={true}\n          minScale={0.5}\n          maxScale={5.0}\n        />\n      )}\n    </div>\n  )\n}"}, {"old_string": "import { TouchButton, FloatingActionButton } from '../ui/touch-button'\nimport { TouchImage, ImageViewer } from '../ui/touch-image'\nimport { SwipeCard } from '../ui/swipe-card'\nimport { TouchImageUpload } from '../upload/touch-image-upload'\nimport { ProgressTracker } from './progress-tracker'\nimport { ResultDisplay } from './result-display'\nimport { useAppStore, useCurrentImages, useCurrentSession } from '../../stores/app-state'\nimport { useIOSInit } from '../../hooks/useIOSInit'\nimport { useTouch } from '../../hooks/useTouch'\nimport { cn } from '../../lib/utils'\n\ntype Step = 'upload-person' | 'upload-product' | 'processing' | 'result'\n\nconst steps = [\n  { id: 'upload-person', title: 'Upload Photo', description: 'Upload your photo' },\n  { id: 'upload-product', title: 'Select Clothing', description: 'Choose clothing item' },\n  { id: 'processing', title: 'AI Processing', description: 'Generating result' },\n  { id: 'result', title: 'Result', description: 'View your try-on' },\n] as const", "new_string": "import { TouchButton, FloatingActionButton } from '../ui/touch-button'\nimport { TouchImage, ImageViewer } from '../ui/touch-image'\nimport { SwipeCard } from '../ui/swipe-card'\nimport { TouchImageUpload } from '../upload/touch-image-upload'\nimport { ProgressTracker } from './progress-tracker'\nimport { ResultDisplay } from './result-display'\nimport { useAppStore, useCurrentImages, useCurrentSession } from '../../stores/app-state'\nimport { useIOSInit } from '../../hooks/useIOSInit'\nimport { useTouch } from '../../hooks/useTouch'\nimport { cn } from '../../lib/utils'\n\ntype Step = 'upload-person' | 'upload-product' | 'processing' | 'result'\n\nconst steps = [\n  { id: 'upload-person', title: 'Upload Photo', description: 'Upload your photo' },\n  { id: 'upload-product', title: 'Select Clothing', description: 'Choose clothing item' },\n  { id: 'processing', title: 'AI Processing', description: 'Generating result' },\n  { id: 'result', title: 'Result', description: 'View your try-on' },\n] as const"}]