'use client'

import { useState } from 'react'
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

/**
 * Comprehensive Card Examples for Virtual Try-On Application
 * 
 * This file demonstrates all card variants and their usage patterns
 * across different scenarios in the AI Virtual Try-On experience.
 */

// Example: Basic Card Variants
export function BasicCardExamples() {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4">Basic Card Variants</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Default Card */}
          <Card variant="default">
            <CardHeader title="Default Card" subtitle="Standard card with subtle shadow" />
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Perfect for general content and information display.
              </p>
            </CardContent>
          </Card>

          {/* Glass Card */}
          <Card variant="glass">
            <CardHeader title="Glass Card" subtitle="Glassmorphism with backdrop blur" />
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Premium feel with translucent background and blur effects.
              </p>
            </CardContent>
          </Card>

          {/* Interactive Card */}
          <Card variant="interactive" onClick={() => alert('Card clicked!')}>
            <CardHeader title="Interactive Card" subtitle="Clickable with hover effects" />
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Provides visual feedback and smooth transitions.
              </p>
            </CardContent>
          </Card>

          {/* Elevated Card */}
          <Card variant="elevated" hoverable>
            <CardHeader title="Elevated Card" subtitle="Enhanced shadow with hover lift" />
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Great for highlighting important content.
              </p>
            </CardContent>
          </Card>

          {/* Success State Card */}
          <Card variant="success">
            <CardHeader title="Success Card" subtitle="Positive feedback and confirmations" />
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Used for successful operations and positive states.
              </p>
            </CardContent>
          </Card>

          {/* Error State Card */}
          <Card variant="error">
            <CardHeader title="Error Card" subtitle="Error messages and warnings" />
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Clear indication of errors with appropriate styling.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}

// Example: Image Card States
export function ImageCardExamples() {
  const [uploadedImage, setUploadedImage] = useState<string>()
  const [hasError, setHasError] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const handleFileUpload = (files: FileList) => {
    const file = files[0]
    if (file) {
      setHasError(false)
      setIsProcessing(true)
      
      // Simulate processing
      setTimeout(() => {
        setIsProcessing(false)
        const reader = new FileReader()
        reader.onload = (e) => {
          setUploadedImage(e.target?.result as string)
        }
        reader.readAsDataURL(file)
      }, 2000)
    }
  }

  const handleError = () => {
    setHasError(true)
    setUploadedImage(undefined)
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4">Image Card States</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Empty Upload State */}
          <ImageCard
            onUpload={handleFileUpload}
            onCamera={() => alert('Camera functionality would open here')}
            className="h-96"
          />

          {/* Uploaded Image State */}
          <ImageCard
            src={uploadedImage}
            processing={isProcessing}
            onRemove={() => setUploadedImage(undefined)}
            metadata={{
              size: '2.4 MB',
              dimensions: '1024×1024',
              quality: 'excellent'
            }}
            className="h-96"
          />

          {/* Error State */}
          <ImageCard
            error="File size too large. Please upload an image under 10MB."
            onUpload={handleFileUpload}
            className="h-96"
          />

          {/* Custom Placeholder */}
          <ImageCard
            placeholder={
              <div className="text-center">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📸</span>
                </div>
                <h3 className="font-medium mb-2">Upload Your Photo</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Take or upload a clear photo of yourself for the best try-on results.
                </p>
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </div>
            }
            onUpload={handleFileUpload}
            className="h-96"
          />
        </div>

        <div className="flex gap-2 mt-4">
          <Button onClick={() => setHasError(false)} size="sm">
            Clear Error
          </Button>
          <Button onClick={handleError} variant="outline" size="sm">
            Simulate Error
          </Button>
        </div>
      </section>
    </div>
  )
}

// Example: Result Card with Comparison
export function ResultCardExamples() {
  const [showMetrics, setShowMetrics] = useState(true)
  const [enableComparison, setEnableComparison] = useState(true)

  const mockResults = [
    {
      beforeImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop',
      afterImage: 'https://images.unsplash.com/photo-1494790108755-2616c24d2892?w=400&h=400&fit=crop',
      confidence: 0.94,
      fitScore: 0.87,
      processingTime: 7850,
      cost: 0.152
    },
    {
      beforeImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
      afterImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop',
      confidence: 0.78,
      fitScore: 0.65,
      processingTime: 6200,
      cost: 0.128
    }
  ]

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4">Result Card Examples</h2>
        
        <div className="flex gap-4 mb-6">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showMetrics}
              onChange={(e) => setShowMetrics(e.target.checked)}
              className="rounded"
            />
            Show Quality Metrics
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={enableComparison}
              onChange={(e) => setEnableComparison(e.target.checked)}
              className="rounded"
            />
            Enable Comparison
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mockResults.map((result, index) => (
            <ResultCard
              key={index}
              {...result}
              showMetrics={showMetrics}
              enableComparison={enableComparison}
              onShare={() => alert('Sharing result...')}
              onSave={() => alert('Saving to collection...')}
              onDownload={() => alert('Downloading result...')}
              onRetry={() => alert('Retrying with different settings...')}
              className="max-w-md"
            />
          ))}
        </div>
      </section>
    </div>
  )
}

// Example: Product Cards
export function ProductCardExamples() {
  const [favorites, setFavorites] = useState<Set<string>>(new Set())

  const mockProducts = [
    {
      id: '1',
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
      name: 'Classic White Button-Down Shirt',
      brand: 'UNIQLO',
      price: '$29.90',
      originalPrice: '$39.90',
      rating: 4.5,
      reviewCount: 1247,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      color: 'White',
      onSale: true,
      url: 'https://uniqlo.com/example'
    },
    {
      id: '2',
      image: 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400&h=400&fit=crop',
      name: 'Vintage Denim Jacket',
      brand: 'LEVI\'S',
      price: '$98.00',
      rating: 4.8,
      reviewCount: 892,
      sizes: ['S', 'M', 'L'],
      color: 'Indigo Blue',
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
    }
  ]

  const toggleFavorite = (productId: string, isFavorite: boolean) => {
    const newFavorites = new Set(favorites)
    if (isFavorite) {
      newFavorites.add(productId)
    } else {
      newFavorites.delete(productId)
    }
    setFavorites(newFavorites)
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4">Product Card Examples</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockProducts.map((product) => (
            <ProductCard
              key={product.id}
              {...product}
              isFavorited={favorites.has(product.id)}
              onToggleFavorite={(isFavorite) => toggleFavorite(product.id, isFavorite)}
              onTryOn={() => alert(`Trying on ${product.name}...`)}
              className="max-w-sm"
            />
          ))}

          {/* URL Import Card */}
          <ProductCard
            name="Import from URL"
            onImport={() => alert('Opening URL import dialog...')}
            className="max-w-sm"
          />
        </div>
      </section>
    </div>
  )
}

// Example: Collection Cards
export function CollectionCardExamples() {
  const mockCollections = [
    {
      id: '1',
      name: 'Summer Essentials',
      description: 'Light and breezy outfits for warm weather adventures',
      previewImages: [
        'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=200&h=200&fit=crop',
        'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=200&h=200&fit=crop',
        'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=200&h=200&fit=crop',
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=200&h=200&fit=crop'
      ],
      itemCount: 12,
      lastUpdated: new Date('2024-03-15'),
      isPublic: true
    },
    {
      id: '2',
      name: 'Work Wardrobe',
      description: 'Professional looks for the modern workplace',
      previewImages: [
        'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=200&h=200&fit=crop',
        'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=200&h=200&fit=crop'
      ],
      itemCount: 8,
      lastUpdated: new Date('2024-03-10'),
      isPublic: false
    },
    {
      id: '3',
      name: 'Weekend Vibes',
      description: 'Casual and comfortable outfits for relaxing days',
      previewImages: [
        'https://images.unsplash.com/photo-1506629905107-d7222cc14b4e?w=200&h=200&fit=crop'
      ],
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
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4">Collection Card Examples</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockCollections.map((collection) => (
            <CollectionCard
              key={collection.id}
              {...collection}
              onView={() => alert(`Viewing collection: ${collection.name}`)}
              onShare={() => alert(`Sharing collection: ${collection.name}`)}
              onEdit={() => alert(`Editing collection: ${collection.name}`)}
              onDelete={() => alert(`Deleting collection: ${collection.name}`)}
              className="max-w-sm"
            />
          ))}
        </div>
      </section>
    </div>
  )
}

// Example: Processing Card States
export function ProcessingCardExamples() {
  const [currentStep, setCurrentStep] = useState('Uploading image')
  const [progress, setProgress] = useState(25)
  const [showDetails, setShowDetails] = useState(true)

  const processingSteps = [
    'Uploading image',
    'Analyzing photo',
    'Detecting pose',
    'Generating try-on',
    'Enhancing result',
    'Finalizing output'
  ] as const

  const simulateProgress = () => {
    const currentIndex = processingSteps.indexOf(currentStep)
    if (currentIndex < processingSteps.length - 1) {
      setCurrentStep(processingSteps[currentIndex + 1])
      setProgress(((currentIndex + 1) / (processingSteps.length - 1)) * 100)
    }
  }

  const resetProgress = () => {
    setCurrentStep('Uploading image')
    setProgress(25)
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4">Processing Card Examples</h2>
        
        <div className="flex gap-4 mb-6">
          <Button onClick={simulateProgress} size="sm">
            Next Step
          </Button>
          <Button onClick={resetProgress} variant="outline" size="sm">
            Reset
          </Button>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showDetails}
              onChange={(e) => setShowDetails(e.target.checked)}
              className="rounded"
            />
            Show Detailed Steps
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ProcessingCard
            currentStep={currentStep}
            steps={processingSteps}
            progress={progress}
            estimatedTime={12000}
            message="Processing your virtual try-on..."
            onCancel={() => alert('Cancelling process...')}
            showDetails={showDetails}
            className="max-w-md"
          />

          <ProcessingCard
            currentStep="Generating try-on"
            steps={processingSteps}
            progress={75}
            estimatedTime={4500}
            showDetails={false}
            className="max-w-md"
          />
        </div>
      </section>
    </div>
  )
}

// Complete Demo Component
export function CardExamplesDemo() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-foreground mb-4">
          Virtual Try-On Card Components
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Comprehensive card system designed for AI-powered virtual clothing try-on experiences.
          Features glassmorphism styling, iOS-optimized interactions, and accessibility compliance.
        </p>
      </div>

      <BasicCardExamples />
      <ImageCardExamples />
      <ResultCardExamples />
      <ProductCardExamples />
      <CollectionCardExamples />
      <ProcessingCardExamples />

      {/* Performance Demo */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Performance Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card
              key={i}
              variant="glass"
              hoverable
              loading={i % 3 === 0}
              className="h-32"
            >
              <CardContent className="flex items-center justify-center">
                <div className="text-center">
                  <div className="w-8 h-8 bg-primary-100 rounded-full mx-auto mb-2" />
                  <p className="text-sm">Card {i + 1}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Cards support lazy loading, hardware acceleration, and reduced motion preferences.
        </p>
      </section>

      {/* Accessibility Demo */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Accessibility Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card variant="interactive" className="focus:ring-2 focus:ring-primary-500">
            <CardContent className="text-center py-8">
              <h3 className="font-semibold mb-2">Keyboard Navigation</h3>
              <p className="text-sm text-muted-foreground">
                Full keyboard support with focus indicators
              </p>
            </CardContent>
          </Card>
          
          <Card variant="glass">
            <CardContent className="text-center py-8">
              <h3 className="font-semibold mb-2">Screen Reader Friendly</h3>
              <p className="text-sm text-muted-foreground">
                Semantic markup with ARIA labels
              </p>
            </CardContent>
          </Card>
          
          <Card variant="elevated">
            <CardContent className="text-center py-8">
              <h3 className="font-semibold mb-2">High Contrast</h3>
              <p className="text-sm text-muted-foreground">
                WCAG 2.2 AA compliant color ratios
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}

export default CardExamplesDemo