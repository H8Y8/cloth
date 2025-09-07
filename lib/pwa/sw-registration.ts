// Service Worker Registration and Update Management
// Handles PWA installation, updates, and offline functionality

interface UpdateAvailableCallback {
  (registration: ServiceWorkerRegistration): void;
}

interface InstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  prompt(): Promise<void>;
}

interface PWAManager {
  registration: ServiceWorkerRegistration | null;
  isInstalled: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  isOnline: boolean;
  updateAvailable: boolean;
  installPromptEvent: InstallPromptEvent | null;
}

class PWAService {
  private manager: PWAManager = {
    registration: null,
    isInstalled: false,
    isStandalone: false,
    isIOS: false,
    isOnline: navigator.onLine,
    updateAvailable: false,
    installPromptEvent: null,
  };

  private updateCallbacks: UpdateAvailableCallback[] = [];
  private onlineCallbacks: Array<(isOnline: boolean) => void> = [];

  constructor() {
    this.detectEnvironment();
    this.setupEventListeners();
  }

  // Initialize PWA service
  async initialize(): Promise<void> {
    if (!('serviceWorker' in navigator)) {
      console.warn('[PWA] Service workers not supported');
      return;
    }

    try {
      await this.registerServiceWorker();
      this.setupUpdateHandling();
      this.setupInstallPrompt();
      console.log('[PWA] Service initialized successfully');
    } catch (error) {
      console.error('[PWA] Initialization failed:', error);
    }
  }

  // Register service worker
  private async registerServiceWorker(): Promise<void> {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none', // Always check for updates
      });

      this.manager.registration = registration;
      console.log('[PWA] Service worker registered:', registration.scope);

      // Check for immediate updates
      if (registration.waiting) {
        this.handleUpdateAvailable(registration);
      }

      // Handle different registration states
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              this.handleUpdateAvailable(registration);
            }
          });
        }
      });

      // Handle controller changes
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        console.log('[PWA] Controller changed, reloading page');
        window.location.reload();
      });

    } catch (error) {
      console.error('[PWA] Service worker registration failed:', error);
    }
  }

  // Handle service worker updates
  private setupUpdateHandling(): void {
    if (!this.manager.registration) return;

    // Check for updates every 30 seconds when app is visible
    const checkForUpdates = async () => {
      if (!document.hidden && this.manager.registration) {
        try {
          await this.manager.registration.update();
        } catch (error) {
          console.error('[PWA] Update check failed:', error);
        }
      }
    };

    setInterval(checkForUpdates, 30000);

    // Check for updates when app becomes visible
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        checkForUpdates();
      }
    });
  }

  // Handle app install prompt
  private setupInstallPrompt(): void {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.manager.installPromptEvent = e as InstallPromptEvent;
      console.log('[PWA] Install prompt available');
    });

    // Handle iOS install detection
    window.addEventListener('appinstalled', () => {
      this.manager.isInstalled = true;
      this.manager.installPromptEvent = null;
      console.log('[PWA] App installed successfully');
    });
  }

  // Detect PWA environment
  private detectEnvironment(): void {
    // Only run in browser environment
    if (typeof window === 'undefined') {
      this.manager.isStandalone = false;
      this.manager.isIOS = false;
      this.manager.isInstalled = false;
      return;
    }

    // Check if running as standalone app
    this.manager.isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                                 (window.navigator as any).standalone ||
                                 document.referrer.includes('android-app://');

    // Detect iOS
    this.manager.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;

    // Check if already installed
    this.manager.isInstalled = this.manager.isStandalone;

    console.log('[PWA] Environment detected:', {
      isStandalone: this.manager.isStandalone,
      isIOS: this.manager.isIOS,
      isInstalled: this.manager.isInstalled,
    });
  }

  // Setup network and other event listeners
  private setupEventListeners(): void {
    // Only run in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    // Network status
    window.addEventListener('online', () => {
      this.manager.isOnline = true;
      this.notifyOnlineCallbacks(true);
      console.log('[PWA] Back online');
    });

    window.addEventListener('offline', () => {
      this.manager.isOnline = false;
      this.notifyOnlineCallbacks(false);
      console.log('[PWA] Gone offline');
    });

    // iOS viewport height fix
    if (this.manager.isIOS) {
      this.fixIOSViewportHeight();
      window.addEventListener('resize', this.fixIOSViewportHeight);
      window.addEventListener('orientationchange', this.fixIOSViewportHeight);
    }
  }

  // Fix iOS viewport height issues
  private fixIOSViewportHeight = (): void => {
    if (typeof window === 'undefined') return;
    
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', `${vh}px`);
  };

  // Handle update available
  private handleUpdateAvailable(registration: ServiceWorkerRegistration): void {
    this.manager.updateAvailable = true;
    this.updateCallbacks.forEach(callback => callback(registration));
  }

  // Notify online status callbacks
  private notifyOnlineCallbacks(isOnline: boolean): void {
    this.onlineCallbacks.forEach(callback => callback(isOnline));
  }

  // Public API methods

  // Get current PWA status
  getStatus(): PWAManager {
    return { ...this.manager };
  }

  // Show install prompt
  async showInstallPrompt(): Promise<boolean> {
    if (!this.manager.installPromptEvent) {
      console.warn('[PWA] No install prompt available');
      return false;
    }

    try {
      await this.manager.installPromptEvent.prompt();
      const { outcome } = await this.manager.installPromptEvent.userChoice;
      
      if (outcome === 'accepted') {
        this.manager.isInstalled = true;
        console.log('[PWA] Install prompt accepted');
        return true;
      } else {
        console.log('[PWA] Install prompt dismissed');
        return false;
      }
    } catch (error) {
      console.error('[PWA] Install prompt failed:', error);
      return false;
    }
  }

  // Apply service worker update
  async applyUpdate(): Promise<void> {
    if (!this.manager.registration?.waiting) {
      console.warn('[PWA] No pending update available');
      return;
    }

    try {
      // Send skip waiting message to service worker
      this.manager.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      console.log('[PWA] Update applied');
    } catch (error) {
      console.error('[PWA] Failed to apply update:', error);
    }
  }

  // Subscribe to update notifications
  onUpdateAvailable(callback: UpdateAvailableCallback): () => void {
    this.updateCallbacks.push(callback);
    return () => {
      const index = this.updateCallbacks.indexOf(callback);
      if (index > -1) {
        this.updateCallbacks.splice(index, 1);
      }
    };
  }

  // Subscribe to online status changes
  onOnlineStatusChange(callback: (isOnline: boolean) => void): () => void {
    this.onlineCallbacks.push(callback);
    return () => {
      const index = this.onlineCallbacks.indexOf(callback);
      if (index > -1) {
        this.onlineCallbacks.splice(index, 1);
      }
    };
  }

  // Send message to service worker
  async sendMessage(message: any): Promise<any> {
    if (!navigator.serviceWorker.controller) {
      throw new Error('No active service worker');
    }

    return new Promise((resolve, reject) => {
      const messageChannel = new MessageChannel();
      
      messageChannel.port1.onmessage = (event) => {
        if (event.data.error) {
          reject(new Error(event.data.error));
        } else {
          resolve(event.data);
        }
      };

      navigator.serviceWorker.controller.postMessage(message, [messageChannel.port2]);

      // Timeout after 10 seconds
      setTimeout(() => {
        reject(new Error('Service worker message timeout'));
      }, 10000);
    });
  }

  // Queue data for background sync
  async queueForBackgroundSync(type: 'upload' | 'tryon', data: any): Promise<void> {
    try {
      await this.sendMessage({
        type: type === 'upload' ? 'QUEUE_UPLOAD' : 'QUEUE_TRYON',
        data
      });
      console.log('[PWA] Data queued for background sync:', type);
    } catch (error) {
      console.error('[PWA] Failed to queue data for background sync:', error);
      throw error;
    }
  }

  // Clear specific cache
  async clearCache(cacheType: 'static' | 'dynamic' | 'api' | 'images'): Promise<void> {
    try {
      await this.sendMessage({
        type: 'CLEAR_CACHE',
        data: { cacheType }
      });
      console.log('[PWA] Cache cleared:', cacheType);
    } catch (error) {
      console.error('[PWA] Failed to clear cache:', error);
      throw error;
    }
  }

  // Get cache statistics
  async getCacheStats(): Promise<any> {
    try {
      const cacheNames = await caches.keys();
      const stats: Record<string, number> = {};

      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        stats[cacheName] = keys.length;
      }

      return stats;
    } catch (error) {
      console.error('[PWA] Failed to get cache stats:', error);
      return {};
    }
  }

  // Check if device can install PWA
  canInstall(): boolean {
    return !this.manager.isInstalled && (
      !!this.manager.installPromptEvent || 
      this.manager.isIOS
    );
  }

  // Get installation instructions for iOS
  getIOSInstallInstructions(): string[] {
    if (!this.manager.isIOS) return [];
    
    return [
      'Tap the Share button at the bottom of the screen',
      'Scroll down and tap "Add to Home Screen"',
      'Tap "Add" to install the app',
      'The app will appear on your home screen'
    ];
  }

  // Cleanup resources
  destroy(): void {
    this.updateCallbacks.length = 0;
    this.onlineCallbacks.length = 0;
    
    if (this.manager.isIOS) {
      window.removeEventListener('resize', this.fixIOSViewportHeight);
      window.removeEventListener('orientationchange', this.fixIOSViewportHeight);
    }
  }
}

// Export singleton instance
export const pwaService = new PWAService();

// Initialize PWA service when module is loaded
if (typeof window !== 'undefined') {
  pwaService.initialize().catch(console.error);
}

export default pwaService;