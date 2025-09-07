# Button System Documentation

## Overview

The Button System is a comprehensive, production-ready component designed specifically for the AI Virtual Try-On application. It features iOS Safari optimizations, haptic feedback, accessibility compliance, and extensive customization options.

## Features

### ✨ **Core Features**
- **4 Primary Variants**: Primary, Secondary, Tertiary, Destructive
- **7 Total Variants**: Including Ghost, Outline, Link, Glass, and Gradient
- **4 Size Options**: Small (44px), Medium (44px), Large (48px), Extra Large (56px)
- **iOS Safari Optimized**: Touch targets, haptic feedback, viewport handling
- **Accessibility First**: WCAG 2.2 AA compliant with screen reader support
- **Performance Focused**: Hardware accelerated animations, bundle size optimized

### 🎯 **Virtual Try-On Specific**
- **12 Preset Configurations**: Upload, Camera, Import, Generate, Export, Share, Save, Download, Retry, Navigation, Add, Close
- **Smart Loading States**: Progress indicators, stage-based messaging
- **Success Animations**: Celebration effects with checkmark transitions
- **Context-Aware Feedback**: Different haptic patterns for different actions

### 📱 **Mobile-First Design**
- **Touch Target Compliance**: Minimum 44×44px, comfortable 48×48px, large 56×56px
- **Haptic Feedback**: iOS Safari integration with light/medium/heavy patterns
- **Gesture Recognition**: Touch start/end states with visual feedback
- **Safe Area Support**: Automatic notch and home indicator handling

## Quick Start

```tsx
import { Button } from '@/components/ui/button'

// Basic usage
<Button variant="primary" size="md">
  Click me
</Button>

// With icon
<Button variant="primary" icon={<Upload />}>
  Upload Photo
</Button>

// Virtual try-on preset
<Button tryOnVariant="generate" variant="gradient" loading>
  Try This On
</Button>
```

## API Reference

### ButtonProps

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'destructive' \| 'ghost' \| 'outline' \| 'link' \| 'glass' \| 'gradient'` | `'primary'` | Button visual style |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'icon-sm' \| 'icon-md' \| 'icon-lg' \| 'icon-xl'` | `'md'` | Button size |
| `fullWidth` | `boolean` | `false` | Expand to full container width |
| `loading` | `boolean` | `false` | Show loading spinner |
| `success` | `boolean` | `false` | Show success checkmark |
| `disabled` | `boolean` | `false` | Disable button interaction |
| `icon` | `ReactNode` | - | Icon element to display |
| `iconPosition` | `'left' \| 'right'` | `'left'` | Icon position relative to text |
| `tryOnVariant` | `keyof tryOnPresets` | - | Virtual try-on preset configuration |
| `progress` | `number` | - | Progress percentage (0-100) |
| `loadingMessage` | `string` | - | Custom loading text |
| `loadingStages` | `string[]` | - | Multi-stage loading messages |
| `currentStage` | `number` | `0` | Current loading stage index |
| `hapticFeedback` | `boolean` | `true` | Enable iOS haptic feedback |
| `touchFeedback` | `boolean` | `true` | Enable visual touch feedback |
| `autoFocus` | `boolean` | `false` | Auto-focus on mount |
| `tooltip` | `string` | - | Button tooltip text |
| `shortcut` | `string` | - | Keyboard shortcut display |
| `pulse` | `boolean` | `false` | Show pulse animation |
| `float` | `boolean` | `false` | Show floating animation |

## Variants

### Primary Variants

#### Primary
```tsx
<Button variant="primary">Primary Action</Button>
```
- **Use Case**: Main call-to-action buttons
- **Example**: "Try This On", "Start Experience"
- **Color**: Primary brand blue (#3B82F6)

#### Secondary  
```tsx
<Button variant="secondary">Secondary Action</Button>
```
- **Use Case**: Supporting actions
- **Example**: "Upload Another Photo", "View History"
- **Color**: Secondary brand purple (#A855F7)

#### Tertiary
```tsx
<Button variant="tertiary">Tertiary Action</Button>
```
- **Use Case**: Optional or alternative actions
- **Example**: "Skip This Step", "Learn More"
- **Color**: Neutral with accent hover

#### Destructive
```tsx
<Button variant="destructive">Delete</Button>
```
- **Use Case**: Dangerous or irreversible actions
- **Example**: "Delete Photo", "Clear Results"
- **Color**: Danger red (#EF4444)

### Additional Variants

#### Ghost
```tsx
<Button variant="ghost">Ghost Button</Button>
```
- **Use Case**: Subtle actions, secondary navigation
- **Style**: Transparent with hover background

#### Outline
```tsx
<Button variant="outline">Outline Button</Button>
```
- **Use Case**: Secondary actions with more prominence than ghost
- **Style**: Bordered with transparent background

#### Link
```tsx
<Button variant="link">Link Button</Button>
```
- **Use Case**: Text-based actions, inline links
- **Style**: Underlined text with primary color

#### Glass (Premium)
```tsx
<Button variant="glass">Glass Effect</Button>
```
- **Use Case**: Premium features, floating elements
- **Style**: Glassmorphism with backdrop blur

#### Gradient
```tsx
<Button variant="gradient">Gradient Button</Button>
```
- **Use Case**: Hero actions, premium features
- **Style**: Primary to secondary gradient

## Sizes

### Touch Target Compliance

All button sizes meet iOS Safari accessibility requirements:

| Size | Dimensions | Use Case |
|------|------------|----------|
| `sm` | 44×44px min | Compact interfaces, secondary actions |
| `md` | 44×44px min | Default size, most common use case |
| `lg` | 48×48px min | Comfortable touch, primary actions |
| `xl` | 56×56px min | Large screens, hero buttons |

### Icon-Only Sizes

| Size | Dimensions | Icon Size |
|------|------------|-----------|
| `icon-sm` | 44×44px | 16×16px |
| `icon-md` | 44×44px | 16×16px |
| `icon-lg` | 48×48px | 20×20px |
| `icon-xl` | 56×56px | 24×24px |

## Virtual Try-On Presets

Pre-configured buttons for common virtual try-on actions:

### Input Actions
```tsx
<Button tryOnVariant="upload">Upload Photo</Button>
<Button tryOnVariant="camera">Take Photo</Button>
<Button tryOnVariant="import">Import Product</Button>
```

### Processing Actions
```tsx
<Button tryOnVariant="generate">Try This On</Button>
<Button tryOnVariant="retry">Try Again</Button>
```

### Output Actions
```tsx
<Button tryOnVariant="export">Export Result</Button>
<Button tryOnVariant="share">Share Result</Button>
<Button tryOnVariant="save">Save to Collection</Button>
<Button tryOnVariant="download">Download</Button>
```

### Navigation
```tsx
<Button tryOnVariant="back">Back</Button>
<Button tryOnVariant="next">Next</Button>
<Button tryOnVariant="close">Close</Button>
```

## Loading States

### Basic Loading
```tsx
<Button loading>Processing...</Button>
```

### Progress Indicator
```tsx
<Button 
  loading 
  progress={65} 
  loadingMessage="65% complete"
>
  Upload
</Button>
```

### Multi-Stage Loading
```tsx
<Button 
  loading
  loadingStages={[
    "Analyzing photo...",
    "Processing garment...",
    "Generating result...",
    "Finalizing..."
  ]}
  currentStage={1}
>
  Generate
</Button>
```

## Success States

```tsx
<Button success>Completed!</Button>
```

Success state automatically shows a checkmark with celebration animation.

## Icon Usage

### With Text
```tsx
<Button icon={<Upload />}>Upload Photo</Button>
<Button icon={<Download />} iconPosition="right">Download</Button>
```

### Icon Only
```tsx
<Button size="icon-md" aria-label="Like">
  <Heart />
</Button>
```

## Advanced Features

### Animations
```tsx
<Button pulse>Attention-grabbing</Button>
<Button float>Floating effect</Button>
<Button className="animate-glow">Custom glow</Button>
```

### Keyboard Shortcuts
```tsx
<Button shortcut="⌘K">Quick Action</Button>
<Button shortcut="⌘⏎">Submit</Button>
<Button shortcut="Esc">Cancel</Button>
```

### Haptic Feedback (iOS)
```tsx
<Button hapticFeedback={true}>Feel the click</Button>
<Button variant="destructive">Auto heavy haptic</Button>
```

## Accessibility

### Screen Readers
```tsx
<Button aria-label="Upload a photo for virtual try-on">
  <Upload />
</Button>
```

### Focus Management
```tsx
<Button autoFocus>Auto-focused button</Button>
```

### Keyboard Navigation
- **Space/Enter**: Activate button
- **Tab**: Focus navigation
- **Esc**: Cancel action (when appropriate)

## Performance

### Bundle Size
- **Gzipped**: ~8KB including all variants and animations
- **Tree-shaking**: Unused variants are automatically excluded
- **Dependencies**: Minimal external dependencies

### Animation Performance
- **Hardware Accelerated**: Uses `transform3d` for 60fps animations
- **Reduced Motion**: Respects `prefers-reduced-motion` setting
- **Memory Efficient**: Cleanup on component unmount

## Browser Support

### iOS Safari Specific
- **Touch Targets**: 44×44px minimum compliance
- **Haptic Feedback**: Native vibration API integration
- **Safe Areas**: Automatic notch and home indicator handling
- **Viewport**: Dynamic viewport height handling

### Cross-Browser
- **Safari**: Full support including iOS Safari
- **Chrome**: Full support on all platforms
- **Firefox**: Full support with graceful fallbacks
- **Edge**: Full support on Windows and macOS

## Styling Customization

### CSS Custom Properties
```css
:root {
  --button-border-radius: 0.75rem;
  --button-shadow-hover: 0 10px 25px rgba(0,0,0,0.15);
  --button-transition-duration: 200ms;
}
```

### Tailwind Classes
```tsx
<Button className="rounded-full shadow-2xl">
  Custom styling
</Button>
```

### Variants Extension
```tsx
// Add custom variant in buttonVariants
customPremium: [
  'bg-gradient-to-r from-amber-500 to-pink-500',
  'text-white shadow-lg hover:shadow-xl'
]
```

## Best Practices

### UX Guidelines
1. **Primary Action**: Use `variant="primary"` for main actions
2. **Visual Hierarchy**: Limit to 1 primary button per screen section
3. **Loading States**: Always provide feedback during async operations
4. **Success Feedback**: Show success states for completed actions
5. **Error Handling**: Use `variant="destructive"` for dangerous actions

### Performance Tips
1. **Lazy Loading**: Import button variants only when needed
2. **Animation Optimization**: Use `loading` prop instead of custom loaders
3. **Bundle Splitting**: Group related button variants together
4. **Memory Management**: Clean up event listeners in complex interactions

### Accessibility Best Practices
1. **Semantic HTML**: Always use proper `button` elements
2. **ARIA Labels**: Provide clear descriptions for icon-only buttons
3. **Focus Indicators**: Don't remove focus outlines without replacements
4. **Touch Targets**: Maintain minimum 44×44px touch areas
5. **Screen Readers**: Test with VoiceOver on iOS Safari

## Testing

### Unit Tests
```tsx
import { render, fireEvent } from '@testing-library/react'
import { Button } from './button'

test('calls onClick handler when clicked', () => {
  const handleClick = jest.fn()
  render(<Button onClick={handleClick}>Click me</Button>)
  fireEvent.click(screen.getByRole('button'))
  expect(handleClick).toHaveBeenCalledTimes(1)
})
```

### Visual Testing
- **Storybook**: Interactive component documentation
- **Chromatic**: Visual regression testing
- **Percy**: Cross-browser visual testing

### Accessibility Testing
- **axe-core**: Automated accessibility testing
- **VoiceOver**: Manual screen reader testing on iOS
- **Keyboard Navigation**: Tab order and interaction testing

## Migration Guide

### From v1 to v2
```tsx
// Old
<Button primary large loading>Upload</Button>

// New
<Button variant="primary" size="lg" loading>Upload</Button>
```

### Custom Button Migration
```tsx
// Replace custom buttons with presets
<CustomTryOnButton /> 
// becomes
<Button tryOnVariant="generate" variant="gradient">Try This On</Button>
```

## Contributing

### Adding New Variants
1. Add variant to `buttonVariants` cva configuration
2. Update TypeScript types
3. Add documentation and examples
4. Include accessibility testing
5. Update visual regression tests

### Performance Considerations
- Test bundle size impact
- Verify animation performance on target devices
- Check iOS Safari compatibility
- Validate touch target compliance

---

**Version**: 2.0.0  
**Last Updated**: 2025-01-15  
**Bundle Size**: ~8KB gzipped  
**iOS Safari**: Fully optimized  
**Accessibility**: WCAG 2.2 AA compliant