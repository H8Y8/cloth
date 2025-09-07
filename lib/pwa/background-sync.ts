// Background Sync Utilities
// Handles queuing and retrying failed operations when offline

interface SyncQueueItem {
  id: string;
  type: 'upload' | 'tryon' | 'analytics';
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  priority: 'low' | 'medium' | 'high';
}

interface SyncResult {
  success: boolean;
  error?: string;
  data?: any;
}

class BackgroundSyncManager {
  private dbName = 'VTONSyncQueue';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDatabase();
  }

  // Initialize IndexedDB
  private async initDatabase(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        console.error('[Sync] Database initialization failed:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('[Sync] Database initialized successfully');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        this.createObjectStores(db);
      };
    });
  }

  // Create object stores
  private createObjectStores(db: IDBDatabase): void {
    // Upload queue
    if (!db.objectStoreNames.contains('uploads')) {
      const uploadStore = db.createObjectStore('uploads', { keyPath: 'id' });
      uploadStore.createIndex('timestamp', 'timestamp');
      uploadStore.createIndex('priority', 'priority');
      uploadStore.createIndex('retryCount', 'retryCount');
    }

    // Try-on queue
    if (!db.objectStoreNames.contains('tryons')) {
      const tryonStore = db.createObjectStore('tryons', { keyPath: 'id' });
      tryonStore.createIndex('timestamp', 'timestamp');
      tryonStore.createIndex('priority', 'priority');
      tryonStore.createIndex('retryCount', 'retryCount');
    }

    // Analytics queue
    if (!db.objectStoreNames.contains('analytics')) {
      const analyticsStore = db.createObjectStore('analytics', { keyPath: 'id' });
      analyticsStore.createIndex('timestamp', 'timestamp');
      analyticsStore.createIndex('priority', 'priority');
    }
  }

  // Queue an upload for retry
  async queueUpload(
    formData: FormData,
    endpoint: string,
    options: RequestInit = {},
    priority: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<string> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const id = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Convert FormData to serializable format
    const serializedData: Record<string, any> = {};
    const entries = Array.from(formData.entries());
    
    for (const [key, value] of entries) {
      if (value instanceof File) {
        // Store file info for later reconstruction
        serializedData[key] = {
          type: 'file',
          name: value.name,
          size: value.size,
          type: value.type,
          lastModified: value.lastModified,
          // Store as base64 for small files, or just metadata for large files
          data: value.size <= 1024 * 1024 ? await this.fileToBase64(value) : null
        };
      } else {
        serializedData[key] = value;
      }
    }

    const queueItem: SyncQueueItem = {
      id,
      type: 'upload',
      data: {
        formData: serializedData,
        endpoint,
        options: {
          ...options,
          // Remove non-serializable properties
          body: undefined,
        }
      },
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 3,
      priority
    };

    const transaction = this.db.transaction(['uploads'], 'readwrite');
    const store = transaction.objectStore('uploads');
    
    await this.promisifyRequest(store.add(queueItem));
    console.log('[Sync] Upload queued:', id);

    // Try to register background sync if service worker is available
    this.registerBackgroundSync('upload-retry');

    return id;
  }

  // Queue a try-on job for retry
  async queueTryOn(
    jobData: any,
    endpoint: string,
    options: RequestInit = {},
    priority: 'low' | 'medium' | 'high' = 'high'
  ): Promise<string> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const id = `tryon-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const queueItem: SyncQueueItem = {
      id,
      type: 'tryon',
      data: {
        jobData,
        endpoint,
        options
      },
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 5, // Higher retry count for important operations
      priority
    };

    const transaction = this.db.transaction(['tryons'], 'readwrite');
    const store = transaction.objectStore('tryons');
    
    await this.promisifyRequest(store.add(queueItem));
    console.log('[Sync] Try-on job queued:', id);

    this.registerBackgroundSync('tryon-retry');

    return id;
  }

  // Queue analytics data
  async queueAnalytics(
    analyticsData: any,
    endpoint: string,
    priority: 'low' | 'medium' | 'high' = 'low'
  ): Promise<string> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const id = `analytics-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const queueItem: SyncQueueItem = {
      id,
      type: 'analytics',
      data: {
        analyticsData,
        endpoint
      },
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 2, // Lower retry count for analytics
      priority
    };

    const transaction = this.db.transaction(['analytics'], 'readwrite');
    const store = transaction.objectStore('analytics');
    
    await this.promisifyRequest(store.add(queueItem));
    console.log('[Sync] Analytics queued:', id);

    this.registerBackgroundSync('analytics-sync');

    return id;
  }

  // Process queue when online
  async processQueue(type?: 'upload' | 'tryon' | 'analytics'): Promise<void> {
    if (!this.db || !navigator.onLine) {
      console.log('[Sync] Cannot process queue: offline or no database');
      return;
    }

    const storesToProcess = type ? [this.getStoreName(type)] : ['uploads', 'tryons', 'analytics'];

    for (const storeName of storesToProcess) {
      await this.processStoreQueue(storeName);
    }
  }

  // Process specific store queue
  private async processStoreQueue(storeName: string): Promise<void> {
    if (!this.db) return;

    try {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore('stores');
      const index = store.index('priority');
      
      // Get all items sorted by priority (high first)
      const items = await this.promisifyRequest(index.getAll());
      
      // Sort by priority and timestamp
      items.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority];
        const bPriority = priorityOrder[b.priority];
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority; // High priority first
        }
        
        return a.timestamp - b.timestamp; // Older first for same priority
      });

      for (const item of items) {
        if (item.retryCount >= item.maxRetries) {
          console.warn('[Sync] Max retries exceeded, removing item:', item.id);
          await this.promisifyRequest(store.delete(item.id));
          continue;
        }

        const result = await this.processQueueItem(item);
        
        if (result.success) {
          // Remove successful item from queue
          await this.promisifyRequest(store.delete(item.id));
          console.log('[Sync] Successfully processed:', item.id);
        } else {
          // Update retry count
          item.retryCount++;
          await this.promisifyRequest(store.put(item));
          console.log('[Sync] Retry failed, updated count:', item.id, item.retryCount);
        }
      }
    } catch (error) {
      console.error('[Sync] Failed to process queue:', error);
    }
  }

  // Process individual queue item
  private async processQueueItem(item: SyncQueueItem): Promise<SyncResult> {
    try {
      switch (item.type) {
        case 'upload':
          return await this.processUploadItem(item);
        case 'tryon':
          return await this.processTryOnItem(item);
        case 'analytics':
          return await this.processAnalyticsItem(item);
        default:
          throw new Error(`Unknown item type: ${item.type}`);
      }
    } catch (error) {
      console.error('[Sync] Failed to process item:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Process upload item
  private async processUploadItem(item: SyncQueueItem): Promise<SyncResult> {
    const { formData: serializedData, endpoint, options } = item.data;
    
    // Reconstruct FormData from serialized data
    const formData = new FormData();
    
    for (const [key, value] of Object.entries(serializedData)) {
      if (value && typeof value === 'object' && value.type === 'file') {
        if (value.data) {
          // Reconstruct file from base64
          const blob = await this.base64ToBlob(value.data, value.type);
          const file = new File([blob], value.name, {
            type: value.type,
            lastModified: value.lastModified
          });
          formData.append(key, file);
        } else {
          // File was too large, cannot reconstruct
          console.warn('[Sync] Cannot reconstruct large file:', value.name);
          return { success: false, error: 'File too large to queue' };
        }
      } else {
        formData.append(key, value as string);
      }
    }

    const response = await fetch(endpoint, {
      ...options,
      method: options.method || 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data };
  }

  // Process try-on item
  private async processTryOnItem(item: SyncQueueItem): Promise<SyncResult> {
    const { jobData, endpoint, options } = item.data;
    
    const response = await fetch(endpoint, {
      ...options,
      method: options.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      body: JSON.stringify(jobData)
    });

    if (!response.ok) {
      throw new Error(`Try-on failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data };
  }

  // Process analytics item
  private async processAnalyticsItem(item: SyncQueueItem): Promise<SyncResult> {
    const { analyticsData, endpoint } = item.data;
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(analyticsData)
    });

    if (!response.ok) {
      throw new Error(`Analytics sync failed: ${response.status} ${response.statusText}`);
    }

    return { success: true };
  }

  // Get queue statistics
  async getQueueStats(): Promise<Record<string, number>> {
    if (!this.db) {
      return {};
    }

    const stats: Record<string, number> = {};
    const storeNames = ['uploads', 'tryons', 'analytics'];

    for (const storeName of storeNames) {
      try {
        const transaction = this.db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        const count = await this.promisifyRequest(store.count());
        stats[storeName] = count;
      } catch (error) {
        console.error(`[Sync] Failed to get ${storeName} count:`, error);
        stats[storeName] = 0;
      }
    }

    return stats;
  }

  // Clear specific queue
  async clearQueue(type?: 'upload' | 'tryon' | 'analytics'): Promise<void> {
    if (!this.db) return;

    const storesToClear = type ? [this.getStoreName(type)] : ['uploads', 'tryons', 'analytics'];

    for (const storeName of storesToClear) {
      try {
        const transaction = this.db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        await this.promisifyRequest(store.clear());
        console.log('[Sync] Queue cleared:', storeName);
      } catch (error) {
        console.error(`[Sync] Failed to clear ${storeName}:`, error);
      }
    }
  }

  // Helper methods

  private getStoreName(type: string): string {
    const storeMap = {
      upload: 'uploads',
      tryon: 'tryons', 
      analytics: 'analytics'
    };
    return storeMap[type as keyof typeof storeMap] || type;
  }

  private async registerBackgroundSync(tag: string): Promise<void> {
    try {
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register(tag);
        console.log('[Sync] Background sync registered:', tag);
      }
    } catch (error) {
      console.error('[Sync] Failed to register background sync:', error);
    }
  }

  private promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private async base64ToBlob(base64: string, type: string): Promise<Blob> {
    const response = await fetch(base64);
    return response.blob();
  }

  // Cleanup resources
  destroy(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

// Export singleton instance
export const backgroundSync = new BackgroundSyncManager();

export default backgroundSync;