# PWA Implementation Guide

This directory contains a comprehensive Progressive Web App (PWA) implementation optimized for iOS Safari and the virtual try-on application.

## Overview

The PWA implementation provides:

- **Offline Functionality**: Works without internet connection using cached data
- **Background Sync**: Queues failed requests and processes them when back online  
- **iOS Safari Optimization**: Handles iOS-specific PWA behaviors and styling
- **Install Prompts**: Guides users through PWA installation
- **Update Management**: Automatic service worker updates with user notifications
- **Performance**: Intelligent caching strategies for fast loading

## Core Components

### Service Worker (`/public/sw.js`)

Handles:
- Caching strategies (static, dynamic, API, images)
- Background sync for failed operations
- Push notifications
- Offline fallbacks
- Cache versioning and cleanup

### PWA Service (`sw-registration.ts`)

Manages:
- Service worker registration and updates
- Install prompt handling
- iOS-specific optimizations
- Online/offline status tracking
- Cache management

### Background Sync (`background-sync.ts`)

Provides:
- Queue management for failed uploads and try-on jobs  
- Automatic retry when back online
- Priority-based processing
- IndexedDB storage for persistence

## Usage Examples

### Basic PWA Hook

```typescript
import { usePWA } from '../../hooks/usePWA';

function MyComponent() {
  const { 
    status,           // PWA installation and network status
    install,          // Install PWA function
    queueUpload,      // Queue failed upload for retry
    queueTryOn        // Queue failed try-on for retry
  } = usePWA();

  // Check if PWA is installed
  if (status.isInstalled) {
    // Handle PWA-specific UI
  }

  // Queue a failed upload for background retry
  const handleFailedUpload = async (formData: FormData) => {
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      // Process successful upload
    } catch (error) {
      // Queue for retry when back online
      await queueUpload(formData, '/api/upload');
      console.log('Upload queued for retry');
    }
  };
}
```

### Install Banner Integration

```typescript
import { InstallBanner } from '../../components/pwa/install-banner';

function App() {
  return (
    <div>
      {/* Your app content */}
      <InstallBanner 
        onInstall={() => console.log('PWA installed!')}
        onDismiss={() => console.log('Install dismissed')}
      />
    </div>
  );
}
```

### Update Notifications

```typescript
import { useUpdateNotification } from '../../components/pwa/update-notification';

function App() {
  const { NotificationComponent } = useUpdateNotification();
  
  return (
    <div>
      {/* Your app content */}
      {NotificationComponent}
    </div>
  );
}
```

### Background Sync for Try-On Jobs

```typescript
import { backgroundSync } from '../../lib/pwa/background-sync';

async function submitTryOnJob(jobData: any) {
  try {
    const response = await fetch('/api/vton', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData)
    });
    
    if (!response.ok) throw new Error('Try-on failed');
    
    return response.json();
  } catch (error) {
    // Queue for background sync
    await backgroundSync.queueTryOn(
      jobData, 
      '/api/vton',
      { method: 'POST', headers: { 'Content-Type': 'application/json' } },
      'high' // Priority
    );
    
    throw new Error('Job queued for processing when online');
  }
}
```

## iOS Safari Specific Features

### Viewport Height Fix
```css
.full-height {
  height: calc(var(--vh, 1vh) * 100);
}
```

### Safe Area Support
```css
.safe-padding {
  padding-top: var(--safe-area-top, 0);
  padding-bottom: var(--safe-area-bottom, 0);
}
```

### iOS Install Instructions
```typescript
import { pwaService } from '../../lib/pwa/sw-registration';

if (pwaService.getStatus().isIOS) {
  const instructions = pwaService.getIOSInstallInstructions();
  // Show instructions to user
}
```

## Configuration

### PWA Provider Setup

```typescript
// In app/providers.tsx
<PWAProvider 
  enableUpdateNotifications={true}  // Show update prompts
  enableInstallBanner={true}        // Show install banner
  enableBackgroundSync={true}       // Enable offline queuing
>
  {children}
</PWAProvider>
```

### Service Worker Caching

The service worker uses different caching strategies:

- **Static Assets**: Cache-first with network fallback
- **API Calls**: Network-first with cache fallback  
- **Images**: Cache-first with network fallback
- **Navigation**: Network-first with offline page fallback

## Offline Functionality

### Offline Page

When offline, users are redirected to `/offline` which shows:
- Current offline status
- Available cached content
- Pending queued operations
- Tips for offline usage

### Background Sync

Failed operations are automatically queued and retried:

1. **Uploads**: Stored with file data in IndexedDB
2. **Try-on Jobs**: Queued with job parameters
3. **Analytics**: Low-priority background sync

### Cache Management

```typescript
import { usePWA } from '../../hooks/usePWA';

const { clearCache, cacheStats } = usePWA();

// Clear specific cache type
await clearCache('images');

// View cache statistics
console.log(cacheStats); // { static: 10, images: 5, api: 3, dynamic: 2 }
```

## Performance Optimizations

### Preloading Critical Resources
```html
<link rel="preload" href="/fonts/GeistVF.woff" as="font" type="font/woff" crossOrigin="anonymous">
```

### Image Optimization
```typescript
// next.config.mjs
images: {
  formats: ['image/webp', 'image/avif'],
  deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
}
```

### Bundle Optimization
- Service worker excluded from main bundle
- Dynamic imports for PWA components
- Tree shaking enabled

## Testing PWA Features

### Development Testing

1. **Install PWA Locally**:
   ```bash
   npm run build
   npm run start
   # Open Chrome DevTools > Application > Manifest
   ```

2. **Test Offline Mode**:
   ```bash
   # In DevTools: Application > Service Workers > Offline checkbox
   ```

3. **Test Background Sync**:
   ```bash
   # Go offline, perform actions, go online
   # Check DevTools: Application > Storage > IndexedDB
   ```

### Production Testing

1. **iOS Safari**:
   - Test install prompt flow
   - Verify standalone mode
   - Check safe area handling

2. **Chrome/Edge**:
   - Test install banner
   - Verify push notifications
   - Check background sync

## Troubleshooting

### Service Worker Issues

```typescript
// Force service worker update
if ('serviceWorker' in navigator) {
  const registration = await navigator.serviceWorker.getRegistration();
  if (registration) {
    await registration.update();
  }
}
```

### iOS Install Issues

- Ensure `display: standalone` in manifest.json
- Check `apple-mobile-web-app-capable` meta tag
- Verify HTTPS in production

### Background Sync Issues

```typescript
// Check queue status
import { backgroundSync } from '../../lib/pwa/background-sync';
const stats = await backgroundSync.getQueueStats();
console.log('Queued items:', stats);
```

### Cache Issues

```typescript
// Clear all caches
await caches.keys().then(names => 
  Promise.all(names.map(name => caches.delete(name)))
);
```

## Best Practices

1. **Always handle offline scenarios gracefully**
2. **Queue important user actions for background sync**  
3. **Show clear feedback for queued operations**
4. **Test thoroughly on iOS Safari**
5. **Monitor cache sizes and cleanup regularly**
6. **Handle PWA install prompts appropriately**
7. **Provide offline fallback content**

## Security Considerations

- Service worker has access to all network requests
- IndexedDB data is stored locally and unencrypted
- Background sync queues should not store sensitive data
- Always validate queued data before processing

## Browser Support

- **Chrome/Edge**: Full PWA support
- **Firefox**: Partial support (no background sync)
- **iOS Safari**: Full support with iOS-specific handling
- **Desktop Safari**: Limited PWA support

This implementation provides a robust, production-ready PWA foundation optimized for the virtual try-on use case and iOS Safari compatibility.