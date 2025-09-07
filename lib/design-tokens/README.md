# Design Tokens Foundation

This is the comprehensive Design Tokens Foundation for the AI Virtual Try-On web application, implementing Phase 2, Task 2.1 requirements.

## Overview

The design tokens provide a centralized, scalable foundation for the application's visual design system, optimized for:
- **Mobile-first PWA** targeting iOS Safari
- **Performance**: 250KB bundle constraint, LCP < 2.5s
- **WCAG 2.2 AA compliance** with proper contrast ratios
- **Glassmorphism styling** with backdrop-blur effects
- **Dark mode support** with automatic theme switching

## Architecture

### File Structure
```
lib/design-tokens/
├── colors.ts          # Color system and semantic mappings
├── typography.ts      # Font families, scales, and optimization
├── spacing.ts         # 8px grid system and touch targets
├── effects.ts         # Shadows, borders, animations, glassmorphism
├── index.ts          # Centralized exports and utilities
└── README.md         # This documentation
```

### Token Categories

#### 1. Colors (`colors.ts`)
- **Primary/Secondary Brand Colors**: Blue (#3B82F6) and Purple (#A855F7) with full shade scales
- **Semantic Colors**: Success, Warning, Danger, Info with WCAG-compliant contrasts
- **Neutral Grays**: 11-step scale optimized for light/dark mode inversion
- **Glass Colors**: Rgba values for glassmorphism effects
- **Virtual Try-On Specific**: High-contrast overlay colors for image processing

**WCAG 2.2 AA Compliance**:
- Normal text: ≥ 4.5:1 contrast ratio
- Large text: ≥ 3.1:1 contrast ratio
- Accessible color pairings provided in `accessiblePairs`

#### 2. Typography (`typography.ts`)
- **Font Stack**: Noto Sans TC + Inter with system fallbacks
- **Type Scale**: 12px-72px responsive scaling
- **Weight System**: 100-900 with semantic naming
- **Line Heights**: WCAG-compliant spacing (minimum 1.5)
- **Font Optimization**: Preload strategies and subsetting for performance

**Performance Features**:
- Font subsetting for Chinese/Latin characters
- Preload critical fonts
- `font-display: swap` for faster rendering

#### 3. Spacing (`spacing.ts`)
- **8px Grid System**: Base unit with consistent scaling
- **Touch Targets**: iOS-optimized minimum 44px targets
- **Semantic Spacing**: Component, layout, form-specific scales
- **Safe Area Integration**: iOS notch and home indicator handling
- **Responsive Containers**: Mobile-first padding strategies

#### 4. Effects (`effects.ts`)
- **Border Radius**: 2px-24px scale plus full rounding
- **Shadows**: Performance-optimized with hardware acceleration
- **Glassmorphism**: Complete system for backdrop-blur effects
- **Animation System**: iOS-style timing curves and durations
- **Touch Feedback**: Press, hover, focus, and active states

## Usage Examples

### Using Design Tokens in Components

```tsx
import { colors, typography, spacing, glassmorphism } from '@/lib/design-tokens'

// Direct token usage
const styles = {
  color: colors.primary[500],
  fontSize: typography.heading.h2.fontSize,
  padding: spacing[4],
  borderRadius: borderRadius.lg,
}

// CSS custom properties (recommended)
const glassCard = `
  background: var(--color-glass-primary);
  backdrop-filter: blur(var(--glass-backdrop-blur));
  border: var(--glass-border-light);
  box-shadow: var(--shadow-lg);
`
```

### Tailwind Classes

```tsx
// Color system
<div className="bg-primary-500 text-neutral-50">
<div className="glass-card"> // Custom utility class

// Typography
<h1 className="font-primary text-3xl font-bold">
<p className="font-secondary text-base leading-normal">

// Spacing (8px grid)
<div className="p-4 m-6 gap-8">
<button className="touch-target"> // 44px minimum

// Effects
<div className="rounded-lg shadow-md">
<div className="animate-tryon-reveal">
```

### Glassmorphism Components

```tsx
// Light mode glass card
const GlassCard = ({ children }) => (
  <div className="glass-card rounded-xl p-6">
    {children}
  </div>
)

// Custom glass overlay
const glassOverlay = {
  background: 'var(--color-glass-secondary)',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  border: 'var(--glass-border-light)',
}
```

## Responsive Design

### Breakpoints (Mobile-first)
- `sm`: 640px - Small tablets
- `md`: 768px - Tablets  
- `lg`: 1024px - Small desktops
- `xl`: 1280px - Large desktops
- `2xl`: 1536px - Extra large screens

### iOS Safe Areas
```css
/* Automatic safe area handling */
padding-top: calc(1rem + var(--safe-area-top, 0px));
padding-bottom: calc(1rem + var(--safe-area-bottom, 0px));

/* Using utility classes */
<div className="pt-safe pb-safe">
```

## Accessibility Features

### Motion Preferences
```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: var(--duration-instant) !important;
    transition-duration: var(--duration-instant) !important;
  }
}
```

### Focus Management
```tsx
// Accessible focus rings
<button className="focus-ring rounded-lg">
<input className="focus-ring-inset">
```

### High Contrast Support
All color combinations meet WCAG AA standards with accessible pairings provided for each theme color.

## Performance Optimizations

### Font Loading Strategy
```html
<!-- Preload critical fonts -->
<link rel="preload" href="/fonts/noto-sans-tc/NotoSansTC-Regular.woff2" 
      as="font" type="font/woff2" crossorigin="anonymous">
<link rel="preload" href="/fonts/inter/Inter-Regular.woff2"
      as="font" type="font/woff2" crossorigin="anonymous">
```

### CSS Custom Properties Benefits
- **Smaller bundle**: Single source of truth
- **Runtime theming**: Dynamic light/dark switching  
- **Better performance**: Browser-optimized property updates
- **Developer experience**: IntelliSense support with TypeScript

### Animation Performance
- Hardware-accelerated transforms and opacity changes
- Composite layers for smooth animations
- `will-change` optimization for critical animations

## Virtual Try-On Specific Tokens

### Camera Interface
```tsx
const cameraOverlay = {
  backgroundColor: 'var(--color-neutral-950)',
  opacity: '0.8',
}

const guideLines = {
  color: 'var(--color-warning-500)', // High visibility
  strokeWidth: '2px',
}
```

### Processing States
```tsx
const processingOverlay = {
  background: 'var(--color-glass-primary)',
  backdropFilter: 'blur(20px)',
  animation: 'pulse var(--duration-slow) infinite',
}
```

### Results Gallery
```tsx
const galleryItem = {
  aspectRatio: '3/4', // Portrait photos
  borderRadius: 'var(--border-radius-lg)',
  boxShadow: 'var(--shadow-md)',
  transition: 'all var(--duration-normal) var(--easing-smooth)',
}
```

## Implementation Guidelines

### CSS Custom Properties Naming
- Format: `--{category}-{property}-{variant}`
- Examples: `--color-primary-500`, `--spacing-touch-minimum`
- Semantic aliases: `--color-background`, `--font-family-primary`

### Component Development
1. **Use semantic colors**: `--color-background` over `--color-neutral-50`
2. **Leverage spacing scale**: Stick to 8px grid increments
3. **Apply touch targets**: Minimum 44px for interactive elements
4. **Include focus states**: Always provide accessible focus indicators
5. **Test dark mode**: Ensure tokens work in both light and dark themes

### Performance Best Practices
1. **Prefer CSS custom properties** over JavaScript for theme switching
2. **Use hardware-accelerated properties** (transform, opacity) for animations
3. **Implement font subsetting** for production builds
4. **Optimize critical rendering path** with preloaded fonts and essential tokens

## Migration Guide

### From Existing Styles
```tsx
// Before
const oldStyles = {
  color: '#3B82F6',
  padding: '16px',
  borderRadius: '8px',
}

// After (using tokens)
const newStyles = {
  color: 'var(--color-primary-500)',
  padding: 'var(--spacing-4)',
  borderRadius: 'var(--border-radius-lg)',
}

// Or with Tailwind
<div className="text-primary-500 p-4 rounded-lg">
```

## Testing and Validation

### Color Contrast Testing
Use the provided `accessiblePairs` to ensure WCAG compliance:

```tsx
import { accessiblePairs } from '@/lib/design-tokens'

// Light mode text on primary button
const buttonText = accessiblePairs.light.onPrimary // Returns neutral-50 (white)
```

### Responsive Testing Checklist
- [ ] Typography scales appropriately on mobile
- [ ] Touch targets meet 44px minimum
- [ ] Safe areas are properly handled on iOS
- [ ] Glassmorphism effects perform well
- [ ] Dark mode transitions are smooth
- [ ] Animations respect `prefers-reduced-motion`

## Future Enhancements

### Planned Features (V1.5+)
- Component-specific token variations
- Advanced animation presets
- Theme customization API
- Performance monitoring integration
- Automatic contrast validation

### Token Evolution
- Regular WCAG guidelines updates
- New platform-specific optimizations
- Enhanced glassmorphism effects
- Extended color palette options

---

This design tokens foundation provides a solid base for rapid, consistent, and accessible UI development while maintaining the high performance standards required for our mobile-first PWA experience.