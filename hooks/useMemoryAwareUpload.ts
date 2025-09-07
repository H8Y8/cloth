'use client';

import { useCallback, useState } from 'react';
import { useMemoryContext } from './useMemoryContext';

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

interface MemoryAwareUploadOptions {
  maxFileSize?: number;
  supportedTypes?: string[];
  enableCompression?: boolean;
  compressionQuality?: number;
  onProgress?: (progress: UploadProgress) => void;
  onMemoryWarning?: (usedPercent: number) => void;
}

interface UploadResult {
  file: File;
  optimizedFile?: File;
  compressionRatio?: number;
  memoryUsedMB: number;
}

export function useMemoryAwareUpload(options: MemoryAwareUploadOptions = {}) {
  const {
    maxFileSize = 10 * 1024 * 1024, // 10MB default
    supportedTypes = ['image/jpeg', 'image/png', 'image/webp'],
    enableCompression = true,
    compressionQuality = 0.85,
    onProgress,
    onMemoryWarning
  } = options;

  const {
    optimizeImageForDevice,
    performCleanup,
    isLowMemoryDevice,
    memoryInfo
  } = useMemoryContext();

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const validateFile = useCallback((file: File): { valid: boolean; error?: string } => {
    // Check file size
    if (file.size > maxFileSize) {
      return {
        valid: false,
        error: `File size (${Math.round(file.size / 1024 / 1024)}MB) exceeds maximum allowed size (${Math.round(maxFileSize / 1024 / 1024)}MB)`
      };
    }

    // Check file type
    if (!supportedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} is not supported. Supported types: ${supportedTypes.join(', ')}`
      };
    }

    // Check available memory
    if (memoryInfo) {
      const estimatedMemoryNeeded = file.size * 3; // Rough estimate for image processing
      if (memoryInfo.availableMemory < estimatedMemoryNeeded) {
        return {
          valid: false,
          error: 'Insufficient memory available for processing this file'
        };
      }
    }

    return { valid: true };
  }, [maxFileSize, supportedTypes, memoryInfo]);

  const processFile = useCallback(async (file: File): Promise<UploadResult> => {
    const memoryBefore = memoryInfo?.usedJSHeapSize || 0;

    try {
      let processedFile = file;
      let compressionRatio: number | undefined;

      // Optimize image if compression is enabled and it's an image
      if (enableCompression && file.type.startsWith('image/')) {
        // Pre-cleanup if memory usage is high
        if (memoryInfo && memoryInfo.usedPercent > 70) {
          await performCleanup({ clearTempData: true });
        }

        const optimizedBlob = await optimizeImageForDevice(file);
        
        // Create new File object from optimized blob
        processedFile = new File([optimizedBlob], file.name, {
          type: 'image/jpeg', // Optimized images are converted to JPEG
          lastModified: Date.now()
        });

        compressionRatio = ((file.size - processedFile.size) / file.size) * 100;

        // Report compression results
        console.info(`Image compressed: ${Math.round(file.size / 1024)}KB → ${Math.round(processedFile.size / 1024)}KB (${compressionRatio.toFixed(1)}% reduction)`);
      }

      const memoryAfter = memoryInfo?.usedJSHeapSize || 0;
      const memoryUsedMB = (memoryAfter - memoryBefore) / 1024 / 1024;

      return {
        file: processedFile,
        optimizedFile: processedFile !== file ? processedFile : undefined,
        compressionRatio,
        memoryUsedMB
      };

    } catch (error) {
      console.error('File processing failed:', error);
      throw new Error(`Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, [enableCompression, optimizeImageForDevice, memoryInfo, performCleanup]);

  const uploadFile = useCallback(async (
    file: File,
    uploadUrl: string,
    additionalFormData?: Record<string, string>
  ): Promise<Response> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();

      // Add additional form data if provided
      if (additionalFormData) {
        Object.entries(additionalFormData).forEach(([key, value]) => {
          formData.append(key, value);
        });
      }

      formData.append('file', file);

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          const progress: UploadProgress = {
            loaded: event.loaded,
            total: event.total,
            percentage: (event.loaded / event.total) * 100
          };
          onProgress(progress);
        }

        // Check memory usage during upload
        if (memoryInfo && onMemoryWarning && memoryInfo.usedPercent > 80) {
          onMemoryWarning(memoryInfo.usedPercent);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(new Response(xhr.responseText, { status: xhr.status }));
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error during upload'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload was aborted'));
      });

      xhr.open('POST', uploadUrl);
      xhr.send(formData);
    });
  }, [memoryInfo, onProgress, onMemoryWarning]);

  const handleUpload = useCallback(async (
    file: File,
    uploadUrl: string,
    additionalFormData?: Record<string, string>
  ): Promise<{ response: Response; result: UploadResult }> => {
    setIsUploading(true);
    setUploadError(null);

    try {
      // Validate file
      const validation = validateFile(file);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Process file (optimize if needed)
      const result = await processFile(file);

      // Check memory before upload
      if (memoryInfo && memoryInfo.usedPercent > 85) {
        if (onMemoryWarning) {
          onMemoryWarning(memoryInfo.usedPercent);
        }
        // Perform cleanup before upload
        await performCleanup({ clearTempData: true });
      }

      // Upload processed file
      const response = await uploadFile(result.file, uploadUrl, additionalFormData);

      // Cleanup after successful upload
      await performCleanup({ clearTempData: true });

      return { response, result };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      setUploadError(errorMessage);
      
      // Cleanup on error
      await performCleanup();
      
      throw error;
    } finally {
      setIsUploading(false);
    }
  }, [validateFile, processFile, uploadFile, memoryInfo, onMemoryWarning, performCleanup]);

  const handleMultipleUploads = useCallback(async (
    files: File[],
    uploadUrl: string,
    additionalFormData?: Record<string, string>
  ): Promise<Array<{ response: Response; result: UploadResult; file: File }>> => {
    const results = [];

    // Process files sequentially to avoid memory overload
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        const { response, result } = await handleUpload(file, uploadUrl, additionalFormData);
        results.push({ response, result, file });

        // Progress callback for multiple files
        if (onProgress) {
          onProgress({
            loaded: i + 1,
            total: files.length,
            percentage: ((i + 1) / files.length) * 100
          });
        }

        // Cleanup between files
        if (i < files.length - 1) {
          await performCleanup({ clearTempData: true });
          
          // Small delay between uploads to allow memory cleanup
          await new Promise(resolve => setTimeout(resolve, 500));
        }

      } catch (error) {
        console.error(`Failed to upload file ${file.name}:`, error);
        // Continue with other files but store the error
        results.push({
          response: new Response(null, { status: 500 }),
          result: {
            file,
            memoryUsedMB: 0
          },
          file
        });
      }
    }

    return results;
  }, [handleUpload, onProgress, performCleanup]);

  // Get recommended settings based on device memory
  const getRecommendedSettings = useCallback(() => {
    if (isLowMemoryDevice) {
      return {
        maxFileSize: 5 * 1024 * 1024, // 5MB for low memory devices
        compressionQuality: 0.7,
        maxConcurrentUploads: 1
      };
    }

    return {
      maxFileSize: maxFileSize,
      compressionQuality: compressionQuality,
      maxConcurrentUploads: 2
    };
  }, [isLowMemoryDevice, maxFileSize, compressionQuality]);

  return {
    // State
    isUploading,
    uploadError,
    isLowMemoryDevice,
    
    // Functions
    handleUpload,
    handleMultipleUploads,
    validateFile,
    processFile,
    
    // Configuration
    getRecommendedSettings,
    
    // Memory info
    currentMemoryUsage: memoryInfo?.usedPercent || 0,
    availableMemory: memoryInfo?.availableMemory || 0
  };
}