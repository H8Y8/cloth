'use client'

/**
 * Card Component Stories & Documentation
 * 
 * This file serves as both documentation and testing for all card variants.
 * It demonstrates real-world usage patterns for the AI Virtual Try-On application.
 */

import { useState, useEffect } from 'react'
import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
  ImageCard,
  ResultCard,
  ProductCard,
  CollectionCard,
  ProcessingCard
} from './Card'
import { Button } from './Button'

// Story decorator component
function StoryDecorator({ 
  title, 
  description, 
  children, 
  controls 
}: { 
  title: string
  description?: string
  children: React.ReactNode
  controls?: React.ReactNode
}) {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h3 className="text-xl font-semibold text-foreground mb-2">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
        {controls && (
          <div className="mt-4 p-4 bg-neutral-50 rounded-lg dark:bg-neutral-800/50">
            <div className="text-sm font-medium text-foreground mb-2">Controls</div>
            {controls}
          </div>
        )}
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  )
}

// Mock data for stories
const MOCK_IMAGES = {
  person: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
  person2: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop',
  product: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
  result: 'https://images.unsplash.com/photo-1494790108755-2616c24d2892?w=400&h=400&fit=crop'
}

// Basic Card Stories
export function BasicCardStories() {
  const [variant, setVariant] = useState<'default' | 'glass' | 'elevated' | 'flat' | 'interactive'>('default')
  const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl' | 'none'>('md')
  const [loading, setLoading] = useState(false)

  return (
    <StoryDecorator
      title="Basic Card Variants"
      description="Foundation card component with different styling variants and interactive states."
      controls={
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Variant:</label>
            <select
              value={variant}
              onChange={(e) => setVariant(e.target.value as any)}
              className="px-2 py-1 border border-border rounded text-sm"
            >
              <option value="default">Default</option>
              <option value="glass">Glass</option>
              <option value="elevated">Elevated</option>
              <option value="flat">Flat</option>
              <option value="interactive">Interactive</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Size:</label>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value as any)}
              className="px-2 py-1 border border-border rounded text-sm"
            >
              <option value="sm">Small</option>
              <option value="md">Medium</option>
              <option value="lg">Large</option>
              <option value="xl">Extra Large</option>
              <option value="none">No Padding</option>
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={loading}
              onChange={(e) => setLoading(e.target.checked)}
            />
            <span className="text-sm">Loading State</span>
          </label>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Basic Card */}
        <Card variant={variant} size={size} loading={loading}>
          <CardHeader title="Basic Card" subtitle="Simple content container" />
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This is a basic card component that can be used to display various types of content.
              It supports different variants, sizes, and states.
            </p>
          </CardContent>
          <CardFooter divided>
            <Button variant="outline" size="sm">Action</Button>
          </CardFooter>
        </Card>

        {/* Card with Badge */}
        <Card variant={variant} size={size} loading={loading}>
          <CardHeader
            title="Card with Badge"
            subtitle="Enhanced header with badge"
            badge={
              <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs font-medium rounded-full">
                New
              </span>
            }
            action={
              <Button variant="ghost" size="icon-sm">
                <span className="text-lg">⋯</span>
              </Button>
            }
          />
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Cards can include badges and action buttons in the header for enhanced functionality.
            </p>
          </CardContent>
        </Card>

        {/* Interactive Card */}
        <Card
          variant="interactive"
          size={size}
          loading={loading}
          onClick={() => alert('Card clicked!')}
          className="cursor-pointer"
        >
          <CardContent className="text-center py-8">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl">🎯</span>
            </div>
            <h3 className="font-semibold mb-2">Interactive Card</h3>
            <p className="text-sm text-muted-foreground">
              Click me to see interaction feedback
            </p>
          </CardContent>
        </Card>
      </div>
    </StoryDecorator>
  )
}

// Image Card Stories
export function ImageCardStories() {
  const [uploadState, setUploadState] = useState<'empty' | 'uploading' | 'uploaded' | 'error'>('empty')
  const [processing, setProcessing] = useState(false)
  const [metadata, setMetadata] = useState({
    size: '2.4 MB',
    dimensions: '1024×1024',
    quality: 'excellent' as const
  })

  const handleUpload = (files: FileList) => {
    setUploadState('uploading')
    setProcessing(true)
    
    // Simulate upload
    setTimeout(() => {
      setUploadState('uploaded')
      setProcessing(false)
    }, 2000)
  }

  const simulateError = () => {
    setUploadState('error')
    setProcessing(false)
  }

  const resetState = () => {
    setUploadState('empty')
    setProcessing(false)
  }

  return (
    <StoryDecorator
      title="Image Card States"
      description="Specialized card for image upload, preview, and processing with different states and metadata display."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={resetState}>Reset</Button>
          <Button size="sm" onClick={() => setUploadState('uploaded')}>Set Uploaded</Button>
          <Button size="sm" onClick={simulateError}>Simulate Error</Button>
          <Button size="sm" onClick={() => setProcessing(!processing)}>
            Toggle Processing
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Empty State */}
        <ImageCard
          onUpload={handleUpload}
          onCamera={() => alert('Camera functionality')}
          className="h-80"
        />

        {/* Uploaded State */}
        <ImageCard
          src={uploadState === 'uploaded' ? MOCK_IMAGES.person : undefined}
          processing={processing}
          onRemove={resetState}
          metadata={uploadState === 'uploaded' ? metadata : undefined}
          className="h-80"
        />

        {/* Error State */}
        <ImageCard
          error={uploadState === 'error' ? "File size too large. Please upload an image under 10MB." : undefined}
          onUpload={handleUpload}
          className="h-80"
        />

        {/* Custom Placeholder */}
        <ImageCard
          placeholder={
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📸</span>
              </div>
              <h3 className="font-semibold text-lg mb-2">Upload Your Photo</h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-xs">
                Take or upload a clear photo of yourself for the best virtual try-on results.
              </p>
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground">
                  ✓ High resolution recommended<br />
                  ✓ Good lighting preferred<br />
                  ✓ Front-facing pose works best
                </div>
              </div>
            </div>
          }
          onUpload={handleUpload}
          className="h-80"
        />
      </div>
    </StoryDecorator>
  )
}

// Result Card Stories
export function ResultCardStories() {
  const [showComparison, setShowComparison] = useState(true)
  const [showMetrics, setShowMetrics] = useState(true)
  const [resultData, setResultData] = useState({
    confidence: 0.94,
    fitScore: 0.87,
    processingTime: 7850,
    cost: 0.152
  })

  return (
    <StoryDecorator
      title="Result Card Variations"
      description="Display virtual try-on results with before/after comparison, quality metrics, and action buttons."
      controls={
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showComparison}
              onChange={(e) => setShowComparison(e.target.checked)}
            />
            <span className="text-sm">Enable Comparison</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showMetrics}
              onChange={(e) => setShowMetrics(e.target.checked)}
            />
            <span className="text-sm">Show Metrics</span>
          </label>
          <div className="flex items-center gap-2">
            <label className="text-sm">Confidence:</label>
            <input
              type="range"
              min="0"
              max="100"
              value={resultData.confidence * 100}
              onChange={(e) => setResultData(prev => ({ 
                ...prev, 
                confidence: parseInt(e.target.value) / 100 
              }))}
              className="w-20"
            />
            <span className="text-sm w-8">{Math.round(resultData.confidence * 100)}%</span>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* High Quality Result */}
        <ResultCard
          beforeImage={MOCK_IMAGES.person}
          afterImage={MOCK_IMAGES.result}
          confidence={resultData.confidence}
          fitScore={resultData.fitScore}
          processingTime={resultData.processingTime}
          cost={resultData.cost}
          enableComparison={showComparison}
          showMetrics={showMetrics}
          onShare={() => alert('Sharing result...')}
          onSave={() => alert('Saving to collection...')}
          onDownload={() => alert('Downloading...')}
          onRetry={() => alert('Retrying...')}
          className="max-w-md"
        />

        {/* Lower Quality Result */}
        <ResultCard
          beforeImage={MOCK_IMAGES.person2}
          afterImage={MOCK_IMAGES.result}
          confidence={0.65}
          fitScore={0.58}
          processingTime={5200}
          cost={0.098}
          enableComparison={showComparison}
          showMetrics={showMetrics}
          onShare={() => alert('Sharing result...')}
          onSave={() => alert('Saving to collection...')}
          onDownload={() => alert('Downloading...')}
          onRetry={() => alert('Retrying...')}
          className="max-w-md"
        />

        {/* Processing State */}
        <ResultCard
          beforeImage={MOCK_IMAGES.person}
          enableComparison={false}
          showMetrics={false}
          className="max-w-md"
        />
      </div>
    </StoryDecorator>
  )
}

// Product Card Stories
export function ProductCardStories() {
  const [favorites, setFavorites] = useState(new Set(['1', '3']))

  const products = [
    {
      id: '1',
      image: MOCK_IMAGES.product,
      name: 'Classic White Button-Down Shirt',
      brand: 'UNIQLO',
      price: '$29.90',
      originalPrice: '$39.90',
      rating: 4.5,
      reviewCount: 1247,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      color: 'White',
      onSale: true,
      inStock: true,
      url: 'https://uniqlo.com/example'
    },
    {
      id: '2',
      image: MOCK_IMAGES.product,
      name: 'Vintage Denim Jacket',
      brand: "LEVI'S",
      price: '$98.00',
      rating: 4.8,
      reviewCount: 892,
      sizes: ['S', 'M', 'L'],
      color: 'Indigo Blue',
      inStock: true,
      url: 'https://levi.com/example'
    },
    {
      id: '3',
      name: 'Cozy Knit Sweater',
      brand: 'H&M',
      price: '$34.99',
      rating: 4.2,
      reviewCount: 456,
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      color: 'Cream',
      inStock: false
    },
    {
      id: '4',
      name: 'Import from URL',
      brand: 'Any Store'
    }
  ]

  const toggleFavorite = (id: string) => {
    const newFavorites = new Set(favorites)
    if (newFavorites.has(id)) {
      newFavorites.delete(id)
    } else {
      newFavorites.add(id)
    }
    setFavorites(newFavorites)
  }

  return (
    <StoryDecorator
      title="Product Card Variations"
      description="Product cards with auto-parsed information, favorites, ratings, and different states."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            {...product}
            isFavorited={favorites.has(product.id)}
            onToggleFavorite={() => toggleFavorite(product.id)}
            onTryOn={product.image ? () => alert(`Trying on ${product.name}...`) : undefined}
            onImport={!product.image ? () => alert('Opening URL import...') : undefined}
            className="max-w-sm"
          />
        ))}
      </div>
    </StoryDecorator>
  )
}

// Collection Card Stories  
export function CollectionCardStories() {
  const collections = [
    {
      id: '1',
      name: 'Summer Essentials',
      description: 'Light and breezy outfits for warm weather adventures and beach days',
      previewImages: [
        MOCK_IMAGES.person,
        MOCK_IMAGES.person2,
        MOCK_IMAGES.product,
        MOCK_IMAGES.result
      ],
      itemCount: 12,
      lastUpdated: new Date('2024-03-15'),
      isPublic: true
    },
    {
      id: '2',
      name: 'Work Wardrobe',
      description: 'Professional looks for the modern workplace',
      previewImages: [MOCK_IMAGES.person, MOCK_IMAGES.person2],
      itemCount: 8,
      lastUpdated: new Date('2024-03-10'),
      isPublic: false
    },
    {
      id: '3',
      name: 'Weekend Vibes',
      description: 'Casual and comfortable outfits for relaxing days',
      previewImages: [MOCK_IMAGES.product],
      itemCount: 5,
      lastUpdated: new Date('2024-03-08'),
      isPublic: true
    },
    {
      id: '4',
      name: 'Empty Collection',
      description: 'Start adding your favorite try-on results here',
      previewImages: [],
      itemCount: 0,
      lastUpdated: new Date('2024-03-01'),
      isPublic: false
    }
  ]

  return (
    <StoryDecorator
      title="Collection Card Variations"
      description="Collection cards for organizing saved try-on results with preview grids and metadata."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {collections.map((collection) => (
          <CollectionCard
            key={collection.id}
            {...collection}
            onView={() => alert(`Viewing: ${collection.name}`)}
            onShare={() => alert(`Sharing: ${collection.name}`)}
            onEdit={() => alert(`Editing: ${collection.name}`)}
            onDelete={() => alert(`Deleting: ${collection.name}`)}
            className="max-w-sm"
          />
        ))}
      </div>
    </StoryDecorator>
  )
}

// Processing Card Stories
export function ProcessingCardStories() {
  const [currentStepIndex, setCurrentStepIndex] = useState(2)
  const [showDetails, setShowDetails] = useState(true)

  const steps = [
    'Uploading image',
    'Analyzing photo', 
    'Detecting pose',
    'Generating try-on',
    'Enhancing result',
    'Finalizing output'
  ] as const

  const progress = Math.round((currentStepIndex / (steps.length - 1)) * 100)
  const estimatedTime = (steps.length - currentStepIndex) * 2000

  return (
    <StoryDecorator
      title="Processing Card States"
      description="Processing cards with live progress tracking, step indicators, and estimated completion times."
      controls={
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm">Step:</label>
            <select
              value={currentStepIndex}
              onChange={(e) => setCurrentStepIndex(parseInt(e.target.value))}
              className="px-2 py-1 border border-border rounded text-sm"
            >
              {steps.map((step, index) => (
                <option key={index} value={index}>{step}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showDetails}
              onChange={(e) => setShowDetails(e.target.checked)}
            />
            <span className="text-sm">Show Detailed Steps</span>
          </label>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Detailed Processing Card */}
        <ProcessingCard
          currentStep={steps[currentStepIndex]}
          steps={steps}
          progress={progress}
          estimatedTime={estimatedTime}
          message="Processing your virtual try-on..."
          showDetails={showDetails}
          onCancel={() => alert('Cancelling process...')}
          className="max-w-md"
        />

        {/* Simple Processing Card */}
        <ProcessingCard
          currentStep="Generating try-on"
          steps={steps}
          progress={75}
          estimatedTime={4500}
          showDetails={false}
          className="max-w-md"
        />

        {/* Early Stage */}
        <ProcessingCard
          currentStep="Uploading image"
          steps={steps}
          progress={15}
          estimatedTime={12000}
          message="Preparing your photo..."
          showDetails={showDetails}
          className="max-w-md"
        />

        {/* Final Stage */}
        <ProcessingCard
          currentStep="Finalizing output"
          steps={steps}
          progress={95}
          estimatedTime={1000}
          message="Almost done!"
          showDetails={showDetails}
          className="max-w-md"
        />
      </div>
    </StoryDecorator>
  )
}

// Responsive & Accessibility Demo
export function ResponsiveAccessibilityStories() {
  return (
    <StoryDecorator
      title="Responsive & Accessibility Features"
      description="Demonstration of responsive behavior, accessibility compliance, and performance optimizations."
    >
      <div className="space-y-8">
        {/* Responsive Grid */}
        <div>
          <h4 className="text-lg font-semibold mb-4">Responsive Grid Behavior</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} variant="glass" className="aspect-square">
                <CardContent className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-8 h-8 bg-primary-100 rounded-full mx-auto mb-2" />
                    <p className="text-sm">Card {i + 1}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Accessibility Features */}
        <div>
          <h4 className="text-lg font-semibold mb-4">Accessibility Features</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card 
              variant="interactive" 
              onClick={() => alert('Accessible card clicked!')}
              className="focus:ring-4 focus:ring-primary-200"
              tabIndex={0}
              role="button"
              aria-label="Interactive accessible card"
            >
              <CardContent className="text-center py-6">
                <h3 className="font-semibold mb-2">Keyboard Navigation</h3>
                <p className="text-sm text-muted-foreground">
                  Tab to focus, Enter/Space to activate
                </p>
              </CardContent>
            </Card>

            <Card variant="glass">
              <CardContent className="text-center py-6">
                <h3 className="font-semibold mb-2">Screen Reader Support</h3>
                <p className="text-sm text-muted-foreground">
                  Semantic HTML with proper ARIA labels
                </p>
              </CardContent>
            </Card>

            <Card variant="elevated">
              <CardContent className="text-center py-6">
                <h3 className="font-semibold mb-2">High Contrast Mode</h3>
                <p className="text-sm text-muted-foreground">
                  WCAG 2.2 AA compliant color ratios
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Performance Features */}
        <div>
          <h4 className="text-lg font-semibold mb-4">Performance Optimizations</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <Card
                key={i}
                variant="glass"
                loading={i % 4 === 0}
                className="aspect-square"
              >
                <CardContent className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-6 h-6 bg-primary-100 rounded-full mx-auto mb-1" />
                    <p className="text-xs">Card {i + 1}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Cards include: Hardware acceleration, lazy loading, reduced motion support, 
            and touch-optimized interactions for iOS Safari.
          </p>
        </div>
      </div>
    </StoryDecorator>
  )
}

// Main Stories Component
export default function CardStories() {
  const [activeStory, setActiveStory] = useState('basic')

  const stories = [
    { id: 'basic', title: 'Basic Cards', component: BasicCardStories },
    { id: 'image', title: 'Image Cards', component: ImageCardStories },
    { id: 'result', title: 'Result Cards', component: ResultCardStories },
    { id: 'product', title: 'Product Cards', component: ProductCardStories },
    { id: 'collection', title: 'Collection Cards', component: CollectionCardStories },
    { id: 'processing', title: 'Processing Cards', component: ProcessingCardStories },
    { id: 'responsive', title: 'Responsive & A11y', component: ResponsiveAccessibilityStories }
  ]

  const ActiveComponent = stories.find(s => s.id === activeStory)?.component || BasicCardStories

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-surface/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Card Component Library</h1>
              <p className="text-sm text-muted-foreground">
                Virtual Try-On Application Card System
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar Navigation */}
        <div className="w-64 border-r border-border bg-surface/50 min-h-screen p-4">
          <nav className="space-y-2">
            {stories.map((story) => (
              <button
                key={story.id}
                onClick={() => setActiveStory(story.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeStory === story.id
                    ? 'bg-primary-100 text-primary-900 font-medium dark:bg-primary-900 dark:text-primary-100'
                    : 'text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {story.title}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8">
          <ActiveComponent />
        </div>
      </div>
    </div>
  )
}