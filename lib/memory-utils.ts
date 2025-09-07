'use client';

import { MemoryCleanupOptions } from '@/types';

/**
 * Memory management utilities specifically optimized for iOS Safari
 */

export class MemoryManager {
  private static instance: MemoryManager;
  private blobUrls: Set<string> = new Set();
  private cleanupCallbacks: Array<() => void> = [];
  private imageCache: Map<string, HTMLImageElement> = new Map();
  private canvasPool: HTMLCanvasElement[] = [];
  
  private constructor() {
    // Singleton pattern
    if (typeof window !== 'undefined') {
      // Track blob URLs globally
      (window as any).__memoryManager = this;
      
      // Listen for memory pressure events (iOS Safari specific)
      if ('onmemorywarning' in window) {
        window.addEventListener('memorywarning', this.handleMemoryWarning.bind(this));
      }
      
      // Listen for page visibility changes to cleanup when hidden
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.performLightweightCleanup();
        }
      });
      
      // Listen for beforeunload to cleanup
      window.addEventListener('beforeunload', () => {
        this.performFullCleanup();
      });
    }
  }
  
  static getInstance(): MemoryManager {
    if (!MemoryManager.instance) {
      MemoryManager.instance = new MemoryManager();
    }
    return MemoryManager.instance;
  }
  
  /**
   * Register a blob URL for automatic cleanup
   */
  registerBlobUrl(url: string): void {
    this.blobUrls.add(url);
  }
  
  /**
   * Revoke a specific blob URL
   */
  revokeBlobUrl(url: string): void {
    if (this.blobUrls.has(url)) {
      URL.revokeObjectURL(url);
      this.blobUrls.delete(url);
    }
  }
  
  /**
   * Revoke all registered blob URLs
   */
  revokeAllBlobUrls(): void {
    this.blobUrls.forEach(url => URL.revokeObjectURL(url));
    this.blobUrls.clear();
  }
  
  /**
   * Register a cleanup callback to be called during memory cleanup
   */
  registerCleanupCallback(callback: () => void): () => void {
    this.cleanupCallbacks.push(callback);
    
    // Return unregister function
    return () => {
      const index = this.cleanupCallbacks.indexOf(callback);
      if (index > -1) {
        this.cleanupCallbacks.splice(index, 1);
      }
    };
  }
  
  /**
   * Get a canvas from the pool or create a new one
   */
  getCanvas(width: number, height: number): HTMLCanvasElement {
    // Try to reuse an existing canvas
    const availableCanvas = this.canvasPool.find(canvas => 
      !canvas.dataset.inUse && 
      canvas.width >= width && 
      canvas.height >= height
    );
    
    if (availableCanvas) {
      availableCanvas.dataset.inUse = 'true';
      // Clear the canvas
      const ctx = availableCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, availableCanvas.width, availableCanvas.height);
      }
      return availableCanvas;
    }
    
    // Create a new canvas
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.dataset.inUse = 'true';
    this.canvasPool.push(canvas);
    
    return canvas;
  }
  
  /**
   * Return a canvas to the pool
   */
  returnCanvas(canvas: HTMLCanvasElement): void {
    canvas.dataset.inUse = 'false';
    
    // If pool is getting too large, remove oldest canvases
    if (this.canvasPool.length > 10) {
      const unusedCanvases = this.canvasPool.filter(c => c.dataset.inUse !== 'true');
      if (unusedCanvases.length > 5) {
        // Remove half of unused canvases
        const toRemove = unusedCanvases.slice(0, Math.floor(unusedCanvases.length / 2));
        toRemove.forEach(c => {
          const index = this.canvasPool.indexOf(c);
          if (index > -1) {
            this.canvasPool.splice(index, 1);
          }
        });
      }
    }
  }
  
  /**
   * Cache an image for reuse
   */
  cacheImage(url: string, image: HTMLImageElement): void {
    // Limit cache size to prevent memory bloat
    if (this.imageCache.size > 20) {
      // Remove oldest entries
      const firstKey = this.imageCache.keys().next().value;
      if (firstKey) {
        this.imageCache.delete(firstKey);
      }
    }
    
    this.imageCache.set(url, image);
  }
  
  /**
   * Get cached image
   */
  getCachedImage(url: string): HTMLImageElement | undefined {
    return this.imageCache.get(url);
  }
  
  /**
   * Clear image cache
   */
  clearImageCache(): void {
    this.imageCache.clear();
  }
  
  /**
   * Handle iOS Safari memory warning
   */
  private handleMemoryWarning(): void {
    console.warn('iOS Safari memory warning received - performing emergency cleanup');
    this.performFullCleanup();
  }
  
  /**
   * Lightweight cleanup for when page becomes hidden
   */
  private performLightweightCleanup(): void {
    // Clear temporary data but keep essential caches
    this.revokeAllBlobUrls();
    
    // Clear unused canvases
    const unusedCanvases = this.canvasPool.filter(c => c.dataset.inUse !== 'true');
    unusedCanvases.forEach(canvas => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });
  }
  
  /**
   * Full cleanup for page unload or emergency situations
   */
  private performFullCleanup(): void {
    // Revoke all blob URLs
    this.revokeAllBlobUrls();
    
    // Clear all caches
    this.clearImageCache();
    
    // Clear all canvases
    this.canvasPool.forEach(canvas => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });
    this.canvasPool.length = 0;
    
    // Call registered cleanup callbacks
    this.cleanupCallbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('Cleanup callback failed:', error);
      }
    });
  }
}

/**
 * iOS Safari specific memory utilities
 */
export const IOSSafariMemoryUtils = {
  /**
   * Check if current device is likely low-memory iOS device
   */
  isLowMemoryDevice(): boolean {
    if (typeof window === 'undefined') return false;
    
    const userAgent = window.navigator.userAgent;
    
    // Check for older iOS devices with limited memory
    const lowMemoryPatterns = [
      /iPhone[67]/, // iPhone 6/6s series
      /iPhone SE/, // iPhone SE 1st gen
      /iPad[45]/, // iPad 4th/5th gen
      /iPad Air[^2]/, // iPad Air 1st gen (not Air 2)
    ];
    
    return lowMemoryPatterns.some(pattern => pattern.test(userAgent));
  },
  
  /**
   * Get optimal image processing settings based on device memory
   */
  getOptimalImageSettings(): { maxWidth: number; maxHeight: number; quality: number } {
    const isLowMemory = IOSSafariMemoryUtils.isLowMemoryDevice();
    
    if (isLowMemory) {
      return {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.7
      };
    }
    
    return {
      maxWidth: 1280,
      maxHeight: 1280,
      quality: 0.85
    };
  },
  
  /**
   * Optimize image for iOS Safari memory constraints
   */
  async optimizeImageForMemory(
    file: File, 
    maxWidth: number = 1280, 
    maxHeight: number = 1280, 
    quality: number = 0.85
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const memoryManager = MemoryManager.getInstance();
      
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = memoryManager.getCanvas(maxWidth, maxHeight);
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject(new Error('Could not get canvas context'));
            return;
          }
          
          // Calculate optimal dimensions
          let { width, height } = img;
          
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width *= ratio;
            height *= ratio;
          }
          
          // Set canvas size to actual dimensions needed
          canvas.width = width;
          canvas.height = height;
          
          // Draw and compress
          ctx.drawImage(img, 0, 0, width, height);
          
          canvas.toBlob(
            (blob) => {
              memoryManager.returnCanvas(canvas);
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Failed to create optimized blob'));
              }
            },
            'image/jpeg',
            quality
          );
        } catch (error) {
          reject(error);
        }
      };
      
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
      
      // Register blob URL for cleanup
      memoryManager.registerBlobUrl(img.src);
    });
  },
  
  /**
   * Monitor memory usage and trigger cleanup if needed
   */
  monitorAndCleanup(): void {
    if (typeof window === 'undefined') return;
    
    const checkMemory = () => {
      const performance = (window.performance as any);
      if (!performance?.memory) return;
      
      const usedPercent = (performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100;
      
      if (usedPercent > 85) {
        console.warn(`High memory usage detected: ${usedPercent.toFixed(1)}%`);
        MemoryManager.getInstance().revokeAllBlobUrls();
        
        // Force garbage collection attempt
        if (performance.memory.usedJSHeapSize > performance.memory.totalJSHeapSize * 0.9) {
          // Create and discard objects to encourage GC
          for (let i = 0; i < 5; i++) {
            const temp = new Array(100000).fill(0);
            temp.length = 0;
          }
        }
      }
    };
    
    // Check memory every 5 seconds
    setInterval(checkMemory, 5000);
  }
};

/**
 * Enhanced cleanup function with iOS Safari optimizations
 */
export async function performEnhancedMemoryCleanup(options: Partial<MemoryCleanupOptions> = {}): Promise<void> {
  const memoryManager = MemoryManager.getInstance();
  
  const defaultOptions: MemoryCleanupOptions = {
    clearImageCache: true,
    clearResultsCache: true,
    clearTempData: true,
    clearEventListeners: false,
    forceGarbageCollection: true
  };
  
  const cleanupOptions = { ...defaultOptions, ...options };
  
  try {
    // Revoke all blob URLs
    memoryManager.revokeAllBlobUrls();
    
    // Clear image cache
    if (cleanupOptions.clearImageCache) {
      memoryManager.clearImageCache();
      
      // Clear any img elements with blob/data URLs
      const images = document.querySelectorAll('img');
      images.forEach(img => {
        if (img.src.startsWith('blob:') || img.src.startsWith('data:')) {
          img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // 1x1 transparent gif
        }
      });
      
      // Clear canvas contexts
      const canvases = document.querySelectorAll('canvas');
      canvases.forEach(canvas => {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      });
    }
    
    // Clear storage caches
    if (cleanupOptions.clearResultsCache) {
      try {
        // Clear localStorage items related to the app
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.includes('tryon-') || key.includes('result-') || key.includes('cache-') || key.includes('image-'))) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
        
        // Clear sessionStorage
        sessionStorage.clear();
        
        // Clear IndexedDB if used
        if ('indexedDB' in window) {
          // Note: This is a simplified approach - in practice you'd want to be more selective
          const clearIndexedDB = async (dbName: string) => {
            return new Promise<void>((resolve) => {
              const deleteReq = indexedDB.deleteDatabase(dbName);
              deleteReq.onsuccess = () => resolve();
              deleteReq.onerror = () => resolve(); // Continue even if delete fails
            });
          };
          
          // Clear common cache database names
          await clearIndexedDB('cache-db');
          await clearIndexedDB('image-cache');
        }
      } catch (error) {
        console.warn('Storage cleanup failed:', error);
      }
    }
    
    // Force garbage collection
    if (cleanupOptions.forceGarbageCollection) {
      // iOS Safari specific memory pressure techniques
      for (let i = 0; i < 10; i++) {
        const largeArray = new Array(500000).fill(Math.random());
        largeArray.splice(0, largeArray.length);
      }
      
      // Create and release large objects to encourage GC
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 2048;
      tempCanvas.height = 2048;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.createImageData(2048, 2048);
      }
      
      // Force DOM cleanup
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = new Array(10000).fill('<span>temp</span>').join('');
      tempDiv.innerHTML = '';
    }
    
    // Small delay to allow cleanup to take effect
    await new Promise(resolve => setTimeout(resolve, 200));
    
    console.info('Enhanced memory cleanup completed');
    
  } catch (error) {
    console.error('Enhanced memory cleanup failed:', error);
    throw error;
  }
}

/**
 * Memory-aware image loading utility
 */
export function loadImageWithMemoryManagement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const memoryManager = MemoryManager.getInstance();
    
    // Check if image is already cached
    const cachedImage = memoryManager.getCachedImage(src);
    if (cachedImage) {
      resolve(cachedImage);
      return;
    }
    
    const img = new Image();
    
    img.onload = () => {
      memoryManager.cacheImage(src, img);
      resolve(img);
    };
    
    img.onerror = (error) => {
      reject(new Error(`Failed to load image: ${src}`));
    };
    
    // Set cross-origin if needed
    if (src.startsWith('http') && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    
    img.src = src;
  });
}

// Initialize memory manager and monitoring for iOS Safari
if (typeof window !== 'undefined') {
  const userAgent = window.navigator.userAgent;
  const isIOSSafari = /iPad|iPhone|iPod/.test(userAgent) && /Safari/.test(userAgent) && !/CriOS|FxiOS|OPiOS/.test(userAgent);
  
  if (isIOSSafari) {
    // Initialize memory manager
    MemoryManager.getInstance();
    
    // Start memory monitoring
    IOSSafariMemoryUtils.monitorAndCleanup();
    
    console.info('iOS Safari memory management initialized');
  }
}