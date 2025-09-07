// Example integration of PWA functionality with the virtual try-on workflow
// This shows how to handle offline scenarios and background sync for try-on jobs

import { backgroundSync } from './background-sync';
import { pwaService } from './sw-registration';

interface TryOnJobData {
  personImageId: string;
  productImageId: string;
  sessionId: string;
  userId?: string;
  preferences?: {
    quality: 'fast' | 'balanced' | 'high';
    style: 'realistic' | 'artistic';
  };
}

interface UploadData {
  file: File;
  type: 'person' | 'product';
  sessionId: string;
}

interface TryOnResult {
  success: boolean;
  data?: {
    jobId: string;
    resultUrl?: string;
    processingTime?: number;
  };
  error?: string;
  queued?: boolean;
}

interface UploadResult {
  success: boolean;
  data?: {
    fileId: string;
    url: string;
    metadata: any;
  };
  error?: string;
  queued?: boolean;
}

export class TryOnPWAIntegration {
  
  /**
   * Upload image with offline fallback
   */
  static async uploadImage(uploadData: UploadData): Promise<UploadResult> {
    const formData = new FormData();
    formData.append('file', uploadData.file);
    formData.append('type', uploadData.type);
    formData.append('sessionId', uploadData.sessionId);

    try {
      // Attempt immediate upload
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        data: {
          fileId: data.fileId,
          url: data.url,
          metadata: data.metadata,
        },
      };

    } catch (error) {
      console.error('Upload failed, attempting to queue for background sync:', error);
      
      try {
        // Queue for background sync if online request fails
        const queueId = await backgroundSync.queueUpload(
          formData,
          '/api/upload',
          { method: 'POST' },
          'high' // High priority for user uploads
        );

        // Store queue reference for user feedback
        localStorage.setItem(`upload_queued_${uploadData.sessionId}`, JSON.stringify({
          queueId,
          type: uploadData.type,
          fileName: uploadData.file.name,
          timestamp: Date.now(),
        }));

        return {
          success: false,
          error: 'Upload queued for when you\'re back online',
          queued: true,
        };

      } catch (queueError) {
        console.error('Failed to queue upload:', queueError);
        
        return {
          success: false,
          error: 'Upload failed and could not be queued. Please try again.',
          queued: false,
        };
      }
    }
  }

  /**
   * Submit try-on job with offline fallback
   */
  static async submitTryOnJob(jobData: TryOnJobData): Promise<TryOnResult> {
    try {
      // Attempt immediate submission
      const response = await fetch('/api/vton', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(jobData),
      });

      if (!response.ok) {
        throw new Error(`Try-on submission failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        data: {
          jobId: data.jobId,
          resultUrl: data.resultUrl,
          processingTime: data.processingTime,
        },
      };

    } catch (error) {
      console.error('Try-on submission failed, attempting to queue:', error);
      
      try {
        // Queue for background sync
        const queueId = await backgroundSync.queueTryOn(
          jobData,
          '/api/vton',
          { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          },
          'high' // High priority for user try-on jobs
        );

        // Store queue reference for user feedback
        localStorage.setItem(`tryon_queued_${jobData.sessionId}`, JSON.stringify({
          queueId,
          personImageId: jobData.personImageId,
          productImageId: jobData.productImageId,
          timestamp: Date.now(),
        }));

        return {
          success: false,
          error: 'Try-on job queued for processing when you\'re back online',
          queued: true,
        };

      } catch (queueError) {
        console.error('Failed to queue try-on job:', queueError);
        
        return {
          success: false,
          error: 'Try-on submission failed and could not be queued. Please try again.',
          queued: false,
        };
      }
    }
  }

  /**
   * Get queued operations for user feedback
   */
  static getQueuedOperations(sessionId: string): {
    uploads: any[];
    tryons: any[];
  } {
    const uploads: any[] = [];
    const tryons: any[] = [];

    // Check localStorage for queued operations
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      if (key.startsWith(`upload_queued_${sessionId}`)) {
        try {
          const data = JSON.parse(localStorage.getItem(key) || '{}');
          uploads.push(data);
        } catch (error) {
          console.error('Failed to parse queued upload data:', error);
        }
      }

      if (key.startsWith(`tryon_queued_${sessionId}`)) {
        try {
          const data = JSON.parse(localStorage.getItem(key) || '{}');
          tryons.push(data);
        } catch (error) {
          console.error('Failed to parse queued try-on data:', error);
        }
      }
    }

    return { uploads, tryons };
  }

  /**
   * Clear completed queue items
   */
  static clearQueuedOperation(type: 'upload' | 'tryon', sessionId: string, queueId: string): void {
    const key = `${type}_queued_${sessionId}`;
    const stored = localStorage.getItem(key);
    
    if (stored) {
      try {
        const data = JSON.parse(stored);
        if (data.queueId === queueId) {
          localStorage.removeItem(key);
        }
      } catch (error) {
        console.error('Failed to clear queued operation:', error);
      }
    }
  }

  /**
   * Process all queued operations for a session
   */
  static async processQueuedOperations(sessionId: string): Promise<{
    processedUploads: number;
    processedTryons: number;
    errors: string[];
  }> {
    if (!navigator.onLine) {
      throw new Error('Cannot process queue while offline');
    }

    const results = {
      processedUploads: 0,
      processedTryons: 0,
      errors: [] as string[],
    };

    try {
      // Process background sync queue
      await backgroundSync.processQueue();

      // Clean up localStorage references for completed operations
      const queued = this.getQueuedOperations(sessionId);
      
      // Note: In a real implementation, you'd need to check with the server
      // which operations actually completed successfully
      results.processedUploads = queued.uploads.length;
      results.processedTryons = queued.tryons.length;

      // Clear completed operations (simplified - in reality you'd verify completion)
      queued.uploads.forEach(upload => {
        this.clearQueuedOperation('upload', sessionId, upload.queueId);
      });
      
      queued.tryons.forEach(tryon => {
        this.clearQueuedOperation('tryon', sessionId, tryon.queueId);
      });

    } catch (error) {
      results.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return results;
  }

  /**
   * Handle network state changes
   */
  static setupNetworkHandlers(): () => void {
    const handleOnline = async () => {
      console.log('Network restored, processing queued operations...');
      
      try {
        // Process all queued operations
        await backgroundSync.processQueue();
        
        // Notify user that queued operations are being processed
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: 'PROCESS_QUEUE_ON_ONLINE',
          });
        }
        
        // Show success notification
        this.showNotification('Back online! Processing queued operations...', 'success');
        
      } catch (error) {
        console.error('Failed to process queue on network restore:', error);
        this.showNotification('Failed to process some queued operations', 'error');
      }
    };

    const handleOffline = () => {
      console.log('Network lost, operations will be queued');
      this.showNotification('You\'re offline. New operations will be queued.', 'warning');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Return cleanup function
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }

  /**
   * Show user notification (implement with your notification system)
   */
  private static showNotification(message: string, type: 'success' | 'error' | 'warning'): void {
    // This would integrate with your existing notification system
    // For example, using react-hot-toast or similar
    console.log(`[${type.toUpperCase()}] ${message}`);
  }

  /**
   * Check PWA readiness for optimal experience
   */
  static checkPWAReadiness(): {
    isReady: boolean;
    issues: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    const status = pwaService.getStatus();

    // Check service worker
    if (!status.hasServiceWorker) {
      issues.push('Service worker not active');
      recommendations.push('Refresh the page to activate offline features');
    }

    // Check installation status
    if (!status.isInstalled && status.canInstall) {
      recommendations.push('Install the app for the best experience');
    }

    // Check online status
    if (!status.isOnline) {
      issues.push('Currently offline');
      recommendations.push('Some features may be limited while offline');
    }

    // Check for iOS specific recommendations
    if (status.isIOS && !status.isStandalone) {
      recommendations.push('Add to home screen for full-screen experience');
    }

    return {
      isReady: issues.length === 0,
      issues,
      recommendations,
    };
  }

  /**
   * Analytics tracking for PWA usage
   */
  static trackPWAUsage(event: string, data?: any): void {
    const analyticsData = {
      event,
      timestamp: Date.now(),
      pwaStatus: pwaService.getStatus(),
      ...data,
    };

    try {
      // Try to send immediately
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(analyticsData),
      }).catch(() => {
        // Queue for background sync if immediate send fails
        backgroundSync.queueAnalytics(analyticsData, '/api/analytics', 'low');
      });
    } catch (error) {
      // Queue for background sync as fallback
      backgroundSync.queueAnalytics(analyticsData, '/api/analytics', 'low');
    }
  }
}

// Usage example:
/*
import { TryOnPWAIntegration } from './try-on-integration';

// In your component:
const handleUpload = async (file: File) => {
  const result = await TryOnPWAIntegration.uploadImage({
    file,
    type: 'person',
    sessionId: currentSession.id,
  });

  if (result.queued) {
    setMessage('Upload queued - will process when back online');
  } else if (result.success) {
    setPersonImage(result.data);
  } else {
    setError(result.error);
  }
};

const handleTryOn = async () => {
  const result = await TryOnPWAIntegration.submitTryOnJob({
    personImageId: personImage.id,
    productImageId: productImage.id,
    sessionId: currentSession.id,
  });

  if (result.queued) {
    setMessage('Try-on queued - will process when back online');
  } else if (result.success) {
    setResult(result.data);
  } else {
    setError(result.error);
  }
};

// Setup network handlers on component mount
useEffect(() => {
  const cleanup = TryOnPWAIntegration.setupNetworkHandlers();
  return cleanup;
}, []);
*/