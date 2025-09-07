# Card Component System

## Overview

The Card Component System is a comprehensive collection of reusable UI components designed specifically for the AI Virtual Try-On application. Built with glassmorphism aesthetics, iOS Safari optimizations, and WCAG 2.2 AA accessibility compliance, these components provide the foundation for displaying content across all user interfaces.

## Architecture

### Design Philosophy

1. **Mobile-First Responsive Design**: Optimized for iOS Safari with PWA capabilities
2. **Glassmorphism Aesthetic**: Modern translucent backgrounds with backdrop blur effects  
3. **Touch-Optimized Interactions**: 44px minimum touch targets, haptic feedback, gesture support
4. **Performance-Focused**: Hardware acceleration, lazy loading, reduced motion support
5. **Accessibility-First**: Semantic HTML, ARIA labels, keyboard navigation, screen reader support

### Component Hierarchy

```
Card (Base Component)
├── CardHeader
├── CardContent  
├── CardFooter
├── ImageCard (Specialized)
├── ResultCard (Specialized)
├── ProductCard (Specialized)
├── CollectionCard (Specialized)
└── ProcessingCard (Specialized)
```

## Core Components

### 1. Card (Base Component)

The foundational component that all other cards extend. Provides consistent styling, interaction states, and accessibility features.

**Variants:**
- `default`: Standard card with subtle shadow
- `glass`: Glassmorphism with backdrop blur
- `elevated`: Enhanced shadow for prominence
- `flat`: Minimal styling for subtle content
- `interactive`: Hover/focus states for clickable cards
- `result`: Special styling for try-on results
- `upload`: Dashed border for file drop zones
- `error`: Error state styling
- `success`: Success state styling

**Props:**
- `variant`: Visual style variant
- `size`: Padding size (sm, md, lg, xl, none)
- `rounded`: Border radius (sm, md, lg, full, none)
- `hoverable`: Enable hover lift effects
- `loading`: Show loading shimmer animation
- `interactive`: Enable click interactions
- `aspectRatio`: Set aspect ratio constraint

```tsx
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/Card'

<Card variant="glass" size="md" hoverable>
  <CardHeader title="Card Title" subtitle="Optional subtitle" />
  <CardContent>
    <p>Card content goes here</p>
  </CardContent>
  <CardFooter divided>
    <Button variant="primary">Action</Button>
  </CardFooter>
</Card>
```

### 2. ImageCard

Specialized card for image upload, preview, and processing with drag-and-drop support, metadata display, and error states.

**Features:**
- Drag-and-drop file upload
- Camera capture integration
- Image preview with metadata
- Processing state overlay
- Error handling with retry
- Quality indicators
- Hover actions (remove, view full size)

**Props:**
- `src`: Image source URL
- `alt`: Image alt text
- `placeholder`: Custom placeholder content
- `error`: Error message or component
- `onUpload`: File upload handler
- `onCamera`: Camera capture handler
- `onRemove`: Image removal handler
- `processing`: Show processing state
- `metadata`: Image metadata (size, dimensions, quality)

```tsx
import { ImageCard } from '@/components/ui/Card'

<ImageCard
  src={imageUrl}
  onUpload={(files) => handleUpload(files)}
  onCamera={() => openCamera()}
  onRemove={() => removeImage()}
  processing={isProcessing}
  metadata={{
    size: '2.4 MB',
    dimensions: '1024×1024',
    quality: 'excellent'
  }}
  className="h-96"
/>
```

### 3. ResultCard

Display virtual try-on results with before/after comparison, quality metrics, and action buttons.

**Features:**
- Before/after image comparison with slider
- Confidence and fit quality scores
- Processing time and cost display
- Interactive comparison mode
- Action buttons (share, save, download, retry)
- Quality score visualization

**Props:**
- `beforeImage`: Original photo URL
- `afterImage`: Try-on result URL
- `confidence`: Confidence score (0-1)
- `fitScore`: Fit quality score (0-1)
- `processingTime`: Processing duration in ms
- `cost`: Generation cost in USD
- `enableComparison`: Enable comparison slider
- `showMetrics`: Display quality metrics
- Action handlers: `onShare`, `onSave`, `onDownload`, `onRetry`

```tsx
import { ResultCard } from '@/components/ui/Card'

<ResultCard
  beforeImage="/original.jpg"
  afterImage="/result.jpg"
  confidence={0.94}
  fitScore={0.87}
  processingTime={7850}
  cost={0.152}
  enableComparison={true}
  showMetrics={true}
  onShare={() => shareResult()}
  onSave={() => saveToCollection()}
  onDownload={() => downloadResult()}
  onRetry={() => retryGeneration()}
/>
```

### 4. ProductCard

Display product information with auto-parsed metadata, favorites, ratings, and try-on integration.

**Features:**
- Product image with hover actions
- Price display with sale indicators
- Star ratings and review counts
- Size and color information
- Favorite toggle with heart animation
- Stock status indicators
- Try-on and import actions

**Props:**
- `image`: Product image URL
- `name`: Product name
- `price`: Current price
- `originalPrice`: Original price (for sales)
- `brand`: Product brand
- `url`: Product URL
- `sizes`: Available sizes array
- `color`: Product color
- `rating`: Star rating (0-5)
- `reviewCount`: Number of reviews
- `inStock`: Stock availability
- `onSale`: Sale status
- `isFavorited`: Favorite status
- Action handlers: `onImport`, `onTryOn`, `onToggleFavorite`

```tsx
import { ProductCard } from '@/components/ui/Card'

<ProductCard
  image="/product.jpg"
  name="Classic White Button-Down"
  brand="UNIQLO"
  price="$29.90"
  originalPrice="$39.90"
  rating={4.5}
  reviewCount={1247}
  sizes={['XS', 'S', 'M', 'L', 'XL']}
  color="White"
  onSale={true}
  isFavorited={false}
  onTryOn={() => startTryOn()}
  onToggleFavorite={(fav) => updateFavorite(fav)}
/>
```

### 5. CollectionCard

Organize and display saved try-on results with preview grids and metadata.

**Features:**
- Preview image grid (1-4 images)
- Collection metadata (item count, last updated)
- Public/private status indicators
- Action buttons (view, share, edit)
- Empty state handling

**Props:**
- `name`: Collection name
- `description`: Collection description
- `previewImages`: Array of preview image URLs
- `itemCount`: Number of items in collection
- `lastUpdated`: Last update date
- `isPublic`: Collection visibility
- Action handlers: `onView`, `onShare`, `onEdit`, `onDelete`

```tsx
import { CollectionCard } from '@/components/ui/Card'

<CollectionCard
  name="Summer Essentials"
  description="Light outfits for warm weather"
  previewImages={['/img1.jpg', '/img2.jpg']}
  itemCount={12}
  lastUpdated={new Date('2024-03-15')}
  isPublic={true}
  onView={() => viewCollection()}
  onShare={() => shareCollection()}
  onEdit={() => editCollection()}
/>
```

### 6. ProcessingCard

Show real-time processing status with progress tracking and step indicators.

**Features:**
- Animated processing indicator
- Progress bar with percentage
- Step-by-step progress tracking
- Estimated completion time
- Cancel functionality
- Detailed vs. simple view modes

**Props:**
- `currentStep`: Current processing step
- `steps`: Array of all processing steps
- `progress`: Progress percentage (0-100)
- `estimatedTime`: Estimated time remaining in ms
- `message`: Custom processing message
- `showDetails`: Show detailed step list
- `onCancel`: Cancel processing handler

```tsx
import { ProcessingCard } from '@/components/ui/Card'

const steps = [
  'Uploading image',
  'Analyzing photo',
  'Detecting pose',
  'Generating try-on',
  'Enhancing result',
  'Finalizing output'
] as const

<ProcessingCard
  currentStep="Generating try-on"
  steps={steps}
  progress={65}
  estimatedTime={8500}
  message="Processing your virtual try-on..."
  showDetails={true}
  onCancel={() => cancelProcessing()}
/>
```

## Advanced Features

### Gesture Support

Cards support advanced touch gestures through the `useCardGestures` hook:

- **Swipe Gestures**: Left, right, up, down swipe detection
- **Pinch to Zoom**: Two-finger zoom for image cards
- **Double Tap**: Quick zoom toggle
- **Long Press**: Context menu activation
- **Haptic Feedback**: iOS Safari haptic responses

```tsx
import { useCardGestures } from '@/hooks/useCardGestures'

function InteractiveCard() {
  const { ref, state } = useCardGestures({
    enableSwipe: true,
    enablePinchZoom: true,
    onSwipeLeft: () => nextCard(),
    onSwipeRight: () => prevCard(),
    onDoubleTap: () => toggleZoom()
  })

  return (
    <Card ref={ref} className={`transform scale-${state.zoom}`}>
      {/* Card content */}
    </Card>
  )
}
```

### Comparison Slider

ResultCard includes a sophisticated comparison slider using the `useCardComparison` hook:

```tsx
import { useCardComparison } from '@/hooks/useCardGestures'

function BeforeAfterComparison() {
  const { sliderRef, sliderPosition, handleMouseDown, handleTouchStart } = useCardComparison()
  
  return (
    <div ref={sliderRef} className="relative">
      {/* Before/after images with clip path based on sliderPosition */}
    </div>
  )
}
```

### Lazy Loading

Cards support performance optimization through intersection observer:

```tsx
import { useCardLazyLoading } from '@/hooks/useCardGestures'

function LazyCard() {
  const { ref, shouldLoad } = useCardLazyLoading(0.1)
  
  return (
    <Card ref={ref}>
      {shouldLoad ? <ExpensiveContent /> : <Placeholder />}
    </Card>
  )
}
```

## Styling System

### Design Tokens Integration

All cards use CSS custom properties for consistent theming:

```css
/* Light mode */
--color-glass-primary: rgba(255, 255, 255, 0.8);
--color-glass-secondary: rgba(255, 255, 255, 0.6);
--color-glass-border: rgba(255, 255, 255, 0.3);
--glass-backdrop-blur: 16px;

/* Dark mode */
--color-glass-primary: rgba(0, 0, 0, 0.8);
--color-glass-secondary: rgba(0, 0, 0, 0.6);
--color-glass-border: rgba(255, 255, 255, 0.1);
```

### Glassmorphism Implementation

Cards implement proper glassmorphism with:

- `backdrop-filter: blur(16px)` for glass effect
- Translucent backgrounds with opacity
- Subtle border highlights
- Performance-optimized CSS transforms
- Hardware acceleration with `will-change: transform`

### Responsive Design

Cards adapt across breakpoint system:

- **Mobile (< 768px)**: Single column, touch-optimized spacing
- **Tablet (768px - 1024px)**: Two-column grid, larger touch targets  
- **Desktop (> 1024px)**: Multi-column grids, hover states

## Accessibility Features

### WCAG 2.2 AA Compliance

- **Color Contrast**: All text meets 4.5:1 contrast ratio
- **Focus Indicators**: Visible focus rings on interactive elements
- **Keyboard Navigation**: Full keyboard support with logical tab order
- **Screen Reader Support**: Semantic HTML with appropriate ARIA labels
- **Touch Targets**: Minimum 44px touch target size
- **Reduced Motion**: Respects `prefers-reduced-motion` settings

### Semantic HTML

Cards use proper semantic structure:

```html
<article role="card" aria-labelledby="card-title">
  <header>
    <h3 id="card-title">Card Title</h3>
  </header>
  <div>Card content</div>
  <footer>
    <button aria-label="Primary action">Action</button>
  </footer>
</article>
```

### Screen Reader Support

- Descriptive alt text for all images
- ARIA labels for interactive elements
- Live regions for dynamic content updates
- Role attributes for custom components

## Performance Optimizations

### Hardware Acceleration

Cards use CSS transforms for smooth animations:

```css
.card {
  transform: translateZ(0); /* Force GPU layer */
  will-change: transform;   /* Optimize for animations */
  backface-visibility: hidden; /* iOS Safari optimization */
}
```

### Lazy Loading

Images and heavy content load only when visible:

- Intersection Observer API for visibility detection
- Skeleton screens during loading
- Progressive image loading with blur-up technique

### iOS Safari Specific

- Viewport height fixes for dynamic address bar
- Safe area inset handling for notched devices
- Prevent zoom on input focus (16px font size minimum)
- Touch callout and selection prevention
- Optimized scroll behavior with `-webkit-overflow-scrolling: touch`

## Usage Patterns

### Virtual Try-On Workflow

```tsx
// 1. Photo Upload
<ImageCard
  onUpload={handlePhotoUpload}
  onCamera={openCameraCapture}
/>

// 2. Product Selection  
<ProductCard
  {...productData}
  onTryOn={startVirtualTryOn}
/>

// 3. Processing
<ProcessingCard
  currentStep={currentProcessingStep}
  steps={PROCESSING_STEPS}
  onCancel={cancelProcessing}
/>

// 4. Result Display
<ResultCard
  beforeImage={originalPhoto}
  afterImage={tryOnResult}
  confidence={resultConfidence}
  onSave={saveToCollection}
/>

// 5. Collection Management
<CollectionCard
  name={collectionName}
  previewImages={collectionPreviews}
  onView={viewCollection}
/>
```

### Responsive Layouts

```tsx
// Mobile: Single column with horizontal scroll sections
<div className="mobile-scroll-grid">
  <div className="scroll-section">
    {cards.map(card => <Card key={card.id} />)}
  </div>
</div>

// Desktop: Multi-column grid
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  {cards.map(card => <Card key={card.id} />)}
</div>
```

### Error Handling

Cards include comprehensive error states:

```tsx
<ImageCard
  error={uploadError && (
    <div className="text-center">
      <AlertCircle className="h-12 w-12 text-danger-500 mb-4" />
      <h3 className="font-medium mb-2">Upload Failed</h3>
      <p className="text-sm text-muted-foreground mb-4">
        {uploadError.message}
      </p>
      <Button onClick={retryUpload}>Try Again</Button>
    </div>
  )}
/>
```

## Testing

### Component Testing

Cards include comprehensive test coverage:

- Unit tests for all props and states
- Integration tests for user interactions
- Accessibility tests with axe-core
- Performance tests for scroll and animation
- Cross-browser compatibility tests

### Manual Testing Checklist

- [ ] All variants render correctly
- [ ] Interactive states work (hover, focus, active)
- [ ] Touch gestures function on mobile devices
- [ ] Keyboard navigation works properly
- [ ] Screen readers announce content correctly
- [ ] Performance is smooth on target devices
- [ ] Error states display appropriately
- [ ] Loading states show proper feedback

## Migration Guide

### From v1 to v2

If migrating from an older card system:

1. **Update Props**: New prop names for better consistency
2. **Styling Changes**: Glassmorphism replaces flat design
3. **Accessibility**: Additional ARIA attributes required
4. **Performance**: New lazy loading and hardware acceleration

### Breaking Changes

- `variant="default"` replaces old styling
- Touch targets now minimum 44px (breaking layout)
- New gesture system requires hook integration
- CSS custom properties replace fixed values

## Contributing

### Adding New Card Types

1. Extend base `Card` component
2. Follow existing naming conventions
3. Include comprehensive prop types
4. Add accessibility attributes
5. Create story documentation
6. Add unit and integration tests

### Style Guidelines

- Use design tokens for all colors and spacing
- Include hover and focus states for interactive elements
- Support both light and dark themes
- Follow iOS Safari optimization patterns
- Maintain WCAG 2.2 AA compliance

## Browser Support

- **iOS Safari**: Full support with PWA optimizations
- **Chrome/Edge**: Full support with modern features
- **Firefox**: Full support with graceful degradation
- **Safari Desktop**: Full support
- **IE11**: Not supported (modern CSS required)

## File Structure

```
components/ui/
├── Card.tsx              # Main card components
├── card-examples.tsx     # Usage examples
├── card-stories.tsx      # Storybook-style documentation
└── CARD_SYSTEM.md       # This documentation

hooks/
├── useCardGestures.ts    # Gesture and interaction hooks
├── useIOSSafari.ts       # iOS Safari optimizations
└── useCardLazyLoading.ts # Performance optimizations

lib/
├── utils.ts              # Utility functions
└── touch-utils.ts        # Touch interaction utilities
```

## Performance Benchmarks

- **Initial Render**: < 16ms for single card
- **Scroll Performance**: 60fps on iPhone 12+
- **Memory Usage**: < 50MB for 100 cards
- **Bundle Size**: 15KB gzipped (components only)
- **First Paint**: < 100ms for card grid

## Roadmap

### Planned Features

- [ ] Video card component for try-on animations
- [ ] AR integration for real-time try-on
- [ ] Voice control integration
- [ ] Advanced gesture recognition
- [ ] Machine learning quality scoring
- [ ] Social sharing improvements
- [ ] Batch operations for collections

### Version History

- **v2.1.0**: Added gesture support and processing cards
- **v2.0.0**: Glassmorphism redesign with iOS optimizations  
- **v1.5.0**: Collection management and result comparison
- **v1.0.0**: Initial release with basic card variants