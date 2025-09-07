'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { 
  MemoryInfo, 
  MemoryAlert, 
  MemoryPattern, 
  MemoryCleanupOptions,
  MemoryMonitoringConfig,
  MemoryThresholds
} from '@/types';

// Default configuration optimized for iOS Safari
const DEFAULT_CONFIG: MemoryMonitoringConfig = {
  thresholds: {
    warning: 70,    // 70% of available memory
    critical: 85,   // 85% of available memory  
    emergency: 95   // 95% of available memory - immediate cleanup needed
  },
  monitoringInterval: 2000,        // Check every 2 seconds
  patternDetectionWindow: 20,      // Keep 20 samples for trend analysis
  autoCleanup: true,              // Enable automatic cleanup
  enableAlerts: true,             // Enable alert notifications
  enableLogging: process.env.NODE_ENV === 'development' // Log in development only
};

// iOS Safari specific memory limits and detection
const IOS_SAFARI_LIMITS = {
  // Estimated limits based on iOS device models
  iPhone_SE: 512 * 1024 * 1024,      // 512MB
  iPhone_8: 768 * 1024 * 1024,       // 768MB  
  iPhone_X: 1024 * 1024 * 1024,      // 1GB
  iPhone_12: 1536 * 1024 * 1024,     // 1.5GB
  iPhone_14: 2048 * 1024 * 1024,     // 2GB
  iPad: 2048 * 1024 * 1024,          // 2GB+
  iPad_Pro: 4096 * 1024 * 1024       // 4GB+
};

interface UseMemoryMonitorReturn {
  memoryInfo: MemoryInfo | null;
  currentAlert: MemoryAlert | null;
  memoryPatterns: MemoryPattern[];
  isMonitoring: boolean;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  performCleanup: (options?: Partial<MemoryCleanupOptions>) => Promise<void>;
  clearAlerts: () => void;
  getMemoryReport: () => string;
  isIOSSafari: boolean;
  estimatedDeviceMemoryLimit: number;
}

export function useMemoryMonitor(config?: Partial<MemoryMonitoringConfig>): UseMemoryMonitorReturn {
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };
  
  const [memoryInfo, setMemoryInfo] = useState<MemoryInfo | null>(null);
  const [currentAlert, setCurrentAlert] = useState<MemoryAlert | null>(null);
  const [memoryPatterns, setMemoryPatterns] = useState<MemoryPattern[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  
  const intervalRef = useRef<NodeJS.Timeout>();
  const alertTimeoutRef = useRef<NodeJS.Timeout>();
  const cleanupInProgressRef = useRef(false);
  
  // Detect iOS Safari
  const isIOSSafari = useCallback(() => {
    if (typeof window === 'undefined') return false;
    
    const userAgent = window.navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(userAgent);
    const isSafari = /Safari/.test(userAgent) && !/CriOS|FxiOS|OPiOS|mercury/.test(userAgent);
    
    return isIOS && isSafari;
  }, []);

  // Estimate device memory limit based on user agent
  const estimateDeviceMemoryLimit = useCallback((): number => {
    if (typeof window === 'undefined') return IOS_SAFARI_LIMITS.iPhone_12;
    
    const userAgent = window.navigator.userAgent;
    
    // Try to get actual device memory if available (newer browsers)
    if ('deviceMemory' in navigator) {
      const deviceMemory = (navigator as any).deviceMemory;
      return deviceMemory * 1024 * 1024 * 1024; // Convert GB to bytes
    }
    
    // Fallback to user agent parsing
    if (/iPhone/.test(userAgent)) {
      if (/iPhone1[4-5]/.test(userAgent)) return IOS_SAFARI_LIMITS.iPhone_14;
      if (/iPhone1[2-3]/.test(userAgent)) return IOS_SAFARI_LIMITS.iPhone_12;
      if (/iPhone1[0-1]/.test(userAgent)) return IOS_SAFARI_LIMITS.iPhone_X;
      return IOS_SAFARI_LIMITS.iPhone_8;
    }
    
    if (/iPad/.test(userAgent)) {
      if (/iPad.*Pro/.test(userAgent)) return IOS_SAFARI_LIMITS.iPad_Pro;
      return IOS_SAFARI_LIMITS.iPad;
    }
    
    // Default fallback
    return IOS_SAFARI_LIMITS.iPhone_12;
  }, []);

  // Get current memory information
  const getMemoryInfo = useCallback((): MemoryInfo | null => {
    if (typeof window === 'undefined' || !('performance' in window)) return null;
    
    const performance = window.performance as any;
    
    // Check for memory API support
    if (!performance.memory) return null;
    
    const memory = performance.memory;
    const estimatedLimit = estimateDeviceMemoryLimit();
    
    const usedJSHeapSize = memory.usedJSHeapSize;
    const totalJSHeapSize = memory.totalJSHeapSize;
    const jsHeapSizeLimit = memory.jsHeapSizeLimit || estimatedLimit;
    
    const usedPercent = (usedJSHeapSize / jsHeapSizeLimit) * 100;
    const availableMemory = jsHeapSizeLimit - usedJSHeapSize;
    
    return {
      usedJSHeapSize,
      totalJSHeapSize,
      jsHeapSizeLimit,
      usedPercent,
      availableMemory
    };
  }, [estimateDeviceMemoryLimit]);

  // Generate memory alert based on current usage
  const generateAlert = useCallback((memInfo: MemoryInfo): MemoryAlert | null => {
    const { usedPercent, usedJSHeapSize, jsHeapSizeLimit } = memInfo;
    const { thresholds } = mergedConfig;
    
    let level: MemoryAlert['level'];
    let message: string;
    let suggestions: string[] = [];
    
    if (usedPercent >= thresholds.emergency) {
      level = 'emergency';
      message = 'Critical memory shortage! App may crash soon.';
      suggestions = [
        'Close other browser tabs immediately',
        'Restart the app to free memory',
        'Clear all cached images and data',
        'Use a device with more available memory'
      ];
    } else if (usedPercent >= thresholds.critical) {
      level = 'critical';
      message = 'Memory usage is critically high.';
      suggestions = [
        'Close unnecessary browser tabs',
        'Clear image cache and temporary data',
        'Avoid uploading very large images',
        'Consider restarting the app'
      ];
    } else if (usedPercent >= thresholds.warning) {
      level = 'warning';
      message = 'Memory usage is elevated.';
      suggestions = [
        'Monitor memory usage closely',
        'Avoid processing multiple images simultaneously',
        'Clear old results to free memory'
      ];
    } else {
      return null; // No alert needed
    }
    
    return {
      level,
      message,
      usedMemory: usedJSHeapSize,
      totalMemory: jsHeapSizeLimit,
      usedPercent,
      timestamp: new Date(),
      suggestions
    };
  }, [mergedConfig]);

  // Detect memory patterns and potential leaks
  const analyzeMemoryPattern = useCallback((patterns: MemoryPattern[]): MemoryPattern => {
    if (patterns.length === 0) {
      return {
        timestamp: new Date(),
        usedMemory: 0,
        totalMemory: 0,
        usedPercent: 0,
        trend: 'stable',
        leakDetected: false
      };
    }
    
    const currentInfo = getMemoryInfo();
    if (!currentInfo) {
      return patterns[patterns.length - 1];
    }
    
    const recentPatterns = patterns.slice(-5); // Look at last 5 samples
    let trend: 'increasing' | 'stable' | 'decreasing' = 'stable';
    let leakDetected = false;
    
    if (recentPatterns.length >= 3) {
      const memoryChanges = recentPatterns.map((pattern, index) => {
        if (index === 0) return 0;
        return pattern.usedMemory - recentPatterns[index - 1].usedMemory;
      }).slice(1);
      
      const averageChange = memoryChanges.reduce((sum, change) => sum + change, 0) / memoryChanges.length;
      const increasingCount = memoryChanges.filter(change => change > 0).length;
      
      // Detect trend
      if (averageChange > 1024 * 1024) { // > 1MB average increase
        trend = 'increasing';
      } else if (averageChange < -1024 * 1024) { // > 1MB average decrease
        trend = 'decreasing';
      }
      
      // Detect potential memory leak (consistent growth over time)
      if (increasingCount >= 4 && averageChange > 2 * 1024 * 1024) { // All increasing + >2MB avg
        leakDetected = true;
      }
    }
    
    return {
      timestamp: new Date(),
      usedMemory: currentInfo.usedJSHeapSize,
      totalMemory: currentInfo.jsHeapSizeLimit,
      usedPercent: currentInfo.usedPercent,
      trend,
      leakDetected
    };
  }, [getMemoryInfo]);

  // Perform memory cleanup
  const performCleanup = useCallback(async (options: Partial<MemoryCleanupOptions> = {}): Promise<void> => {
    if (cleanupInProgressRef.current) return;
    
    cleanupInProgressRef.current = true;
    
    const defaultOptions: MemoryCleanupOptions = {
      clearImageCache: true,
      clearResultsCache: true,
      clearTempData: true,
      clearEventListeners: false,
      forceGarbageCollection: true
    };
    
    const cleanupOptions = { ...defaultOptions, ...options };
    
    try {
      // Clear image caches
      if (cleanupOptions.clearImageCache) {
        // Clear any cached images in memory
        const images = document.querySelectorAll('img');
        images.forEach(img => {
          if (img.src.startsWith('blob:') || img.src.startsWith('data:')) {
            img.src = '';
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
      
      // Clear results cache (localStorage/sessionStorage)
      if (cleanupOptions.clearResultsCache) {
        try {
          const keysToRemove = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.includes('tryon-') || key.includes('result-') || key.includes('cache-'))) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(key => localStorage.removeItem(key));
          
          // Clear sessionStorage as well
          sessionStorage.clear();
        } catch (error) {
          console.warn('Failed to clear storage cache:', error);
        }
      }
      
      // Clear temporary data
      if (cleanupOptions.clearTempData) {
        // Revoke any blob URLs that might be lingering
        if (typeof window !== 'undefined' && (window as any).__blobUrls) {
          (window as any).__blobUrls.forEach((url: string) => {
            URL.revokeObjectURL(url);
          });
          (window as any).__blobUrls = [];
        }
      }
      
      // Force garbage collection if possible
      if (cleanupOptions.forceGarbageCollection) {
        // Modern browsers don't expose gc() for security reasons
        // But we can trigger it indirectly
        if (typeof window !== 'undefined') {
          // Create and discard large objects to trigger GC
          for (let i = 0; i < 3; i++) {
            const largeArray = new Array(1000000).fill(0);
            largeArray.length = 0;
          }
        }
      }
      
      // Add small delay to allow cleanup to take effect
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (mergedConfig.enableLogging) {
        console.info('Memory cleanup completed', cleanupOptions);
      }
      
    } catch (error) {
      console.error('Memory cleanup failed:', error);
    } finally {
      cleanupInProgressRef.current = false;
    }
  }, [mergedConfig.enableLogging]);

  // Start monitoring
  const startMonitoring = useCallback(() => {
    if (isMonitoring || intervalRef.current) return;
    
    setIsMonitoring(true);
    
    intervalRef.current = setInterval(() => {
      const currentMemoryInfo = getMemoryInfo();
      if (!currentMemoryInfo) return;
      
      setMemoryInfo(currentMemoryInfo);
      
      // Generate alerts if enabled
      if (mergedConfig.enableAlerts) {
        const alert = generateAlert(currentMemoryInfo);
        if (alert) {
          setCurrentAlert(alert);
          
          // Auto-clear alerts after 10 seconds
          if (alertTimeoutRef.current) {
            clearTimeout(alertTimeoutRef.current);
          }
          alertTimeoutRef.current = setTimeout(() => {
            setCurrentAlert(null);
          }, 10000);
          
          // Auto cleanup for critical/emergency alerts
          if (mergedConfig.autoCleanup && (alert.level === 'critical' || alert.level === 'emergency')) {
            performCleanup();
          }
        }
      }
      
      // Update memory patterns
      setMemoryPatterns(prevPatterns => {
        const newPattern = analyzeMemoryPattern(prevPatterns);
        const updatedPatterns = [...prevPatterns, newPattern];
        
        // Keep only recent patterns within the detection window
        if (updatedPatterns.length > mergedConfig.patternDetectionWindow) {
          return updatedPatterns.slice(-mergedConfig.patternDetectionWindow);
        }
        
        return updatedPatterns;
      });
      
      // Log if enabled
      if (mergedConfig.enableLogging) {
        console.info('Memory Status:', {
          used: `${Math.round(currentMemoryInfo.usedJSHeapSize / 1024 / 1024)}MB`,
          total: `${Math.round(currentMemoryInfo.jsHeapSizeLimit / 1024 / 1024)}MB`,
          percent: `${currentMemoryInfo.usedPercent.toFixed(1)}%`
        });
      }
      
    }, mergedConfig.monitoringInterval);
    
  }, [isMonitoring, mergedConfig, getMemoryInfo, generateAlert, analyzeMemoryPattern, performCleanup]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = undefined;
    }
    
    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current);
      alertTimeoutRef.current = undefined;
    }
    
    setIsMonitoring(false);
  }, []);

  // Clear current alerts
  const clearAlerts = useCallback(() => {
    setCurrentAlert(null);
    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current);
      alertTimeoutRef.current = undefined;
    }
  }, []);

  // Generate memory report
  const getMemoryReport = useCallback((): string => {
    if (!memoryInfo) return 'Memory monitoring not active';
    
    const report = [
      '=== Memory Usage Report ===',
      `Device: ${isIOSSafari() ? 'iOS Safari' : 'Other Browser'}`,
      `Used Memory: ${Math.round(memoryInfo.usedJSHeapSize / 1024 / 1024)}MB`,
      `Total Available: ${Math.round(memoryInfo.jsHeapSizeLimit / 1024 / 1024)}MB`,
      `Usage Percentage: ${memoryInfo.usedPercent.toFixed(1)}%`,
      `Available Memory: ${Math.round(memoryInfo.availableMemory / 1024 / 1024)}MB`,
      '',
      '=== Recent Patterns ===',
      ...memoryPatterns.slice(-5).map(pattern => 
        `${pattern.timestamp.toLocaleTimeString()}: ${Math.round(pattern.usedMemory / 1024 / 1024)}MB (${pattern.trend}${pattern.leakDetected ? ' - LEAK DETECTED' : ''})`
      ),
      ''
    ];
    
    if (currentAlert) {
      report.push(
        '=== Current Alert ===',
        `Level: ${currentAlert.level.toUpperCase()}`,
        `Message: ${currentAlert.message}`,
        'Suggestions:',
        ...currentAlert.suggestions.map(s => `- ${s}`)
      );
    }
    
    return report.join('\n');
  }, [memoryInfo, memoryPatterns, currentAlert, isIOSSafari]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, [stopMonitoring]);

  // Auto-start monitoring on iOS Safari
  useEffect(() => {
    if (isIOSSafari() && !isMonitoring) {
      startMonitoring();
    }
  }, [isIOSSafari, isMonitoring, startMonitoring]);

  return {
    memoryInfo,
    currentAlert,
    memoryPatterns,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    performCleanup,
    clearAlerts,
    getMemoryReport,
    isIOSSafari: isIOSSafari(),
    estimatedDeviceMemoryLimit: estimateDeviceMemoryLimit()
  };
}