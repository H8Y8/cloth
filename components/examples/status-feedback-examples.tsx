'use client'

import { useState } from 'react'
import { Button } from '../ui/button'
import { useToast, ToastProvider, ToastContainer } from '../ui/toast'
import { useModal, ModalProvider, ModalContainer } from '../ui/modal'
import { useDrawer, DrawerProvider, DrawerContainer } from '../ui/drawer'
import { LinearProgress, CircularProgress, SteppedProgress, TryOnProgress } from '../ui/progress'
import { Skeleton, CardSkeleton, TryOnSkeleton } from '../ui/skeleton'
import { Tooltip, IconTooltip, FeatureTooltip, QualityTooltip } from '../ui/tooltip'
import { 
  Upload, Camera, Share2, Download, Settings, Info, 
  HelpCircle, Star, Heart, Zap, CheckCircle 
} from 'lucide-react'

// Toast Examples
function ToastExamples() {
  const { addToast } = useToast()

  const showToastExamples = () => {
    // Success toast
    addToast({
      type: 'success',
      title: 'Upload Complete!',
      message: 'Your photo has been successfully uploaded',
      duration: 4000,
    })

    // Error toast with retry action
    setTimeout(() => {
      addToast({
        type: 'error',
        title: 'Network Error',
        message: 'Failed to connect to the server',
        actions: [
          {
            label: 'Retry',
            onClick: () => console.log('Retrying...'),
            variant: 'primary',
          },
        ],
      })
    }, 1000)

    // Processing toast with progress
    setTimeout(() => {
      const toastId = addToast({
        type: 'processing',
        title: 'Processing try-on...',
        progress: 0,
        persistent: true,
      })

      // Simulate progress updates
      let progress = 0
      const interval = setInterval(() => {
        progress += 20
        // Note: This would need the updateToast method in real implementation
        if (progress >= 100) {
          clearInterval(interval)
          // Show celebration toast
          setTimeout(() => {
            addToast({
              type: 'celebration',
              title: 'Try-on Complete!',
              message: 'Your virtual outfit is ready',
              tryOnData: {
                processingTime: 7500,
                cost: 0.15,
                quality: { ssim: 0.85, lpips: 0.25, arcface: 0.78 },
              },
              actions: [
                {
                  label: 'Share',
                  onClick: () => console.log('Sharing...'),
                  icon: <Share2 className="h-3 w-3" />,
                  variant: 'primary',
                },
                {
                  label: 'Download',
                  onClick: () => console.log('Downloading...'),
                  icon: <Download className="h-3 w-3" />,
                  variant: 'secondary',
                },
              ],
            })
          }, 500)
        }
      }, 1000)
    }, 2000)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Toast Examples</h3>
      <div className="flex flex-wrap gap-2">
        <Button onClick={showToastExamples}>
          Show Toast Sequence
        </Button>
        <Button 
          variant="secondary"
          onClick={() => addToast({
            type: 'warning',
            title: 'Image Quality Check',
            message: 'Your image might be too dark for optimal results',
            actions: [
              { label: 'Continue Anyway', onClick: () => {}, variant: 'primary' },
              { label: 'Upload Different', onClick: () => {}, variant: 'ghost' },
            ],
          })}
        >
          Quality Warning
        </Button>
      </div>
    </div>
  )
}

// Modal Examples
function ModalExamples() {
  const { openModal } = useModal()

  const showModalExamples = () => {
    // Image preview modal
    openModal({
      type: 'default',
      title: 'Confirm Image Selection',
      content: (
        <div className="space-y-4">
          <div className="aspect-square bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center">
            <Camera className="h-16 w-16 text-neutral-400" />
          </div>
          <p className="text-sm text-center opacity-70">
            This image will be used for your virtual try-on
          </p>
        </div>
      ),
      actions: [
        { label: 'Choose Different', onClick: () => {}, variant: 'ghost' },
        { label: 'Use This Image', onClick: () => {}, variant: 'primary' },
      ],
    })

    // Processing modal
    setTimeout(() => {
      const modalId = openModal({
        type: 'default',
        title: 'Processing Your Try-On',
        persistent: true,
        dismissible: false,
        showCloseButton: false,
        processingData: {
          stage: 'Analyzing image structure...',
          progress: 25,
          eta: 6,
        },
      })
    }, 1000)

    // Result celebration modal
    setTimeout(() => {
      openModal({
        type: 'celebration',
        title: 'Amazing Results!',
        size: 'lg',
        imagePreview: {
          before: '/api/placeholder/300/400', // Placeholder URL
          after: '/api/placeholder/300/400',  // Placeholder URL
        },
        actions: [
          { 
            label: 'Share Result', 
            onClick: () => {}, 
            icon: <Share2 className="h-4 w-4" />,
            variant: 'primary' 
          },
          { 
            label: 'Download', 
            onClick: () => {}, 
            icon: <Download className="h-4 w-4" />,
            variant: 'secondary' 
          },
        ],
      })
    }, 3000)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Modal Examples</h3>
      <div className="flex flex-wrap gap-2">
        <Button onClick={showModalExamples}>
          Show Modal Sequence
        </Button>
        <Button 
          variant="secondary"
          onClick={() => openModal({
            type: 'confirmation',
            title: 'Delete Photo',
            description: 'Are you sure you want to delete this photo? This action cannot be undone.',
            actions: [
              { label: 'Cancel', onClick: () => {}, variant: 'ghost' },
              { label: 'Delete', onClick: () => {}, variant: 'destructive' },
            ],
          })}
        >
          Confirmation Modal
        </Button>
      </div>
    </div>
  )
}

// Drawer Examples
function DrawerExamples() {
  const { openDrawer } = useDrawer()

  const showDrawerExamples = () => {
    // Upload options drawer
    openDrawer({
      position: 'bottom',
      title: 'Add Your Photo',
      size: 'auto',
      content: (
        <div className="space-y-4">
          <div className="grid gap-3">
            <button className="flex items-center gap-4 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200">
              <div className="flex-shrink-0 w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-xl flex items-center justify-center">
                <Camera className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="text-left">
                <p className="font-semibold">Take New Photo</p>
                <p className="text-sm opacity-70">Use your device camera</p>
              </div>
            </button>
            <button className="flex items-center gap-4 p-4 rounded-xl border border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all duration-200">
              <div className="flex-shrink-0 w-12 h-12 bg-secondary-100 dark:bg-secondary-900 rounded-xl flex items-center justify-center">
                <Upload className="h-6 w-6 text-secondary-600 dark:text-secondary-400" />
              </div>
              <div className="text-left">
                <p className="font-semibold">Upload Photo</p>
                <p className="text-sm opacity-70">Choose from gallery</p>
              </div>
            </button>
          </div>
        </div>
      ),
    })
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Drawer Examples</h3>
      <div className="flex flex-wrap gap-2">
        <Button onClick={showDrawerExamples}>
          Upload Options
        </Button>
        <Button 
          variant="secondary"
          onClick={() => openDrawer({
            position: 'right',
            title: 'Settings',
            size: 'md',
            content: (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Quality Settings</label>
                  <select className="w-full p-2 rounded-lg border border-border bg-surface">
                    <option>High Quality (Slower)</option>
                    <option>Balanced</option>
                    <option>Fast (Lower Quality)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" className="rounded" />
                    <span className="text-sm">Auto-save results</span>
                  </label>
                </div>
              </div>
            ),
            footerActions: [
              { label: 'Cancel', onClick: () => {}, variant: 'ghost' },
              { label: 'Save Settings', onClick: () => {}, variant: 'primary' },
            ],
          })}
        >
          Settings Drawer
        </Button>
      </div>
    </div>
  )
}

// Progress Examples
function ProgressExamples() {
  const [linearProgress, setLinearProgress] = useState(45)
  const [circularProgress, setCircularProgress] = useState(72)
  const [stepProgress, setStepProgress] = useState(1)

  const steps = [
    { id: 'upload', label: 'Upload', icon: <Upload className="w-4 h-4" /> },
    { id: 'analyze', label: 'Analyze', icon: <Zap className="w-4 h-4" /> },
    { id: 'process', label: 'Process', icon: <Settings className="w-4 h-4" /> },
    { id: 'complete', label: 'Complete', icon: <CheckCircle className="w-4 h-4" /> },
  ]

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Progress Examples</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h4 className="font-medium">Linear Progress</h4>
          <LinearProgress 
            value={linearProgress} 
            label="Upload Progress"
            showValue
            gradient
          />
          <div className="flex gap-2">
            <Button 
              size="sm"
              onClick={() => setLinearProgress(Math.min(100, linearProgress + 10))}
            >
              +10%
            </Button>
            <Button 
              size="sm"
              variant="secondary"
              onClick={() => setLinearProgress(Math.max(0, linearProgress - 10))}
            >
              -10%
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Circular Progress</h4>
          <div className="flex justify-center">
            <CircularProgress 
              value={circularProgress} 
              showValue
              size="lg"
              type="success"
            />
          </div>
          <div className="flex gap-2 justify-center">
            <Button 
              size="sm"
              onClick={() => setCircularProgress(Math.min(100, circularProgress + 15))}
            >
              +15%
            </Button>
            <Button 
              size="sm"
              variant="secondary"
              onClick={() => setCircularProgress(Math.max(0, circularProgress - 15))}
            >
              -15%
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-medium">Stepped Progress</h4>
        <SteppedProgress
          steps={steps}
          currentStep={stepProgress}
          onStepClick={setStepProgress}
          showDescriptions
        />
        <div className="flex gap-2">
          <Button 
            size="sm"
            onClick={() => setStepProgress(Math.min(steps.length - 1, stepProgress + 1))}
          >
            Next Step
          </Button>
          <Button 
            size="sm"
            variant="secondary"
            onClick={() => setStepProgress(Math.max(0, stepProgress - 1))}
          >
            Previous Step
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-medium">Try-On Progress</h4>
        <TryOnProgress
          stage="Applying garment transformation..."
          progress={68}
          timeElapsed={5200}
          timeRemaining={2300}
          steps={steps}
          currentStep={2}
          showQuality
          quality={{
            ssim: 0.85,
            lpips: 0.23,
            arcface: 0.72,
          }}
        />
      </div>
    </div>
  )
}

// Skeleton Examples
function SkeletonExamples() {
  const [loading, setLoading] = useState(true)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Skeleton Examples</h3>
        <Button 
          onClick={() => setLoading(!loading)}
          variant="outline"
          size="sm"
        >
          Toggle Loading
        </Button>
      </div>
      
      {loading ? (
        <div className="space-y-6">
          <TryOnSkeleton stage="processing" showComparison />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CardSkeleton showImage showAvatar textLines={3} showActions />
            <CardSkeleton showImage showAvatar textLines={2} />
            <CardSkeleton showImage showAvatar textLines={4} showActions />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-center p-8 border border-border rounded-xl">
            <CheckCircle className="h-16 w-16 mx-auto text-success-500 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Content Loaded!</h3>
            <p className="text-sm opacity-70">
              This is what appears after the skeleton loading states
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-card rounded-xl p-4 space-y-4">
                <div className="aspect-square bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900 dark:to-secondary-900 rounded-lg flex items-center justify-center">
                  <Star className="h-12 w-12 text-primary-500" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Content Item {i}</h4>
                  <p className="text-sm opacity-70">This is the actual content that loads after the skeleton.</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm">Action</Button>
                  <Button size="sm" variant="ghost">
                    <Heart className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Tooltip Examples
function TooltipExamples() {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Tooltip Examples</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h4 className="font-medium">Basic Tooltips</h4>
          <div className="flex flex-wrap gap-4">
            <Tooltip content="This is a helpful tooltip" position="top">
              <Button variant="outline">Hover for tooltip</Button>
            </Tooltip>
            
            <Tooltip 
              content="This tooltip appears on click" 
              trigger="click"
              variant="glass"
            >
              <Button variant="outline">Click for tooltip</Button>
            </Tooltip>
            
            <IconTooltip 
              content="This provides additional context"
              icon="info"
            />
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Feature Tooltips</h4>
          <div className="flex flex-wrap gap-4">
            <FeatureTooltip feature="upload">
              <Button variant="outline" icon={<Upload className="h-4 w-4" />}>
                Upload Photo
              </Button>
            </FeatureTooltip>
            
            <FeatureTooltip feature="camera">
              <Button variant="outline" icon={<Camera className="h-4 w-4" />}>
                Take Photo
              </Button>
            </FeatureTooltip>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-medium">Quality Tooltips</h4>
        <div className="flex gap-6">
          <QualityTooltip metric="ssim" score={0.85}>
            <div className="text-center p-3 border border-border rounded-lg cursor-help">
              <div className="text-lg font-semibold text-success-500">85%</div>
              <div className="text-xs text-neutral-500">Structure</div>
            </div>
          </QualityTooltip>
          
          <QualityTooltip metric="lpips" score={0.23}>
            <div className="text-center p-3 border border-border rounded-lg cursor-help">
              <div className="text-lg font-semibold text-success-500">0.23</div>
              <div className="text-xs text-neutral-500">Perception</div>
            </div>
          </QualityTooltip>
          
          <QualityTooltip metric="arcface" score={0.72}>
            <div className="text-center p-3 border border-border rounded-lg cursor-help">
              <div className="text-lg font-semibold text-success-500">72%</div>
              <div className="text-xs text-neutral-500">Identity</div>
            </div>
          </QualityTooltip>
        </div>
      </div>
    </div>
  )
}

// Main Examples Component
export default function StatusFeedbackExamples() {
  return (
    <ToastProvider>
      <ModalProvider>
        <DrawerProvider>
          <div className="min-h-screen bg-background">
            <div className="container mx-auto p-6 space-y-12">
              <header className="text-center space-y-4">
                <h1 className="text-3xl font-bold">Status & Feedback Components</h1>
                <p className="text-lg opacity-70 max-w-2xl mx-auto">
                  Interactive examples of toast notifications, modals, drawers, progress indicators, 
                  skeleton screens, and tooltips designed for virtual try-on experiences.
                </p>
              </header>

              <div className="space-y-12">
                <ToastExamples />
                <ModalExamples />
                <DrawerExamples />
                <ProgressExamples />
                <SkeletonExamples />
                <TooltipExamples />
              </div>
            </div>

            {/* Toast Container */}
            <ToastContainer />
            
            {/* Modal Container */}
            <ModalContainer />
            
            {/* Drawer Container */}
            <DrawerContainer />
          </div>
        </DrawerProvider>
      </ModalProvider>
    </ToastProvider>
  )
}