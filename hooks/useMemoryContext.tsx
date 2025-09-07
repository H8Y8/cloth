'use client';

import React, { createContext, useContext, useCallback, useEffect, ReactNode } from 'react';
import { useMemoryMonitor } from './useMemoryMonitor';
import { MemoryManager, IOSSafariMemoryUtils } from '@/lib/memory-utils';
import { MemoryInfo, MemoryAlert, MemoryCleanupOptions } from '@/types';

interface MemoryContextType {
  memoryInfo: MemoryInfo | null;
  currentAlert: MemoryAlert | null;
  isMonitoring: boolean;
  isIOSSafari: boolean;
  isLowMemoryDevice: boolean;
  performCleanup: (options?: Partial<MemoryCleanupOptions>) => Promise<void>;
  optimizeImageForDevice: (file: File) => Promise<Blob>;
  registerCleanupCallback: (callback: () => void) => () => void;
  getOptimalImageSettings: () => { maxWidth: number; maxHeight: number; quality: number };
  clearAlerts: () => void;
}

const MemoryContext = createContext<MemoryContextType | undefined>(undefined);

interface MemoryProviderProps {
  children: ReactNode;
  enableAutoCleanup?: boolean;
  enableAlerts?: boolean;
}

export const MemoryProvider: React.FC<MemoryProviderProps> = ({
  children,
  enableAutoCleanup = true,
  enableAlerts = true
}) => {
  const memoryMonitor = useMemoryMonitor({
    autoCleanup: enableAutoCleanup,
    enableAlerts: enableAlerts,
    // More aggressive monitoring on iOS Safari
    monitoringInterval: IOSSafariMemoryUtils.isLowMemoryDevice() ? 1500 : 2000,
    thresholds: {
      warning: IOSSafariMemoryUtils.isLowMemoryDevice() ? 60 : 70,
      critical: IOSSafariMemoryUtils.isLowMemoryDevice() ? 75 : 85,
      emergency: IOSSafariMemoryUtils.isLowMemoryDevice() ? 85 : 95
    }
  });

  const memoryManager = MemoryManager.getInstance();

  const optimizeImageForDevice = useCallback(async (file: File): Promise<Blob> => {
    const settings = IOSSafariMemoryUtils.getOptimalImageSettings();
    return IOSSafariMemoryUtils.optimizeImageForMemory(
      file,
      settings.maxWidth,
      settings.maxHeight,
      settings.quality
    );
  }, []);

  const registerCleanupCallback = useCallback((callback: () => void): () => void => {
    return memoryManager.registerCleanupCallback(callback);
  }, [memoryManager]);

  const contextValue: MemoryContextType = {
    memoryInfo: memoryMonitor.memoryInfo,
    currentAlert: memoryMonitor.currentAlert,
    isMonitoring: memoryMonitor.isMonitoring,
    isIOSSafari: memoryMonitor.isIOSSafari,
    isLowMemoryDevice: IOSSafariMemoryUtils.isLowMemoryDevice(),
    performCleanup: memoryMonitor.performCleanup,
    optimizeImageForDevice,
    registerCleanupCallback,
    getOptimalImageSettings: IOSSafariMemoryUtils.getOptimalImageSettings,
    clearAlerts: memoryMonitor.clearAlerts
  };

  // Auto-start monitoring for iOS Safari
  useEffect(() => {
    if (memoryMonitor.isIOSSafari && !memoryMonitor.isMonitoring) {
      memoryMonitor.startMonitoring();
    }
  }, [memoryMonitor]);

  return (
    <MemoryContext.Provider value={contextValue}>
      {children}
    </MemoryContext.Provider>
  );
};

export const useMemoryContext = (): MemoryContextType => {
  const context = useContext(MemoryContext);
  if (context === undefined) {
    throw new Error('useMemoryContext must be used within a MemoryProvider');
  }
  return context;
};

/**
 * HOC for components that need memory-aware behavior
 */
export function withMemoryManagement<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> {
  return function MemoryManagedComponent(props: P) {
    const { registerCleanupCallback, isLowMemoryDevice } = useMemoryContext();
    
    useEffect(() => {
      // Register cleanup callback for this component
      const unregister = registerCleanupCallback(() => {
        // Component-specific cleanup logic can be added here
        console.debug(`Cleanup triggered for ${Component.displayName || Component.name}`);
      });
      
      return unregister;
    }, [registerCleanupCallback]);

    // Pass memory context as additional props
    const enhancedProps = {
      ...props,
      isLowMemoryDevice
    } as P & { isLowMemoryDevice: boolean };

    return <Component {...enhancedProps} />;
  };
}

/**
 * Hook for components that process images
 */
export function useMemoryAwareImageProcessing() {
  const { optimizeImageForDevice, getOptimalImageSettings, performCleanup } = useMemoryContext();

  const processImage = useCallback(async (file: File): Promise<{
    optimizedBlob: Blob;
    originalSize: number;
    optimizedSize: number;
    compressionRatio: number;
  }> => {
    const originalSize = file.size;
    
    try {
      const optimizedBlob = await optimizeImageForDevice(file);
      const optimizedSize = optimizedBlob.size;
      const compressionRatio = (1 - optimizedSize / originalSize) * 100;

      return {
        optimizedBlob,
        originalSize,
        optimizedSize,
        compressionRatio
      };
    } catch (error) {
      console.error('Image optimization failed:', error);
      
      // Fallback: perform cleanup and try again with more aggressive settings
      await performCleanup();
      
      const fallbackSettings = getOptimalImageSettings();
      const moreAggressiveBlob = await IOSSafariMemoryUtils.optimizeImageForMemory(
        file,
        Math.floor(fallbackSettings.maxWidth * 0.8),
        Math.floor(fallbackSettings.maxHeight * 0.8),
        fallbackSettings.quality * 0.8
      );

      return {
        optimizedBlob: moreAggressiveBlob,
        originalSize,
        optimizedSize: moreAggressiveBlob.size,
        compressionRatio: (1 - moreAggressiveBlob.size / originalSize) * 100
      };
    }
  }, [optimizeImageForDevice, getOptimalImageSettings, performCleanup]);

  const processMultipleImages = useCallback(async (files: File[]): Promise<{
    results: Array<{
      file: File;
      optimizedBlob: Blob;
      originalSize: number;
      optimizedSize: number;
      compressionRatio: number;
    }>;
    totalOriginalSize: number;
    totalOptimizedSize: number;
    totalCompressionRatio: number;
  }> => {
    const results = [];
    let totalOriginalSize = 0;
    let totalOptimizedSize = 0;

    // Process images sequentially to avoid memory pressure
    for (const file of files) {
      const result = await processImage(file);
      results.push({
        file,
        ...result
      });
      
      totalOriginalSize += result.originalSize;
      totalOptimizedSize += result.optimizedSize;

      // Cleanup between images if processing multiple files
      if (files.length > 1) {
        await performCleanup({ clearTempData: true });
      }
    }

    const totalCompressionRatio = (1 - totalOptimizedSize / totalOriginalSize) * 100;

    return {
      results,
      totalOriginalSize,
      totalOptimizedSize,
      totalCompressionRatio
    };
  }, [processImage, performCleanup]);

  return {
    processImage,
    processMultipleImages,
    getOptimalImageSettings
  };
}

/**
 * Hook for monitoring memory during specific operations
 */
export function useMemoryAwareOperation() {
  const { memoryInfo, performCleanup, currentAlert } = useMemoryContext();

  const executeWithMemoryCheck = useCallback(async <T>(
    operation: () => Promise<T>,
    options: {
      cleanupBefore?: boolean;
      cleanupAfter?: boolean;
      memoryThreshold?: number; // percentage
      onMemoryWarning?: (usedPercent: number) => void;
    } = {}
  ): Promise<T> => {
    const {
      cleanupBefore = false,
      cleanupAfter = true,
      memoryThreshold = 80,
      onMemoryWarning
    } = options;

    // Check memory before operation
    if (memoryInfo && memoryInfo.usedPercent > memoryThreshold) {
      if (onMemoryWarning) {
        onMemoryWarning(memoryInfo.usedPercent);
      }
      
      if (cleanupBefore) {
        await performCleanup();
      }
    }

    try {
      const result = await operation();
      
      // Cleanup after successful operation
      if (cleanupAfter) {
        await performCleanup({ clearTempData: true });
      }
      
      return result;
    } catch (error) {
      // Cleanup on error as well
      await performCleanup();
      throw error;
    }
  }, [memoryInfo, performCleanup]);

  return {
    executeWithMemoryCheck,
    currentMemoryUsage: memoryInfo?.usedPercent || 0,
    hasMemoryWarning: currentAlert?.level === 'warning',
    hasMemoryCritical: currentAlert?.level === 'critical' || currentAlert?.level === 'emergency'
  };
}