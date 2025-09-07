'use client';

import { MemoryManager, IOSSafariMemoryUtils } from './memory-utils';

interface BenchmarkResult {
  testName: string;
  memoryBefore: number;
  memoryAfter: number;
  memoryDelta: number;
  timeElapsed: number;
  success: boolean;
  error?: string;
}

interface BenchmarkSuite {
  deviceInfo: {
    isIOSSafari: boolean;
    isLowMemoryDevice: boolean;
    estimatedMemoryLimit: number;
    userAgent: string;
  };
  results: BenchmarkResult[];
  totalMemoryUsed: number;
  averageOperationTime: number;
  cleanupEffectiveness: number;
}

/**
 * Memory benchmarking utilities for testing iOS Safari memory management
 */
export class MemoryBenchmark {
  private memoryManager: MemoryManager;
  private results: BenchmarkResult[] = [];

  constructor() {
    this.memoryManager = MemoryManager.getInstance();
  }

  /**
   * Get current memory usage
   */
  private getCurrentMemory(): number {
    if (typeof window === 'undefined' || !window.performance?.memory) {
      return 0;
    }
    return (window.performance as any).memory.usedJSHeapSize;
  }

  /**
   * Run a memory benchmark test
   */
  private async runTest(
    testName: string,
    testFunction: () => Promise<void> | void
  ): Promise<BenchmarkResult> {
    const memoryBefore = this.getCurrentMemory();
    const startTime = performance.now();
    let success = true;
    let error: string | undefined;

    try {
      await testFunction();
    } catch (e) {
      success = false;
      error = e instanceof Error ? e.message : 'Unknown error';
    }

    const endTime = performance.now();
    const memoryAfter = this.getCurrentMemory();

    const result: BenchmarkResult = {
      testName,
      memoryBefore,
      memoryAfter,
      memoryDelta: memoryAfter - memoryBefore,
      timeElapsed: endTime - startTime,
      success,
      error
    };

    this.results.push(result);
    return result;
  }

  /**
   * Test image processing memory usage
   */
  async testImageProcessing(): Promise<BenchmarkResult> {
    return this.runTest('Image Processing', async () => {
      // Create test image data
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 1280;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) throw new Error('Could not get canvas context');

      // Fill with test data
      const imageData = ctx.createImageData(1280, 1280);
      for (let i = 0; i < imageData.data.length; i += 4) {
        imageData.data[i] = Math.random() * 255;     // Red
        imageData.data[i + 1] = Math.random() * 255; // Green  
        imageData.data[i + 2] = Math.random() * 255; // Blue
        imageData.data[i + 3] = 255;                 // Alpha
      }
      
      ctx.putImageData(imageData, 0, 0);

      // Convert to blob and optimize
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else throw new Error('Failed to create blob');
        }, 'image/jpeg', 0.85);
      });

      // Create file from blob
      const file = new File([blob], 'test-image.jpg', { type: 'image/jpeg' });

      // Optimize using our utilities
      await IOSSafariMemoryUtils.optimizeImageForMemory(file, 800, 800, 0.7);
    });
  }

  /**
   * Test canvas pool memory efficiency
   */
  async testCanvasPool(): Promise<BenchmarkResult> {
    return this.runTest('Canvas Pool', async () => {
      const canvases: HTMLCanvasElement[] = [];

      // Get multiple canvases from pool
      for (let i = 0; i < 10; i++) {
        const canvas = this.memoryManager.getCanvas(512, 512);
        const ctx = canvas.getContext('2d');
        
        if (ctx) {
          // Simulate work
          ctx.fillStyle = `rgb(${i * 25}, ${i * 25}, ${i * 25})`;
          ctx.fillRect(0, 0, 512, 512);
        }
        
        canvases.push(canvas);
      }

      // Return canvases to pool
      canvases.forEach(canvas => {
        this.memoryManager.returnCanvas(canvas);
      });
    });
  }

  /**
   * Test blob URL management
   */
  async testBlobUrlManagement(): Promise<BenchmarkResult> {
    return this.runTest('Blob URL Management', async () => {
      const blobUrls: string[] = [];

      // Create multiple blob URLs
      for (let i = 0; i < 20; i++) {
        const data = new Array(100000).fill(i).join(',');
        const blob = new Blob([data], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        this.memoryManager.registerBlobUrl(url);
        blobUrls.push(url);
      }

      // Revoke all blob URLs
      this.memoryManager.revokeAllBlobUrls();
    });
  }

  /**
   * Test cleanup effectiveness
   */
  async testCleanupEffectiveness(): Promise<BenchmarkResult> {
    return this.runTest('Cleanup Effectiveness', async () => {
      const initialMemory = this.getCurrentMemory();

      // Create memory pressure
      const largeArrays = [];
      for (let i = 0; i < 50; i++) {
        largeArrays.push(new Array(100000).fill(Math.random()));
      }

      // Create some blob URLs
      const blobUrls = [];
      for (let i = 0; i < 10; i++) {
        const blob = new Blob([new Array(50000).fill(i).join('')]);
        const url = URL.createObjectURL(blob);
        this.memoryManager.registerBlobUrl(url);
        blobUrls.push(url);
      }

      const beforeCleanup = this.getCurrentMemory();

      // Perform cleanup
      await new Promise(resolve => setTimeout(resolve, 100)); // Let memory settle

      // Clear references
      largeArrays.length = 0;
      this.memoryManager.revokeAllBlobUrls();
      
      // Force garbage collection attempt
      for (let i = 0; i < 10; i++) {
        const temp = new Array(100000).fill(0);
        temp.length = 0;
      }

      await new Promise(resolve => setTimeout(resolve, 500)); // Let GC run

      const afterCleanup = this.getCurrentMemory();
      const cleanupDelta = beforeCleanup - afterCleanup;
      
      console.info(`Cleanup effectiveness: ${Math.round(cleanupDelta / 1024 / 1024)}MB freed`);
    });
  }

  /**
   * Test memory leak detection
   */
  async testMemoryLeakDetection(): Promise<BenchmarkResult> {
    return this.runTest('Memory Leak Detection', async () => {
      const leakyArrays: any[] = [];

      // Simulate memory leak
      for (let i = 0; i < 20; i++) {
        // Create objects that might not be garbage collected
        const leakyObject = {
          data: new Array(50000).fill(Math.random()),
          circular: null as any
        };
        leakyObject.circular = leakyObject; // Create circular reference
        
        leakyArrays.push(leakyObject);
        
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      // Break circular references to allow GC
      leakyArrays.forEach(obj => {
        obj.circular = null;
      });
      leakyArrays.length = 0;
    });
  }

  /**
   * Test iOS Safari specific optimizations
   */
  async testIOSOptimizations(): Promise<BenchmarkResult> {
    return this.runTest('iOS Safari Optimizations', async () => {
      // Test device detection
      const isLowMemory = IOSSafariMemoryUtils.isLowMemoryDevice();
      const settings = IOSSafariMemoryUtils.getOptimalImageSettings();
      
      console.info('Device detected as low memory:', isLowMemory);
      console.info('Optimal settings:', settings);

      // Test image optimization with device-specific settings
      const testImageData = new Array(1024 * 1024).fill(0).map(() => Math.random() * 255);
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        const imageData = ctx.createImageData(1024, 1024);
        for (let i = 0; i < testImageData.length && i < imageData.data.length; i += 4) {
          imageData.data[i] = testImageData[i];
          imageData.data[i + 1] = testImageData[i];
          imageData.data[i + 2] = testImageData[i];
          imageData.data[i + 3] = 255;
        }
        ctx.putImageData(imageData, 0, 0);
      }

      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else throw new Error('Failed to create test blob');
        });
      });

      const file = new File([blob], 'test.jpg', { type: 'image/jpeg' });
      await IOSSafariMemoryUtils.optimizeImageForMemory(
        file,
        settings.maxWidth,
        settings.maxHeight,
        settings.quality
      );
    });
  }

  /**
   * Run full benchmark suite
   */
  async runFullBenchmark(): Promise<BenchmarkSuite> {
    console.info('🧪 Starting memory benchmark suite...');
    
    this.results = [];
    const startTime = performance.now();

    // Device information
    const deviceInfo = {
      isIOSSafari: /iPad|iPhone|iPod/.test(navigator.userAgent) && 
                   /Safari/.test(navigator.userAgent) && 
                   !/CriOS|FxiOS|OPiOS/.test(navigator.userAgent),
      isLowMemoryDevice: IOSSafariMemoryUtils.isLowMemoryDevice(),
      estimatedMemoryLimit: (window.performance as any)?.memory?.jsHeapSizeLimit || 0,
      userAgent: navigator.userAgent
    };

    console.info('📱 Device Info:', deviceInfo);

    // Run all tests
    const tests = [
      this.testImageProcessing(),
      this.testCanvasPool(),
      this.testBlobUrlManagement(),
      this.testCleanupEffectiveness(),
      this.testMemoryLeakDetection(),
      this.testIOSOptimizations()
    ];

    await Promise.all(tests);

    const endTime = performance.now();

    // Calculate metrics
    const totalMemoryUsed = this.results.reduce((sum, result) => 
      sum + Math.max(0, result.memoryDelta), 0);
    
    const averageOperationTime = this.results.reduce((sum, result) => 
      sum + result.timeElapsed, 0) / this.results.length;

    const cleanupResult = this.results.find(r => r.testName === 'Cleanup Effectiveness');
    const cleanupEffectiveness = cleanupResult ? 
      Math.abs(cleanupResult.memoryDelta) / 1024 / 1024 : 0;

    const suite: BenchmarkSuite = {
      deviceInfo,
      results: this.results,
      totalMemoryUsed,
      averageOperationTime,
      cleanupEffectiveness
    };

    console.info('✅ Benchmark suite completed in', (endTime - startTime).toFixed(2), 'ms');
    this.printBenchmarkReport(suite);

    return suite;
  }

  /**
   * Print formatted benchmark report
   */
  private printBenchmarkReport(suite: BenchmarkSuite): void {
    console.group('📊 Memory Benchmark Report');
    
    console.info('🔧 Device Configuration:');
    console.table(suite.deviceInfo);
    
    console.info('🧪 Test Results:');
    const formattedResults = suite.results.map(result => ({
      'Test Name': result.testName,
      'Success': result.success ? '✅' : '❌',
      'Memory Delta': `${Math.round(result.memoryDelta / 1024)}KB`,
      'Time': `${result.timeElapsed.toFixed(2)}ms`,
      'Error': result.error || '-'
    }));
    console.table(formattedResults);
    
    console.info('📈 Summary Metrics:');
    console.info('• Total Memory Used:', Math.round(suite.totalMemoryUsed / 1024), 'KB');
    console.info('• Average Operation Time:', suite.averageOperationTime.toFixed(2), 'ms');
    console.info('• Cleanup Effectiveness:', suite.cleanupEffectiveness.toFixed(1), 'MB freed');
    console.info('• Success Rate:', 
      `${(suite.results.filter(r => r.success).length / suite.results.length * 100).toFixed(1)}%`);
    
    const failedTests = suite.results.filter(r => !r.success);
    if (failedTests.length > 0) {
      console.warn('❌ Failed Tests:');
      failedTests.forEach(test => {
        console.warn(`• ${test.testName}: ${test.error}`);
      });
    }
    
    console.groupEnd();
  }

  /**
   * Quick memory stress test
   */
  async quickStressTest(): Promise<void> {
    console.info('⚡ Running quick memory stress test...');
    
    const initialMemory = this.getCurrentMemory();
    console.info('Initial memory:', Math.round(initialMemory / 1024 / 1024), 'MB');

    // Create memory pressure
    const arrays = [];
    for (let i = 0; i < 100; i++) {
      arrays.push(new Array(100000).fill(Math.random()));
      
      if (i % 20 === 0) {
        const currentMemory = this.getCurrentMemory();
        console.info(`Step ${i}: ${Math.round(currentMemory / 1024 / 1024)}MB`);
        
        // Small delay to let memory pressure build
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    const peakMemory = this.getCurrentMemory();
    console.info('Peak memory:', Math.round(peakMemory / 1024 / 1024), 'MB');

    // Cleanup
    arrays.length = 0;
    await new Promise(resolve => setTimeout(resolve, 1000));

    const finalMemory = this.getCurrentMemory();
    console.info('Final memory:', Math.round(finalMemory / 1024 / 1024), 'MB');
    console.info('Memory freed:', Math.round((peakMemory - finalMemory) / 1024 / 1024), 'MB');
  }

  /**
   * Reset benchmark results
   */
  reset(): void {
    this.results = [];
  }

  /**
   * Export results as JSON
   */
  exportResults(): string {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      results: this.results,
      deviceInfo: {
        userAgent: navigator.userAgent,
        isIOSSafari: /iPad|iPhone|iPod/.test(navigator.userAgent),
        memory: (window.performance as any)?.memory
      }
    }, null, 2);
  }
}

/**
 * Global benchmark instance for easy access
 */
let globalBenchmark: MemoryBenchmark | null = null;

export function getMemoryBenchmark(): MemoryBenchmark {
  if (!globalBenchmark) {
    globalBenchmark = new MemoryBenchmark();
  }
  return globalBenchmark;
}

/**
 * Quick benchmark function for development/debugging
 */
export async function runQuickBenchmark(): Promise<BenchmarkSuite> {
  const benchmark = getMemoryBenchmark();
  return benchmark.runFullBenchmark();
}

/**
 * Add to window for console access (development only)
 */
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).memoryBenchmark = {
    run: runQuickBenchmark,
    stress: () => getMemoryBenchmark().quickStressTest(),
    export: () => getMemoryBenchmark().exportResults()
  };
  
  console.info('🔧 Memory benchmark available at window.memoryBenchmark');
  console.info('• window.memoryBenchmark.run() - Full benchmark');
  console.info('• window.memoryBenchmark.stress() - Quick stress test');  
  console.info('• window.memoryBenchmark.export() - Export results');
}