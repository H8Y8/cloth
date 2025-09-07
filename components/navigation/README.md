# Navigation System Documentation

A comprehensive, accessible, and responsive navigation system for the AI Virtual Try-On web application.

## Overview

This navigation system provides:
- **WCAG 2.2 AA compliance** with skip links and keyboard navigation
- **Mobile-first responsive design** with iOS-style bottom navigation
- **Glassmorphism design system** integration with backdrop blur effects
- **PWA optimization** with safe areas and offline support
- **Smooth animations** powered by Framer Motion
- **TypeScript support** with comprehensive type definitions

## Components

### Core Navigation Components

#### `SkipLinks`
Accessibility-first skip navigation for keyboard users.
```tsx
<SkipLinks 
  links={[
    { href: '#main-content', label: 'Skip to main content', id: 'skip-main' }
  ]} 
/>
```

#### `DesktopHeader`
Top app bar for desktop and tablet viewports.
```tsx
<DesktopHeader
  user={user}
  onSearchClick={() => setSearchOpen(true)}
  onLoginClick={() => router.push('/login')}
  sticky={true}
/>
```

#### `MobileBottomNav`
iOS-style bottom tab bar for mobile devices.
```tsx
<MobileBottomNav
  tabs={TAB_CONFIGS.default}
  showLabels={true}
  hapticFeedback={true}
/>
```

#### `MobileDrawer`
Slide-out navigation menu for secondary navigation.
```tsx
<MobileDrawer
  isOpen={drawerOpen}
  onClose={() => setDrawerOpen(false)}
  user={user}
  onThemeToggle={toggleTheme}
/>
```

#### `Breadcrumb`
Hierarchical navigation with smooth animations.
```tsx
<Breadcrumb
  items={breadcrumbs}
  showHome={true}
  maxItems={4}
/>
```

#### `ProgressNav`
Step indicator for multi-step workflows.
```tsx
<ProgressNav
  steps={STEP_CONFIGS.tryon}
  currentStep={2}
  onStepClick={handleStepClick}
  showProgress={true}
/>
```

### Layout and Provider

#### `NavigationProvider`
Central state management for navigation.
```tsx
<NavigationProvider initialUser={user} defaultTheme="auto">
  <AppLayout>
    {children}
  </AppLayout>
</NavigationProvider>
```

#### `AppLayout`
Main layout wrapper combining all navigation components.
```tsx
<AppLayout
  showBreadcrumbs={true}
  hideNavigation={false}
  fullscreen={false}
>
  {children}
</AppLayout>
```

## Usage Examples

### Basic Setup
```tsx
import { NavigationProvider, AppLayout } from '@/components/navigation'

export default function RootLayout({ children }) {
  return (
    <NavigationProvider>
      <AppLayout>
        {children}
      </AppLayout>
    </NavigationProvider>
  )
}
```

### Custom Navigation
```tsx
import { useNavigation, useBreadcrumbs } from '@/components/navigation'

function MyPage() {
  const { navigateTo } = useNavigation()
  const { updateBreadcrumbs } = useBreadcrumbs()
  
  useEffect(() => {
    updateBreadcrumbs([
      { label: 'Collections', href: '/collections', id: 'collections' },
      { label: 'Summer Outfits', id: 'current', isCurrentPage: true }
    ])
  }, [])
  
  return (
    <div>
      <button onClick={() => navigateTo('/tryon')}>
        Start Try-On
      </button>
    </div>
  )
}
```

### Responsive Navigation Hook
```tsx
import { useResponsiveNavigation } from '@/components/navigation'

function ResponsiveComponent() {
  const { isMobile, isTablet, isDesktop } = useResponsiveNavigation()
  
  return (
    <div>
      {isMobile && <MobileContent />}
      {isTablet && <TabletContent />}
      {isDesktop && <DesktopContent />}
    </div>
  )
}
```

## Configuration Options

### Tab Configurations
```tsx
export const TAB_CONFIGS = {
  default: [...], // Home, Try-On, Collections, Settings, Profile
  minimal: [...], // Home, Try-On, Profile
  shopping: [...] // Home, Try-On, Collections, Bag, Profile
}
```

### Breadcrumb Patterns
```tsx
export const BREADCRUMB_PATTERNS = {
  tryon: {
    upload: [
      { label: 'Try-On', href: '/tryon', id: 'tryon' },
      { label: 'Upload Photo', id: 'upload', isCurrentPage: true }
    ]
  }
}
```

### Step Configurations
```tsx
export const STEP_CONFIGS = {
  tryon: [
    { id: 'upload', label: 'Upload Photo' },
    { id: 'select', label: 'Select Item' },
    { id: 'process', label: 'Processing' },
    { id: 'result', label: 'Results' }
  ]
}
```

## Accessibility Features

### WCAG 2.2 AA Compliance
- ✅ Skip links for keyboard navigation
- ✅ Focus management and visible focus indicators
- ✅ ARIA labels and landmark roles
- ✅ Screen reader announcements
- ✅ Color independence
- ✅ 44px minimum touch targets
- ✅ Reduced motion support

### Keyboard Navigation
- `Tab` - Navigate through interactive elements
- `Enter/Space` - Activate buttons and links
- `Escape` - Close modals and menus
- `Arrow Keys` - Navigate through tab lists and menus

### Screen Reader Support
- Proper heading hierarchy
- Landmark roles (banner, navigation, main, contentinfo)
- State announcements (current page, expanded/collapsed)
- Alternative text for icons and images

## Mobile Optimizations

### iOS Safari PWA
- Safe area support for notched devices
- Proper viewport handling
- Touch-friendly interactions
- Haptic feedback integration
- Standalone app styling

### Performance
- GPU-accelerated animations
- Efficient scroll handling
- Lazy loading of non-critical components
- Optimized bundle splitting

## Theme Support

### Auto Theme Detection
```tsx
const { theme, setTheme } = useNavigation()

// Automatically detects system preference
// Supports light, dark, and auto modes
```

### Dark Mode Classes
The system automatically applies dark mode classes based on:
- System preference (auto mode)
- User selection (light/dark mode)
- CSS custom properties for consistent theming

## Browser Support

### Modern Browsers
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Progressive Enhancement
- Core navigation works without JavaScript
- Enhanced features require modern browser support
- Graceful fallbacks for older browsers

## Performance Considerations

### Bundle Size
- Tree-shakable imports
- Lazy loading of heavy components
- Efficient re-renders with proper memoization

### Animations
- Hardware acceleration where beneficial
- Respects `prefers-reduced-motion`
- Optimized transition timings

### Memory Usage
- Proper cleanup of event listeners
- Efficient state management
- Minimal DOM manipulation

## Testing

### Unit Tests
```bash
npm run test -- navigation
```

### Accessibility Tests
```bash
npm run test:a11y
```

### E2E Tests
```bash
npm run test:e2e -- --spec=navigation
```

## Customization

### Custom Theme Colors
Update CSS custom properties in `globals.css`:
```css
:root {
  --color-primary-500: #your-color;
  --color-glass-primary: rgba(255, 255, 255, 0.8);
}
```

### Custom Components
Extend existing components:
```tsx
const CustomHeader = ({ ...props }) => (
  <DesktopHeader
    {...props}
    logo={{ text: 'My App', alt: 'My App Logo' }}
    navigation={customNavItems}
  />
)
```

## Migration Guide

### From Previous Navigation
1. Replace old navigation imports
2. Wrap app with `NavigationProvider`
3. Update route handlers to use navigation hooks
4. Test accessibility compliance

### Breaking Changes
- Navigation state is now centralized
- Some prop names have changed for consistency
- Theme handling is automatic

## Contributing

### Development Setup
1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Run tests: `npm run test`

### Code Style
- Use TypeScript for all components
- Follow accessibility guidelines
- Include proper JSDoc comments
- Write comprehensive tests

### Pull Request Process
1. Create feature branch
2. Implement changes with tests
3. Verify accessibility compliance
4. Update documentation
5. Submit PR with detailed description

## Support

For questions or issues:
- Check existing documentation
- Review component examples
- Open GitHub issue with reproduction case
- Contact development team

---

*This navigation system is designed for the AI Virtual Try-On MVP and follows modern web standards for accessibility, performance, and user experience.*