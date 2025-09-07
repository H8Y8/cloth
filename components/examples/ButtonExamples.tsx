'use client'

import { useState } from 'react'
import { Button } from '../ui/button'
import { 
  Upload, Download, Share, Save, RefreshCw, Camera, Link, 
  Plus, ArrowLeft, ArrowRight, Check, X, Heart, Star, 
  ShoppingBag, Zap, Sparkles 
} from 'lucide-react'

export function ButtonExamples() {
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})
  const [successStates, setSuccessStates] = useState<Record<string, boolean>>({})

  const handleLoadingDemo = (buttonId: string) => {
    setLoadingStates(prev => ({ ...prev, [buttonId]: true }))
    
    // Simulate different loading durations for different button types
    const duration = buttonId.includes('tryon') ? 8000 : 
                    buttonId.includes('upload') ? 3000 : 
                    buttonId.includes('generate') ? 5000 : 2000
    
    setTimeout(() => {
      setLoadingStates(prev => ({ ...prev, [buttonId]: false }))
      setSuccessStates(prev => ({ ...prev, [buttonId]: true }))
      
      // Clear success state after animation
      setTimeout(() => {
        setSuccessStates(prev => ({ ...prev, [buttonId]: false }))
      }, 2000)
    }, duration)
  }

  return (
    <div className="space-y-16 p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-foreground">Button System</h1>
        <p className="text-lg text-muted max-w-2xl mx-auto">
          Comprehensive button components designed for AI Virtual Try-On application with iOS Safari optimizations, 
          haptic feedback, and accessibility compliance.
        </p>
      </div>

      {/* Primary Variants */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Primary Variants</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Primary</h3>
            <div className="space-y-3">
              <Button variant="primary" size="sm">Small Primary</Button>
              <Button variant="primary" size="md">Medium Primary</Button>
              <Button variant="primary" size="lg">Large Primary</Button>
              <Button variant="primary" size="xl">Extra Large</Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Secondary</h3>
            <div className="space-y-3">
              <Button variant="secondary" size="sm">Small Secondary</Button>
              <Button variant="secondary" size="md">Medium Secondary</Button>
              <Button variant="secondary" size="lg">Large Secondary</Button>
              <Button variant="secondary" size="xl">Extra Large</Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Tertiary</h3>
            <div className="space-y-3">
              <Button variant="tertiary" size="sm">Small Tertiary</Button>
              <Button variant="tertiary" size="md">Medium Tertiary</Button>
              <Button variant="tertiary" size="lg">Large Tertiary</Button>
              <Button variant="tertiary" size="xl">Extra Large</Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Destructive</h3>
            <div className="space-y-3">
              <Button variant="destructive" size="sm">Small Danger</Button>
              <Button variant="destructive" size="md">Medium Danger</Button>
              <Button variant="destructive" size="lg">Large Danger</Button>
              <Button variant="destructive" size="xl">Extra Large</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Additional Variants */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Additional Variants</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Ghost & Outline</h3>
            <div className="space-y-3">
              <Button variant="ghost">Ghost Button</Button>
              <Button variant="outline">Outline Button</Button>
              <Button variant="link">Link Button</Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Glassmorphism</h3>
            <div className="space-y-3 p-6 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-2xl">
              <Button variant="glass">Glass Button</Button>
              <Button variant="glass" icon={<Sparkles className="h-4 w-4" />}>Glass with Icon</Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Gradient</h3>
            <div className="space-y-3">
              <Button variant="gradient">Gradient Button</Button>
              <Button variant="gradient" icon={<Zap className="h-4 w-4" />}>Gradient + Icon</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Icon Buttons */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Icon Buttons</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Icon Only</h3>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" size="icon-sm" aria-label="Like">
                <Heart className="h-4 w-4" />
              </Button>
              <Button variant="primary" size="icon-md" aria-label="Star">
                <Star className="h-4 w-4" />
              </Button>
              <Button variant="primary" size="icon-lg" aria-label="Shopping bag">
                <ShoppingBag className="h-4 w-4" />
              </Button>
              <Button variant="primary" size="icon-xl" aria-label="Add item">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Icon + Label</h3>
            <div className="space-y-3">
              <Button variant="primary" icon={<Upload className="h-4 w-4" />}>
                Upload Photo
              </Button>
              <Button variant="secondary" icon={<Download className="h-4 w-4" />} iconPosition="right">
                Download Result
              </Button>
              <Button variant="outline" icon={<Share className="h-4 w-4" />}>
                Share Result
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Virtual Try-On Presets */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Virtual Try-On Presets</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Input Actions</h3>
            <div className="space-y-3">
              <Button 
                tryOnVariant="upload" 
                variant="primary" 
                fullWidth
                loading={loadingStates.upload}
                success={successStates.upload}
                onClick={() => handleLoadingDemo('upload')}
              />
              <Button 
                tryOnVariant="camera" 
                variant="secondary" 
                fullWidth
                loading={loadingStates.camera}
                success={successStates.camera}
                onClick={() => handleLoadingDemo('camera')}
              />
              <Button 
                tryOnVariant="import" 
                variant="outline" 
                fullWidth
                loading={loadingStates.import}
                success={successStates.import}
                onClick={() => handleLoadingDemo('import')}
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Processing</h3>
            <div className="space-y-3">
              <Button 
                tryOnVariant="generate" 
                variant="gradient" 
                fullWidth
                loading={loadingStates.generate}
                success={successStates.generate}
                loadingMessage="Generating virtual try-on..."
                loadingStages={[
                  "Analyzing your photo...",
                  "Processing garment...", 
                  "Generating result...",
                  "Finalizing image..."
                ]}
                currentStage={0}
                onClick={() => handleLoadingDemo('generate')}
              />
              <Button 
                tryOnVariant="retry" 
                variant="tertiary" 
                fullWidth
                loading={loadingStates.retry}
                success={successStates.retry}
                onClick={() => handleLoadingDemo('retry')}
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Output Actions</h3>
            <div className="space-y-3">
              <Button 
                tryOnVariant="export" 
                variant="primary" 
                fullWidth
                loading={loadingStates.export}
                success={successStates.export}
                onClick={() => handleLoadingDemo('export')}
              />
              <Button 
                tryOnVariant="share" 
                variant="secondary" 
                fullWidth
                loading={loadingStates.share}
                success={successStates.share}
                onClick={() => handleLoadingDemo('share')}
              />
              <Button 
                tryOnVariant="save" 
                variant="outline" 
                fullWidth
                loading={loadingStates.save}
                success={successStates.save}
                onClick={() => handleLoadingDemo('save')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Button States */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Button States</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Default</h3>
            <div className="space-y-3">
              <Button variant="primary">Normal State</Button>
              <Button variant="secondary">Hover Me</Button>
              <Button variant="tertiary">Click Me</Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Loading</h3>
            <div className="space-y-3">
              <Button variant="primary" loading>
                Processing...
              </Button>
              <Button 
                variant="secondary" 
                loading 
                loadingMessage="Uploading files..."
              >
                Upload
              </Button>
              <Button 
                variant="gradient" 
                loading 
                progress={65}
                loadingMessage="65% complete"
              >
                Progress
              </Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Success</h3>
            <div className="space-y-3">
              <Button variant="primary" success>
                Completed!
              </Button>
              <Button variant="secondary" success>
                Success!
              </Button>
              <Button variant="outline" success>
                Done!
              </Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Disabled</h3>
            <div className="space-y-3">
              <Button variant="primary" disabled>
                Disabled
              </Button>
              <Button variant="secondary" disabled>
                Not Available
              </Button>
              <Button variant="outline" disabled>
                Coming Soon
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Advanced Features */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Advanced Features</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Animations & Effects</h3>
            <div className="space-y-3">
              <Button variant="primary" pulse>
                Pulsing Button
              </Button>
              <Button variant="secondary" float>
                Floating Button
              </Button>
              <Button 
                variant="gradient" 
                className="animate-glow"
              >
                Glowing Button
              </Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Keyboard Shortcuts</h3>
            <div className="space-y-3">
              <Button variant="primary" shortcut="⌘K">
                Quick Action
              </Button>
              <Button variant="secondary" shortcut="⌘⏎">
                Submit Form
              </Button>
              <Button variant="outline" shortcut="Esc">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Full Width Examples */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Layout Options</h2>
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Full Width</h3>
            <div className="space-y-3">
              <Button variant="primary" fullWidth size="lg">
                Start Virtual Try-On Experience
              </Button>
              <Button 
                variant="gradient" 
                fullWidth 
                size="xl"
                icon={<Sparkles className="h-5 w-5" />}
              >
                Premium Try-On with AI Enhancement
              </Button>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted uppercase tracking-wider">Navigation</h3>
            <div className="flex gap-3 justify-between">
              <Button 
                tryOnVariant="back" 
                variant="outline"
                icon={<ArrowLeft className="h-4 w-4" />}
              />
              <Button variant="primary" className="flex-1">
                Continue to Try-On
              </Button>
              <Button 
                tryOnVariant="next"
                variant="outline" 
                iconPosition="right"
                icon={<ArrowRight className="h-4 w-4" />}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Touch Target Compliance */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Touch Target Compliance</h2>
        <p className="text-muted">All buttons meet iOS Safari touch target requirements (minimum 44×44px)</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="space-y-2 text-center">
            <Button variant="primary" size="sm">44×44px min</Button>
            <span className="text-xs text-muted">Small (44px)</span>
          </div>
          <div className="space-y-2 text-center">
            <Button variant="primary" size="md">48×44px</Button>
            <span className="text-xs text-muted">Medium (44px)</span>
          </div>
          <div className="space-y-2 text-center">
            <Button variant="primary" size="lg">48×48px</Button>
            <span className="text-xs text-muted">Large (48px)</span>
          </div>
          <div className="space-y-2 text-center">
            <Button variant="primary" size="xl">56×56px</Button>
            <span className="text-xs text-muted">Extra Large (56px)</span>
          </div>
        </div>
      </section>

      {/* Performance Note */}
      <section className="bg-neutral-50 dark:bg-neutral-900 p-6 rounded-2xl">
        <h3 className="text-lg font-semibold text-foreground mb-3">Performance & Accessibility</h3>
        <ul className="space-y-2 text-sm text-muted">
          <li>• Hardware accelerated animations for 60fps performance</li>
          <li>• iOS Safari haptic feedback integration</li>
          <li>• WCAG 2.2 AA compliant focus indicators</li>
          <li>• Reduced motion support for accessibility</li>
          <li>• Touch-first design with proper target sizes</li>
          <li>• Screen reader optimized with proper aria labels</li>
          <li>• Bundle size optimized with tree-shaking support</li>
        </ul>
      </section>
    </div>
  )
}