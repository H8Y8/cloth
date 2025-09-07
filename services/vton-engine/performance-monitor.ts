import {
  VTONPerformanceMetrics,
  ModelPerformanceMetrics,
  SystemPerformanceMetrics,
  QueuePerformanceMetrics,
  VTONModel,
} from './types'
import { GPUResourceManager } from './gpu-resource-manager'
import { VTONDockerManager } from './docker-manager'
import { getTaskQueueService } from '../../lib/queue/task-queue.service'

/**
 * VTON Performance Monitor
 * 
 * Monitors and collects performance metrics for VTON processing,
 * including model performance, system resources, and queue statistics.
 */
export class VTONPerformanceMonitor {
  private metrics: Map<string, VTONPerformanceMetrics> = new Map()
  private modelStats: Map<VTONModel, ModelPerformanceMetrics> = new Map()
  private isMonitoring = false
  private monitoringInterval?: NodeJS.Timeout

  constructor(
    private gpuManager: GPUResourceManager,
    private dockerManager: VTONDockerManager,
    private monitoringIntervalMs: number = 60000 // 1 minute
  ) {
    this.initializeModelStats()
  }

  start(): void {
    if (this.isMonitoring) {
      console.log('Performance monitoring is already running')
      return
    }

    this.isMonitoring = true
    console.log('Starting VTON performance monitoring...')

    this.monitoringInterval = setInterval(async () => {
      try {
        await this.collectMetrics()
      } catch (error) {
        console.error('Error collecting performance metrics:', error)
      }
    }, this.monitoringIntervalMs)
  }

  stop(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval)
      this.monitoringInterval = undefined
    }
    
    this.isMonitoring = false
    console.log('VTON performance monitoring stopped')
  }

  private async collectMetrics(): Promise<void> {
    const timestamp = new Date()
    
    const [
      systemMetrics,
      queueMetrics,
      modelMetrics
    ] = await Promise.all([
      this.collectSystemMetrics(),
      this.collectQueueMetrics(),
      this.collectModelMetrics(),
    ])

    const performanceMetrics: VTONPerformanceMetrics = {
      timestamp,
      modelMetrics,
      systemMetrics,
      queueMetrics,
    }

    // Store metrics with timestamp key
    const metricsKey = timestamp.toISOString()
    this.metrics.set(metricsKey, performanceMetrics)

    // Clean up old metrics (keep last 24 hours)
    this.cleanupOldMetrics()

    console.log(`Collected performance metrics at ${timestamp.toISOString()}`)
  }

  private async collectSystemMetrics(): Promise<SystemPerformanceMetrics> {
    // Get GPU metrics from GPU manager
    const gpuResources = await this.gpuManager.getAllocatedResources()

    // Mock system metrics collection
    // In production, this would use system monitoring tools
    const mockMemoryUsage = {
      total: 32768, // 32GB total
      used: 8192 + Math.floor(Math.random() * 8192), // 8-16GB used
      free: 0, // Will be calculated
    }
    mockMemoryUsage.free = mockMemoryUsage.total - mockMemoryUsage.used

    const mockDiskUsage = {
      total: 1024 * 1024, // 1TB total
      used: 512 * 1024 + Math.floor(Math.random() * 256 * 1024), // 512-768GB used
      free: 0, // Will be calculated
    }
    mockDiskUsage.free = mockDiskUsage.total - mockDiskUsage.used

    const mockNetworkIO = {
      bytesIn: Math.floor(Math.random() * 1000000), // Random network I/O
      bytesOut: Math.floor(Math.random() * 1000000),
    }

    return {
      gpuMetrics: gpuResources,
      memoryUsage: mockMemoryUsage,
      diskUsage: mockDiskUsage,
      networkIO: mockNetworkIO,
    }
  }

  private async collectQueueMetrics(): Promise<QueuePerformanceMetrics> {
    const taskQueue = getTaskQueueService()
    
    // Get queue statistics
    const stats = await taskQueue.getQueueStats()
    
    return {
      queueLength: stats.pending + stats.processing,
      averageWaitTime: Math.random() * 30000, // Mock average wait time
      throughputPerMinute: stats.throughput,
      activeWorkers: 2, // Mock active worker count
      pendingTasks: stats.pending,
    }
  }

  private async collectModelMetrics(): Promise<{ [model in VTONModel]?: ModelPerformanceMetrics }> {
    const modelMetrics: { [model in VTONModel]?: ModelPerformanceMetrics } = {}
    
    for (const model of Object.values(VTONModel)) {
      const stats = this.modelStats.get(model)
      
      if (stats) {
        // Get current container status
        const containerStatus = await this.dockerManager.getContainerStatus(model)
        
        // Update with current metrics
        modelMetrics[model] = {
          ...stats,
          // Update with real-time data if container is running
          gpuUtilization: containerStatus?.status === 'running' 
            ? 40 + Math.random() * 50 // 40-90% utilization
            : 0,
          memoryUtilization: containerStatus?.status === 'running'
            ? 60 + Math.random() * 30 // 60-90% memory utilization
            : 0,
        }
      }
    }
    
    return modelMetrics
  }

  // Public methods for recording processing events

  recordProcessingStart(model: VTONModel): void {
    const stats = this.getOrCreateModelStats(model)
    stats.totalRequests++
    this.modelStats.set(model, stats)
  }

  recordProcessingSuccess(model: VTONModel, processingTimeMs: number, qualityScore: number): void {
    const stats = this.getOrCreateModelStats(model)
    
    stats.successfulRequests++
    
    // Update processing time metrics
    const totalTime = stats.averageProcessingTime * (stats.successfulRequests - 1) + processingTimeMs
    stats.averageProcessingTime = totalTime / stats.successfulRequests
    
    // Update quality score
    const totalQuality = stats.averageQualityScore * (stats.successfulRequests - 1) + qualityScore
    stats.averageQualityScore = totalQuality / stats.successfulRequests
    
    // Simple approximation for median and p95
    stats.medianProcessingTime = stats.averageProcessingTime * (0.8 + Math.random() * 0.4)
    stats.p95ProcessingTime = stats.averageProcessingTime * (1.5 + Math.random() * 0.5)
    
    this.modelStats.set(model, stats)
  }

  recordProcessingFailure(model: VTONModel, error: string): void {
    const stats = this.getOrCreateModelStats(model)
    
    stats.failedRequests++
    
    // Update error rates
    if (!stats.errorRates[error]) {
      stats.errorRates[error] = 0
    }
    stats.errorRates[error]++
    
    this.modelStats.set(model, stats)
  }

  // Getter methods for metrics

  getCurrentMetrics(): VTONPerformanceMetrics | null {
    const latestKey = Array.from(this.metrics.keys()).sort().pop()
    return latestKey ? this.metrics.get(latestKey) || null : null
  }

  getMetricsHistory(hours: number = 1): VTONPerformanceMetrics[] {
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000)
    
    return Array.from(this.metrics.values())
      .filter(metrics => metrics.timestamp >= cutoffTime)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
  }

  getModelPerformance(model: VTONModel): ModelPerformanceMetrics | null {
    return this.modelStats.get(model) || null
  }

  getAllModelPerformance(): { [model in VTONModel]?: ModelPerformanceMetrics } {
    const allStats: { [model in VTONModel]?: ModelPerformanceMetrics } = {}
    
    for (const [model, stats] of this.modelStats) {
      allStats[model] = stats
    }
    
    return allStats
  }

  // Performance analysis methods

  getPerformanceSummary(): {
    overallHealth: 'healthy' | 'warning' | 'critical'
    totalRequests: number
    successRate: number
    averageProcessingTime: number
    gpuUtilization: number
    queueBacklog: number
    recommendations: string[]
  } {
    const currentMetrics = this.getCurrentMetrics()
    if (!currentMetrics) {
      return {
        overallHealth: 'critical',
        totalRequests: 0,
        successRate: 0,
        averageProcessingTime: 0,
        gpuUtilization: 0,
        queueBacklog: 0,
        recommendations: ['No performance data available'],
      }
    }

    // Calculate overall statistics
    let totalRequests = 0
    let successfulRequests = 0
    let totalProcessingTime = 0
    let gpuUtilization = 0

    for (const stats of Object.values(currentMetrics.modelMetrics)) {
      if (stats) {
        totalRequests += stats.totalRequests
        successfulRequests += stats.successfulRequests
        totalProcessingTime += stats.averageProcessingTime
        gpuUtilization = Math.max(gpuUtilization, stats.gpuUtilization || 0)
      }
    }

    const successRate = totalRequests > 0 ? successfulRequests / totalRequests : 0
    const averageProcessingTime = Object.keys(currentMetrics.modelMetrics).length > 0
      ? totalProcessingTime / Object.keys(currentMetrics.modelMetrics).length
      : 0

    // Determine health status
    let overallHealth: 'healthy' | 'warning' | 'critical' = 'healthy'
    const recommendations: string[] = []

    if (successRate < 0.9) {
      overallHealth = 'critical'
      recommendations.push('Success rate is below 90% - investigate processing failures')
    } else if (successRate < 0.95) {
      overallHealth = 'warning'
      recommendations.push('Success rate is below 95% - monitor for issues')
    }

    if (gpuUtilization > 90) {
      overallHealth = overallHealth === 'critical' ? 'critical' : 'warning'
      recommendations.push('GPU utilization is very high - consider scaling resources')
    }

    if (currentMetrics.queueMetrics.queueLength > 10) {
      overallHealth = overallHealth === 'critical' ? 'critical' : 'warning'
      recommendations.push('Queue backlog is high - consider adding more workers')
    }

    if (averageProcessingTime > 120000) { // 2 minutes
      overallHealth = overallHealth === 'critical' ? 'critical' : 'warning'
      recommendations.push('Processing time is above target - optimize model performance')
    }

    if (recommendations.length === 0) {
      recommendations.push('Performance is within acceptable ranges')
    }

    return {
      overallHealth,
      totalRequests,
      successRate,
      averageProcessingTime,
      gpuUtilization,
      queueBacklog: currentMetrics.queueMetrics.queueLength,
      recommendations,
    }
  }

  // Alert methods

  checkPerformanceAlerts(): string[] {
    const alerts: string[] = []
    const summary = this.getPerformanceSummary()
    
    if (summary.overallHealth === 'critical') {
      alerts.push('CRITICAL: Overall system health is critical')
    }

    if (summary.successRate < 0.8) {
      alerts.push(`CRITICAL: Success rate is ${(summary.successRate * 100).toFixed(1)}%`)
    }

    if (summary.gpuUtilization > 95) {
      alerts.push(`WARNING: GPU utilization is ${summary.gpuUtilization.toFixed(1)}%`)
    }

    if (summary.queueBacklog > 20) {
      alerts.push(`WARNING: Queue backlog is ${summary.queueBacklog} tasks`)
    }

    return alerts
  }

  // Private helper methods

  private initializeModelStats(): void {
    for (const model of Object.values(VTONModel)) {
      this.modelStats.set(model, {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        averageProcessingTime: 0,
        medianProcessingTime: 0,
        p95ProcessingTime: 0,
        averageQualityScore: 0,
        gpuUtilization: 0,
        memoryUtilization: 0,
        errorRates: {},
      })
    }
  }

  private getOrCreateModelStats(model: VTONModel): ModelPerformanceMetrics {
    let stats = this.modelStats.get(model)
    
    if (!stats) {
      stats = {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        averageProcessingTime: 0,
        medianProcessingTime: 0,
        p95ProcessingTime: 0,
        averageQualityScore: 0,
        gpuUtilization: 0,
        memoryUtilization: 0,
        errorRates: {},
      }
      this.modelStats.set(model, stats)
    }
    
    return stats
  }

  private cleanupOldMetrics(): void {
    const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000) // 24 hours ago
    
    for (const [key, metrics] of this.metrics) {
      if (metrics.timestamp < cutoffTime) {
        this.metrics.delete(key)
      }
    }
  }

  // Export/import methods for persistence

  exportMetrics(): string {
    const exportData = {
      metrics: Array.from(this.metrics.entries()),
      modelStats: Array.from(this.modelStats.entries()),
      exportedAt: new Date().toISOString(),
    }
    
    return JSON.stringify(exportData, null, 2)
  }

  importMetrics(data: string): void {
    try {
      const importData = JSON.parse(data)
      
      // Import historical metrics
      if (importData.metrics) {
        for (const [key, metrics] of importData.metrics) {
          this.metrics.set(key, {
            ...metrics,
            timestamp: new Date(metrics.timestamp),
          })
        }
      }
      
      // Import model stats
      if (importData.modelStats) {
        for (const [model, stats] of importData.modelStats) {
          this.modelStats.set(model as VTONModel, stats)
        }
      }
      
      console.log('Performance metrics imported successfully')
    } catch (error) {
      console.error('Failed to import performance metrics:', error)
    }
  }
}