'use client'

import React, { useState } from 'react'
import { Button, ButtonProps } from './Button'
import { ButtonGroup, ButtonGroupItem } from './ButtonGroup'
import { cn } from '../../lib/utils'

interface ShowcaseSectionProps {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}

const ShowcaseSection: React.FC<ShowcaseSectionProps> = ({ 
  title, 
  description, 
  children, 
  className 
}) => (
  <div className={cn('space-y-4', className)}>
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
    </div>
    <div className="space-y-3">
      {children}
    </div>
  </div>
)

const ButtonGrid: React.FC<{ children: React.ReactNode; cols?: number }> = ({ 
  children, 
  cols = 4 
}) => (
  <div 
    className={cn(
      'grid gap-3',
      cols === 2 && 'grid-cols-1 sm:grid-cols-2',
      cols === 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
      cols === 4 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
      cols === 5 && 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
    )}
  >
    {children}
  </div>
)

export const ButtonShowcase: React.FC = () => {
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})
  const [successStates, setSuccessStates] = useState<Record<string, boolean>>({})
  const [progress, setProgress] = useState(0)
  const [selectedTab, setSelectedTab] = useState('overview')
  const [selectedSize, setSelectedSize] = useState('md')
  const [loadingStage, setLoadingStage] = useState(0)

  const handleLoadingDemo = async (key: string) => {
    setLoadingStates(prev => ({ ...prev, [key]: true }))
    
    // Simulate loading stages for advanced demo
    if (key === 'stages') {
      const stages = ['Preparing...', 'Processing...', 'Finishing...']
      for (let i = 0; i < stages.length; i++) {
        setLoadingStage(i)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
    
    setLoadingStates(prev => ({ ...prev, [key]: false }))
    setSuccessStates(prev => ({ ...prev, [key]: true }))
    
    setTimeout(() => {
      setSuccessStates(prev => ({ ...prev, [key]: false }))
      setLoadingStage(0)
    }, 1500)
  }

  const handleProgressDemo = async () => {
    setLoadingStates(prev => ({ ...prev, progress: true }))
    
    for (let i = 0; i <= 100; i += 10) {
      setProgress(i)
      await new Promise(resolve => setTimeout(resolve, 200))
    }
    
    setLoadingStates(prev => ({ ...prev, progress: false }))
    setSuccessStates(prev => ({ ...prev, progress: true }))
    
    setTimeout(() => {
      setSuccessStates(prev => ({ ...prev, progress: false }))
      setProgress(0)
    }, 1500)
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-foreground">
          Virtual Try-On Button System
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          A comprehensive button system optimized for iOS Safari, designed specifically 
          for AI-powered virtual try-on applications with touch-first interactions.
        </p>
      </div>

      {/* Button Variants */}
      <ShowcaseSection
        title="Button Variants"
        description="All button variants with consistent hover, active, and focus states"
      >
        <ButtonGrid>
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="tertiary">Tertiary</Button>
          <Button variant="destructive">Destructive</Button>
        </ButtonGrid>
        <ButtonGrid>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="glass">Glass</Button>
          <Button variant="gradient">Gradient</Button>
        </ButtonGrid>
      </ShowcaseSection>

      {/* Button Sizes */}
      <ShowcaseSection
        title="Button Sizes"
        description="Touch-optimized sizes with iOS Safari compliance (minimum 44px touch targets)"
      >
        <div className="flex flex-wrap items-end gap-4">
          <Button size="sm" variant="primary">Small</Button>
          <Button size="md" variant="primary">Medium</Button>
          <Button size="lg" variant="primary">Large</Button>
          <Button size="xl" variant="primary">Extra Large</Button>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="icon-sm" variant="outline" icon={<span>🔍</span>} />
          <Button size="icon-md" variant="outline" icon={<span>⚙️</span>} />
          <Button size="icon-lg" variant="outline" icon={<span>❤️</span>} />
          <Button size="icon-xl" variant="outline" icon={<span>🚀</span>} />
        </div>
      </ShowcaseSection>

      {/* Virtual Try-On Presets */}
      <ShowcaseSection
        title="Virtual Try-On Presets"
        description="Pre-configured buttons for common virtual try-on actions with proper icons and accessibility"
      >
        <ButtonGrid cols={3}>
          <Button tryOnVariant="upload" variant="primary">Upload Photo</Button>
          <Button tryOnVariant="camera" variant="secondary">Take Photo</Button>
          <Button tryOnVariant="import" variant="tertiary">Import Product</Button>
        </ButtonGrid>
        <ButtonGrid cols={3}>
          <Button 
            tryOnVariant="generate" 
            variant="gradient"
            loading={loadingStates.generate}
            success={successStates.generate}
            onClick={() => handleLoadingDemo('generate')}
          >
            {loadingStates.generate ? 'Generating...' : 'Try This On'}
          </Button>
          <Button tryOnVariant="share" variant="outline">Share Result</Button>
          <Button tryOnVariant="save" variant="tertiary">Save to Collection</Button>
        </ButtonGrid>
      </ShowcaseSection>

      {/* Loading States */}
      <ShowcaseSection
        title="Loading States"
        description="Interactive loading demonstrations with spinners and progress indicators"
      >
        <ButtonGrid cols={2}>
          <Button
            variant="primary"
            loading={loadingStates.basic}
            success={successStates.basic}
            onClick={() => handleLoadingDemo('basic')}
          >
            {loadingStates.basic ? 'Loading...' : 'Basic Loading'}
          </Button>
          <Button
            variant="secondary"
            loading={loadingStates.progress}
            success={successStates.progress}
            progress={progress}
            onClick={handleProgressDemo}
          >
            {loadingStates.progress ? `${progress}%` : 'With Progress'}
          </Button>
        </ButtonGrid>
        <ButtonGrid cols={1}>
          <Button
            variant="gradient"
            loading={loadingStates.stages}
            success={successStates.stages}
            loadingStages={['Preparing...', 'Processing...', 'Finishing...']}
            currentStage={loadingStage}
            onClick={() => handleLoadingDemo('stages')}
            fullWidth
          >
            Multi-Stage Loading
          </Button>
        </ButtonGrid>
      </ShowcaseSection>

      {/* Button States */}
      <ShowcaseSection
        title="Button States"
        description="All possible button states including disabled and success states"
      >
        <ButtonGrid>
          <Button variant="primary">Normal</Button>
          <Button variant="primary" disabled>Disabled</Button>
          <Button variant="primary" loading>Loading</Button>
          <Button variant="primary" success>Success</Button>
        </ButtonGrid>
      </ShowcaseSection>

      {/* Icons and Content */}
      <ShowcaseSection
        title="Icons and Content"
        description="Various icon positions and content combinations"
      >
        <ButtonGrid cols={3}>
          <Button variant="primary" icon={<span>📱</span>}>Left Icon</Button>
          <Button variant="secondary" icon={<span>🎯</span>} iconPosition="right">
            Right Icon
          </Button>
          <Button variant="tertiary" icon={<span>⚡</span>}>
            Icon + Long Text Content
          </Button>
        </ButtonGrid>
        <ButtonGrid cols={2}>
          <Button 
            variant="outline" 
            icon={<span>⌘</span>} 
            shortcut="Cmd+K"
          >
            With Shortcut
          </Button>
          <Button 
            variant="glass" 
            icon={<span>💫</span>}
            tooltip="This is a helpful tooltip"
          >
            With Tooltip
          </Button>
        </ButtonGrid>
      </ShowcaseSection>

      {/* Button Groups */}
      <ShowcaseSection
        title="Button Groups"
        description="Grouped buttons for related actions and exclusive selections"
      >
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium mb-2">Basic Group</h4>
            <ButtonGroup>
              <Button variant="outline">Left</Button>
              <Button variant="outline">Center</Button>
              <Button variant="outline">Right</Button>
            </ButtonGroup>
          </div>
          
          <div>
            <h4 className="text-sm font-medium mb-2">Exclusive Selection (Radio)</h4>
            <ButtonGroup 
              exclusive
              value={selectedTab}
              onValueChange={setSelectedTab}
            >
              <ButtonGroupItem value="overview" variant="outline">
                Overview
              </ButtonGroupItem>
              <ButtonGroupItem value="details" variant="outline">
                Details
              </ButtonGroupItem>
              <ButtonGroupItem value="settings" variant="outline">
                Settings
              </ButtonGroupItem>
            </ButtonGroup>
            <p className="text-xs text-muted-foreground mt-2">
              Selected: {selectedTab}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2">Size Selection</h4>
            <ButtonGroup
              exclusive
              value={selectedSize}
              onValueChange={setSelectedSize}
              variant="glass"
            >
              <ButtonGroupItem value="sm" variant="outline">S</ButtonGroupItem>
              <ButtonGroupItem value="md" variant="outline">M</ButtonGroupItem>
              <ButtonGroupItem value="lg" variant="outline">L</ButtonGroupItem>
              <ButtonGroupItem value="xl" variant="outline">XL</ButtonGroupItem>
            </ButtonGroup>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2">Vertical Group</h4>
            <ButtonGroup orientation="vertical">
              <Button variant="outline" icon={<span>🏠</span>}>Home</Button>
              <Button variant="outline" icon={<span>👤</span>}>Profile</Button>
              <Button variant="outline" icon={<span>⚙️</span>}>Settings</Button>
            </ButtonGroup>
          </div>
        </div>
      </ShowcaseSection>

      {/* Special Effects */}
      <ShowcaseSection
        title="Special Effects"
        description="Attention-grabbing animations and effects"
      >
        <ButtonGrid cols={2}>
          <Button variant="primary" pulse>
            Pulsing Button
          </Button>
          <Button variant="secondary" float>
            Floating Button
          </Button>
        </ButtonGrid>
      </ShowcaseSection>

      {/* Full Width Examples */}
      <ShowcaseSection
        title="Full Width & Mobile Optimization"
        description="Responsive buttons optimized for mobile interfaces"
      >
        <div className="space-y-3">
          <Button variant="primary" fullWidth size="lg">
            Primary Call-to-Action
          </Button>
          <Button variant="outline" fullWidth>
            Secondary Action
          </Button>
          <ButtonGroup fullWidth>
            <Button variant="tertiary">Cancel</Button>
            <Button variant="primary">Continue</Button>
          </ButtonGroup>
        </div>
      </ShowcaseSection>

      {/* Technical Information */}
      <ShowcaseSection
        title="Technical Features"
        description="Built-in optimizations and accessibility features"
      >
        <div className="bg-neutral-50 dark:bg-neutral-900 rounded-lg p-4 space-y-2 text-sm">
          <h4 className="font-semibold">iOS Safari Optimizations:</h4>
          <ul className="list-disc list-inside space-y-1 text-muted-foreground">
            <li>Minimum 44px touch targets (WCAG compliance)</li>
            <li>Hardware-accelerated animations (transform3d)</li>
            <li>Haptic feedback integration</li>
            <li>Prevents zoom on focus</li>
            <li>Touch feedback with visual states</li>
          </ul>
          
          <h4 className="font-semibold mt-4">Accessibility Features:</h4>
          <ul className="list-disc list-inside space-y-1 text-muted-foreground">
            <li>ARIA labels and live regions</li>
            <li>Keyboard navigation support</li>
            <li>Screen reader compatibility</li>
            <li>High contrast mode support</li>
            <li>Reduced motion preferences</li>
          </ul>
          
          <h4 className="font-semibold mt-4">Performance:</h4>
          <ul className="list-disc list-inside space-y-1 text-muted-foreground">
            <li>CSS-in-JS with class variance authority</li>
            <li>Tree-shakeable icon imports</li>
            <li>Minimal runtime overhead</li>
            <li>Hardware acceleration for smooth animations</li>
          </ul>
        </div>
      </ShowcaseSection>
    </div>
  )
}

export default ButtonShowcase