'use client'

import { useState, useEffect, useCallback } from 'react';
import { pwaService } from '../lib/pwa/sw-registration';
import { backgroundSync } from '../lib/pwa/background-sync';
import { useAppStore } from '../stores/app-state';

export interface PWAStatus {
  isInstalled: boolean;
  isStandalone: boolean;
  isOnline: boolean;
  isIOS: boolean;
  canInstall: boolean;
  updateAvailable: boolean;
  installPromptAvailable: boolean;
  hasServiceWorker: boolean;
  isLoading: boolean;
}

export interface CacheStats {
  static: number;
  dynamic: number;
  api: number;
  images: number;
  total: number;
}

export interface QueueStats {
  uploads: number;
  tryons: number;
  analytics: number;
  total: number;
}

export function usePWA() {
  const [status, setStatus] = useState<PWAStatus>({
    isInstalled: false,
    isStandalone: false,
    isOnline: navigator.onLine,
    isIOS: false,
    canInstall: false,
    updateAvailable: false,
    installPromptAvailable: false,
    hasServiceWorker: false,
    isLoading: true,
  });

  const [cacheStats, setCacheStats] = useState<CacheStats>({
    static: 0,
    dynamic: 0,
    api: 0,
    images: 0,
    total: 0,
  });

  const [queueStats, setQueueStats] = useState<QueueStats>({
    uploads: 0,
    tryons: 0,
    analytics: 0,
    total: 0,
  });

  const setOnlineStatus = useAppStore((state) => state.setOnlineStatus);

  // Update PWA status
  const updateStatus = useCallback(async () => {
    try {
      const pwaStatus = pwaService.getStatus();
      const hasServiceWorker = 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
      
      setStatus({
        isInstalled: pwaStatus.isInstalled,
        isStandalone: pwaStatus.isStandalone,
        isOnline: pwaStatus.isOnline,
        isIOS: pwaStatus.isIOS,
        canInstall: pwaService.canInstall(),
        updateAvailable: pwaStatus.updateAvailable,
        installPromptAvailable: !!pwaStatus.installPromptEvent,
        hasServiceWorker,
        isLoading: false,
      });

      // Update global online status
      setOnlineStatus(pwaStatus.isOnline);
    } catch (error) {
      console.error('[PWA] Failed to update status:', error);
      setStatus(prev => ({ ...prev, isLoading: false }));
    }
  }, [setOnlineStatus]);

  // Update cache statistics
  const updateCacheStats = useCallback(async () => {
    try {
      const stats = await pwaService.getCacheStats();
      const total = Object.values(stats).reduce((sum, count) => sum + count, 0);
      
      setCacheStats({
        static: stats['vton-ai-v1.0.0-static'] || 0,
        dynamic: stats['vton-ai-v1.0.0-dynamic'] || 0,
        api: stats['vton-ai-v1.0.0-api'] || 0,
        images: stats['vton-ai-v1.0.0-images'] || 0,
        total,
      });
    } catch (error) {
      console.error('[PWA] Failed to update cache stats:', error);
    }
  }, []);

  // Update queue statistics
  const updateQueueStats = useCallback(async () => {
    try {
      const stats = await backgroundSync.getQueueStats();
      const total = Object.values(stats).reduce((sum, count) => sum + count, 0);
      
      setQueueStats({
        uploads: stats.uploads || 0,
        tryons: stats.tryons || 0,
        analytics: stats.analytics || 0,
        total,
      });
    } catch (error) {
      console.error('[PWA] Failed to update queue stats:', error);
    }
  }, []);

  // Initialize and setup listeners
  useEffect(() => {
    updateStatus();
    updateCacheStats();
    updateQueueStats();

    // Listen for online/offline events
    const handleOnline = () => {
      setStatus(prev => ({ ...prev, isOnline: true }));
      setOnlineStatus(true);
    };

    const handleOffline = () => {
      setStatus(prev => ({ ...prev, isOnline: false }));
      setOnlineStatus(false);
    };

    // Listen for PWA install events
    const handleBeforeInstallPrompt = () => {
      setStatus(prev => ({ 
        ...prev, 
        installPromptAvailable: true,
        canInstall: true 
      }));
    };

    const handleAppInstalled = () => {
      setStatus(prev => ({ 
        ...prev, 
        isInstalled: true,
        canInstall: false,
        installPromptAvailable: false 
      }));
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Listen for service worker updates
    const unsubscribeUpdate = pwaService.onUpdateAvailable(() => {
      setStatus(prev => ({ ...prev, updateAvailable: true }));
    });

    // Listen for online status changes from PWA service
    const unsubscribeOnline = pwaService.onOnlineStatusChange((isOnline) => {
      setStatus(prev => ({ ...prev, isOnline }));
      setOnlineStatus(isOnline);
    });

    // Update stats periodically
    const statsInterval = setInterval(() => {
      updateCacheStats();
      updateQueueStats();
    }, 30000); // Every 30 seconds

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      unsubscribeUpdate();
      unsubscribeOnline();
      clearInterval(statsInterval);
    };
  }, [updateStatus, updateCacheStats, updateQueueStats, setOnlineStatus]);

  // Install PWA
  const install = useCallback(async (): Promise<boolean> => {
    try {
      const success = await pwaService.showInstallPrompt();
      if (success) {
        setStatus(prev => ({ 
          ...prev, 
          isInstalled: true,
          canInstall: false,
          installPromptAvailable: false 
        }));
      }
      return success;
    } catch (error) {
      console.error('[PWA] Install failed:', error);
      return false;
    }
  }, []);

  // Apply available update
  const applyUpdate = useCallback(async (): Promise<void> => {
    try {
      await pwaService.applyUpdate();
      setStatus(prev => ({ ...prev, updateAvailable: false }));
    } catch (error) {
      console.error('[PWA] Update failed:', error);
      throw error;
    }
  }, []);

  // Clear specific cache
  const clearCache = useCallback(async (cacheType: 'static' | 'dynamic' | 'api' | 'images'): Promise<void> => {
    try {
      await pwaService.clearCache(cacheType);
      await updateCacheStats();
    } catch (error) {
      console.error('[PWA] Cache clear failed:', error);
      throw error;
    }
  }, [updateCacheStats]);

  // Clear all caches
  const clearAllCaches = useCallback(async (): Promise<void> => {
    try {
      await Promise.all([
        pwaService.clearCache('static'),
        pwaService.clearCache('dynamic'),
        pwaService.clearCache('api'),
        pwaService.clearCache('images'),
      ]);
      await updateCacheStats();
    } catch (error) {
      console.error('[PWA] Clear all caches failed:', error);
      throw error;
    }
  }, [updateCacheStats]);

  // Process background sync queue
  const processQueue = useCallback(async (type?: 'upload' | 'tryon' | 'analytics'): Promise<void> => {
    if (!status.isOnline) {
      throw new Error('Cannot process queue while offline');
    }

    try {
      await backgroundSync.processQueue(type);
      await updateQueueStats();
    } catch (error) {
      console.error('[PWA] Queue processing failed:', error);
      throw error;
    }
  }, [status.isOnline, updateQueueStats]);

  // Clear background sync queue
  const clearQueue = useCallback(async (type?: 'upload' | 'tryon' | 'analytics'): Promise<void> => {
    try {
      await backgroundSync.clearQueue(type);
      await updateQueueStats();
    } catch (error) {
      console.error('[PWA] Queue clear failed:', error);
      throw error;
    }
  }, [updateQueueStats]);

  // Queue upload for retry
  const queueUpload = useCallback(async (
    formData: FormData,
    endpoint: string,
    options?: RequestInit,
    priority?: 'low' | 'medium' | 'high'
  ): Promise<string> => {
    try {
      const id = await backgroundSync.queueUpload(formData, endpoint, options, priority);
      await updateQueueStats();
      return id;
    } catch (error) {
      console.error('[PWA] Upload queue failed:', error);
      throw error;
    }
  }, [updateQueueStats]);

  // Queue try-on job for retry
  const queueTryOn = useCallback(async (
    jobData: any,
    endpoint: string,
    options?: RequestInit,
    priority?: 'low' | 'medium' | 'high'
  ): Promise<string> => {
    try {
      const id = await backgroundSync.queueTryOn(jobData, endpoint, options, priority);
      await updateQueueStats();
      return id;
    } catch (error) {
      console.error('[PWA] Try-on queue failed:', error);
      throw error;
    }
  }, [updateQueueStats]);

  // Send message to service worker
  const sendMessage = useCallback(async (message: any): Promise<any> => {
    try {
      return await pwaService.sendMessage(message);
    } catch (error) {
      console.error('[PWA] Message send failed:', error);
      throw error;
    }
  }, []);

  // Get iOS install instructions
  const getIOSInstallInstructions = useCallback(() => {
    return pwaService.getIOSInstallInstructions();
  }, []);

  // Check if device supports PWA features
  const getCapabilities = useCallback(() => {
    return {
      serviceWorker: 'serviceWorker' in navigator,
      pushNotifications: 'PushManager' in window && 'serviceWorker' in navigator,
      backgroundSync: 'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype,
      indexedDB: 'indexedDB' in window,
      cacheAPI: 'caches' in window,
      webShare: 'share' in navigator,
      webShareTarget: 'serviceWorker' in navigator,
      installPrompt: 'beforeinstallprompt' in window || status.isIOS,
    };
  }, [status.isIOS]);

  // Refresh all data
  const refresh = useCallback(async (): Promise<void> => {
    await Promise.all([
      updateStatus(),
      updateCacheStats(),
      updateQueueStats(),
    ]);
  }, [updateStatus, updateCacheStats, updateQueueStats]);

  return {
    // Status
    status,
    cacheStats,
    queueStats,
    
    // Actions
    install,
    applyUpdate,
    clearCache,
    clearAllCaches,
    processQueue,
    clearQueue,
    queueUpload,
    queueTryOn,
    sendMessage,
    refresh,
    
    // Utilities
    getIOSInstallInstructions,
    getCapabilities,
    
    // Raw services (for advanced usage)
    pwaService,
    backgroundSync,
  };
}