# Responsive Grid System Documentation

A comprehensive, mobile-first responsive grid system designed specifically for the AI Virtual Try-On web application, optimized for iOS Safari and PWA deployment.

## Overview

This grid system provides:
- **Mobile-first responsive design** with 6 breakpoints
- **12-column desktop grid** with single-column mobile layouts
- **iOS Safari optimizations** with safe area support
- **Touch-friendly interactions** with 44×44px minimum touch targets
- **Performance optimizations** for sub-250KB bundle size
- **Accessibility-first approach** with focus management

## Breakpoint System

```typescript
// Breakpoints: xs(360) / sm(480) / md(768) / lg(1024) / xl(1280) / 2xl(1536)
const BREAKPOINTS = {
  xs: 360,   // Mobile portrait
  sm: 480,   // Mobile landscape  
  md: 768,   // Tablet portrait
  lg: 1024,  // Tablet landscape / Small desktop
  xl: 1280,  // Desktop
  '2xl': 1536, // Large desktop
}
```

## Container System

### Container Widths (Task Requirements)
- **md**: 720px
- **lg**: 960px  
- **xl**: 1140px
- **2xl**: 1320px

### Container Padding
- **Mobile**: 20px (left/right)
- **Desktop**: 96px (left/right)

```tsx
import { Container } from '@/components/ui/grid'

// Default responsive container
<Container>
  <h1>Content with proper spacing</h1>
</Container>

// Custom container size
<Container size="lg" padding="xl">
  <div>Large container with extra padding</div>
</Container>

// Safe area support for iOS
<Container safeArea>
  <div>Respects iPhone notch and home indicator</div>
</Container>
```

## Grid Components

### Basic Grid

```tsx
import { Grid, GridItem } from '@/components/ui/grid'

// 12-column desktop, single column mobile
<Grid cols={12} gap="default">
  <GridItem span={6}>Half width on desktop</GridItem>
  <GridItem span={6}>Half width on desktop</GridItem>
</Grid>

// Responsive column counts
<Grid responsive={{ xs: 1, sm: 2, lg: 3, xl: 4 }}>
  <GridItem>Auto-sized item</GridItem>
  <GridItem>Auto-sized item</GridItem>
  <GridItem>Auto-sized item</GridItem>
</Grid>
```

### Responsive Grid Items

```tsx
// Responsive column spanning
<GridItem 
  responsive={{ 
    xs: 'full', 
    md: 6, 
    lg: 4 
  }}
>
  Content spans full width on mobile, half on tablet, third on desktop
</GridItem>

// Responsive ordering
<GridItem 
  responsiveOrder={{ 
    xs: 'last', 
    md: 'first' 
  }}
>
  Appears last on mobile, first on desktop
</GridItem>
```

## Flexbox System

```tsx
import { Flex } from '@/components/ui/grid'

// Basic flex layout
<Flex direction="row" justify="between" align="center" gap="default">
  <div>Left content</div>
  <div>Right content</div>
</Flex>

// Responsive flex direction
<Flex responsive direction="col" className="md:flex-row">
  <div>Stacks on mobile, side-by-side on desktop</div>
  <div>Stacks on mobile, side-by-side on desktop</div>
</Flex>
```

## Horizontal Scroll (Mobile Pattern)

```tsx
import { ScrollContainer } from '@/components/ui/grid'

// Horizontal scroll for mobile
<ScrollContainer 
  snap="start" 
  itemMinWidth="280px"
  hideScrollbar
>
  <div>Scrollable item 1</div>
  <div>Scrollable item 2</div>
  <div>Scrollable item 3</div>
</ScrollContainer>
```

## Specialized Layouts

### Three-Panel Workroom Layout

```tsx
import { WorkroomLayout } from '@/components/ui/grid'

<WorkroomLayout
  leftPanel={<WorkflowPanel />}
  centerPanel={<PreviewPanel />}
  rightPanel={<PropertiesPanel />}
  leftPanelCollapsed={false}
  rightPanelCollapsed={false}
/>
```

### Product Grid for Collections

```tsx
import { ProductGrid } from '@/components/ui/grid'

<ProductGrid
  items={productItems}
  loading={isLoading}
  emptyState={<EmptyState />}
/>
```

## Page Layout Components

### Homepage Layout

```tsx
import { HomepageLayout } from '@/components/layouts/TryOnLayouts'

<HomepageLayout
  hero={<HeroSection />}
  steps={[
    <Step1 />,
    <Step2 />,
    <Step3 />
  ]}
  trustIndicators={<TrustBadges />}
  cta={<CallToAction />}
/>
```

### Experience Workroom

```tsx
import { ExperienceWorkroom } from '@/components/layouts/TryOnLayouts'

<ExperienceWorkroom
  workflow={<WorkflowSteps />}
  preview={<TryOnPreview />}
  properties={<ImageProperties />}
  onToggleLeft={() => setLeftCollapsed(!leftCollapsed)}
  onToggleRight={() => setRightCollapsed(!rightCollapsed)}
/>
```

### Results Layout

```tsx
import { ResultsLayout } from '@/components/layouts/TryOnLayouts'

<ResultsLayout
  result={<GeneratedImage />}
  metadata={<ImageMetadata />}
  exportOptions={<ExportButtons />}
  relatedResults={relatedImages}
  onBack={() => router.back()}
/>
```

## Touch Target Compliance

All interactive elements automatically meet iOS touch target requirements:

```tsx
// Automatically applied minimum 44×44px
<Button>Touch-friendly button</Button>

// Manual touch target class
<div className="touch-target">
  Custom interactive element
</div>

// Large touch targets for primary actions
<Button className="touch-primary">
  Primary action with 56×56px minimum
</Button>
```

## Safe Area Support

Handle iPhone notch and home indicator:

```tsx
// Padding utilities
<div className="pt-safe pb-safe">
  Content avoids notch and home indicator
</div>

// Height utilities
<div className="h-screen-safe">
  Full height minus safe areas
</div>

// Margin utilities  
<div className="mt-safe mb-safe">
  Margins respect safe areas
</div>
```

## Performance Optimizations

### CSS Containment

```tsx
// Automatic containment for grid containers
<Grid className="grid-optimized">
  <GridItem>Contained layout changes</GridItem>
</Grid>
```

### GPU Acceleration

```tsx
// For smooth animations and scrolling
<div className="gpu-accelerated scroll-performance">
  Optimized for smooth interactions
</div>
```

## Accessibility Features

### Focus Management

```tsx
// Automatic focus rings
<Grid className="grid-focusable">
  <GridItem>Proper focus management</GridItem>
</Grid>

// Custom focus styles
<div className="focus-ring">
  Custom focus indicator
</div>
```

### Screen Reader Support

```tsx
// Semantic landmarks automatically applied
<main>
  <Container>
    <section>
      <h2>Accessible section heading</h2>
      <Grid role="grid">
        <GridItem role="gridcell">
          Accessible grid item
        </GridItem>
      </Grid>
    </section>
  </Container>
</main>
```

### High Contrast Mode

```tsx
// Automatic high contrast support
<Grid className="supports-high-contrast">
  <GridItem>Enhanced contrast in high contrast mode</GridItem>
</Grid>
```

## CSS Custom Properties

The system uses CSS custom properties for consistency:

```css
:root {
  /* Breakpoints */
  --breakpoint-xs: 360px;
  --breakpoint-sm: 480px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
  --breakpoint-2xl: 1536px;
  
  /* Container widths */
  --container-md: 720px;
  --container-lg: 960px;
  --container-xl: 1140px;
  --container-2xl: 1320px;
  
  /* Touch targets */
  --touch-target-min: 44px;
  --touch-target-comfortable: 48px;
  
  /* Safe areas */
  --safe-area-top: env(safe-area-inset-top);
  --safe-area-bottom: env(safe-area-inset-bottom);
  --safe-area-left: env(safe-area-inset-left);
  --safe-area-right: env(safe-area-inset-right);
}
```

## Common Patterns

### Mobile-First Card Grid

```tsx
// Single column mobile, multi-column desktop
<Grid responsive={{ xs: 1, sm: 2, lg: 3, xl: 4 }} gap="card">
  {items.map((item, index) => (
    <GridItem key={index}>
      <Card className="h-full">
        {item.content}
      </Card>
    </GridItem>
  ))}
</Grid>
```

### Responsive Form Layout

```tsx
<Grid responsive={{ xs: 1, md: 2 }} gap="lg">
  <GridItem>
    <FormSection />
  </GridItem>
  <GridItem>
    <PreviewSection />
  </GridItem>
</Grid>
```

### Mobile Horizontal Scroll with Desktop Grid

```tsx
{/* Mobile: Horizontal scroll */}
<div className="md:hidden">
  <ScrollContainer>
    {items.map(item => <Card key={item.id}>{item}</Card>)}
  </ScrollContainer>
</div>

{/* Desktop: Grid */}
<div className="hidden md:block">
  <Grid cols={4} gap="default">
    {items.map(item => (
      <GridItem key={item.id}>
        <Card>{item}</Card>
      </GridItem>
    ))}
  </Grid>
</div>
```

## Testing & Debugging

### Grid Visualization

```tsx
// Show grid lines in development
<Grid className="debug-grid">
  <GridItem>Visible grid boundaries</GridItem>
</Grid>
```

### Breakpoint Indicator

```tsx
// Show current breakpoint in development
<div className="debug-breakpoint">
  Current: {currentBreakpoint}
</div>
```

### Performance Monitoring

```tsx
// Monitor layout shifts and reflows
const gridRef = useRef<HTMLDivElement>(null)
const { performanceMetrics } = useGridPerformance(gridRef)
```

## Migration Guide

### From CSS Grid

```css
/* Before: Manual CSS Grid */
.old-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 1rem;
}

@media (max-width: 768px) {
  .old-grid {
    grid-template-columns: 1fr;
  }
}
```

```tsx
// After: Grid Component
<Grid cols={12} gap="default">
  <GridItem span={6}>Content</GridItem>
</Grid>
```

### From Flexbox

```css
/* Before: Manual Flexbox */
.old-flex {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

@media (max-width: 768px) {
  .old-flex {
    flex-direction: column;
  }
}
```

```tsx
// After: Flex Component
<Flex justify="between" align="center" gap="default" responsive>
  <div>Content</div>
</Flex>
```

## Best Practices

### 1. Mobile-First Approach
Always design for mobile first, then enhance for larger screens:

```tsx
// ✅ Good: Mobile-first
<Grid responsive={{ xs: 1, md: 2, lg: 3 }}>

// ❌ Avoid: Desktop-first  
<Grid responsive={{ lg: 3, md: 2, xs: 1 }}>
```

### 2. Touch Target Compliance
Ensure all interactive elements meet minimum touch requirements:

```tsx
// ✅ Good: Proper touch targets
<Button size="default"> {/* Minimum 44×44px */}
  Touch-friendly
</Button>

// ❌ Avoid: Too small for touch
<button className="w-8 h-8"> {/* 32×32px - too small */}
  Hard to tap
</button>
```

### 3. Safe Area Awareness
Always consider safe areas on iOS devices:

```tsx
// ✅ Good: Safe area support
<Container safeArea>
  <div className="pt-safe pb-safe">
    Content avoids notch
  </div>
</Container>

// ❌ Avoid: Ignoring safe areas
<div className="p-4">
  Content may be obscured
</div>
```

### 4. Performance Considerations
Use containment and lazy loading for large grids:

```tsx
// ✅ Good: Performance optimized
<Grid className="grid-optimized">
  {items.map(item => (
    <GridItem key={item.id}>
      <LazyCard>{item}</LazyCard>
    </GridItem>
  ))}
</Grid>
```

### 5. Semantic HTML
Maintain semantic structure even with grid layouts:

```tsx
// ✅ Good: Semantic structure
<main>
  <section>
    <h2>Products</h2>
    <Grid role="grid" aria-label="Product grid">
      <GridItem role="gridcell">
        <article>Product</article>
      </GridItem>
    </Grid>
  </section>
</main>
```

This comprehensive grid system enables rapid development of complex responsive layouts while maintaining performance, accessibility, and iOS Safari compatibility requirements.