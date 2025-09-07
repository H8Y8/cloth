/**
 * API Performance Metrics Collector
 * 
 * Tracks and collects performance metrics for API calls:
 * - Response times for internal and external APIs
 * - Success/error rates by endpoint
 * - Throughput and concurrency metrics
 * - Detailed error analysis
 * - Performance trends over time
 */

interface APICallMetric {
  endpoint: string
  method: string
  statusCode: number
  responseTimeMs: number
  success: boolean
  error?: string
  timestamp: Date
  userAgent?: string
  userId?: string
  deviceId?: string
  requestSize?: number
  responseSize?: number
  metadata?: Record<string, any>
}

interface EndpointPerformanceStats {
  endpoint: string
  method: string
  totalCalls: number
  successfulCalls: number
  failedCalls: number
  successRate: number
  averageResponseTime: number
  medianResponseTime: number
  p95ResponseTime: number
  p99ResponseTime: number
  minResponseTime: number
  maxResponseTime: number
  totalResponseTime: number
  lastCalled: Date
  errorBreakdown: Record<string, number>
  statusCodeBreakdown: Record<string, number>
}

interface PerformanceSummary {
  timeWindow: string
  totalAPIRequests: number
  overallSuccessRate: number
  averageResponseTime: number
  requestsPerSecond: number
  topEndpoints: Array<{
    endpoint: string
    method: string
    calls: number
    averageResponseTime: number
    successRate: number
  }>
  slowestEndpoints: Array<{
    endpoint: string
    method: string
    averageResponseTime: number
    p95ResponseTime: number
  }>
  errorHotspots: Array<{
    endpoint: string
    method: string
    errorCount: number
    errorRate: number
    topErrors: string[]
  }>
  performanceTrends: {
    hourly: number[]
    daily: number[]
  }
}

class APIPerformanceCollector {
  private metrics: APICallMetric[] = []
  private readonly maxMetrics = 50000 // Keep last 50k metrics in memory
  private readonly cleanupInterval = 60 * 60 * 1000 // Cleanup every hour

  constructor() {
    // Start cleanup interval
    setInterval(() => this.cleanup(), this.cleanupInterval)
  }

  /**
   * Record an API call metric
   */
  async recordAPICall(metric: Omit<APICallMetric, 'timestamp' | 'success'>): Promise<void> {
    const fullMetric: APICallMetric = {
      ...metric,
      timestamp: new Date(),
      success: metric.statusCode >= 200 && metric.statusCode < 400,
    }

    this.metrics.push(fullMetric)

    // Log slow requests
    if (fullMetric.responseTimeMs > 5000) { // > 5 seconds
      console.warn('Slow API call detected:', {
        endpoint: fullMetric.endpoint,
        method: fullMetric.method,
        responseTime: fullMetric.responseTimeMs,
        statusCode: fullMetric.statusCode,
      })
    }

    // Log errors
    if (!fullMetric.success) {
      console.error('API call failed:', {
        endpoint: fullMetric.endpoint,
        method: fullMetric.method,
        statusCode: fullMetric.statusCode,
        error: fullMetric.error,
      })
    }

    // Keep metrics within limit
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics)
    }
  }

  /**
   * Get performance statistics for a specific endpoint
   */
  async getEndpointStats(
    endpoint: string,
    method?: string,
    timeWindow: 'hour' | 'day' | 'week' = 'day'
  ): Promise<EndpointPerformanceStats | null> {
    const cutoff = this.getTimeCutoff(timeWindow)
    const filteredMetrics = this.metrics.filter(m => 
      m.endpoint === endpoint &&
      (method ? m.method === method : true) &&
      m.timestamp >= cutoff
    )

    if (filteredMetrics.length === 0) {
      return null
    }

    const responseTimes = filteredMetrics.map(m => m.responseTimeMs).sort((a, b) => a - b)
    const successfulCalls = filteredMetrics.filter(m => m.success).length
    const failedCalls = filteredMetrics.length - successfulCalls

    // Error breakdown
    const errorBreakdown: Record<string, number> = {}
    const statusCodeBreakdown: Record<string, number> = {}
    
    filteredMetrics.forEach(m => {
      if (m.error) {
        errorBreakdown[m.error] = (errorBreakdown[m.error] || 0) + 1
      }
      statusCodeBreakdown[m.statusCode.toString()] = (statusCodeBreakdown[m.statusCode.toString()] || 0) + 1
    })

    return {
      endpoint,
      method: method || 'ALL',
      totalCalls: filteredMetrics.length,
      successfulCalls,
      failedCalls,
      successRate: (successfulCalls / filteredMetrics.length) * 100,
      averageResponseTime: responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length,
      medianResponseTime: responseTimes[Math.floor(responseTimes.length / 2)],
      p95ResponseTime: responseTimes[Math.floor(responseTimes.length * 0.95)],
      p99ResponseTime: responseTimes[Math.floor(responseTimes.length * 0.99)],
      minResponseTime: responseTimes[0],
      maxResponseTime: responseTimes[responseTimes.length - 1],
      totalResponseTime: responseTimes.reduce((sum, time) => sum + time, 0),
      lastCalled: filteredMetrics[filteredMetrics.length - 1].timestamp,
      errorBreakdown,
      statusCodeBreakdown,
    }
  }

  /**
   * Get overall performance summary
   */
  async getPerformanceSummary(timeWindow: 'hour' | 'day' | 'week' = 'day'): Promise<PerformanceSummary> {
    const cutoff = this.getTimeCutoff(timeWindow)
    const recentMetrics = this.metrics.filter(m => m.timestamp >= cutoff)

    if (recentMetrics.length === 0) {
      return this.getEmptySummary(timeWindow)
    }

    const successfulCalls = recentMetrics.filter(m => m.success).length
    const overallSuccessRate = (successfulCalls / recentMetrics.length) * 100
    const averageResponseTime = recentMetrics.reduce((sum, m) => sum + m.responseTimeMs, 0) / recentMetrics.length

    // Calculate requests per second
    const timeSpanMs = Date.now() - cutoff.getTime()
    const requestsPerSecond = (recentMetrics.length / timeSpanMs) * 1000

    // Group by endpoint and method
    const endpointGroups = new Map<string, APICallMetric[]>()
    recentMetrics.forEach(metric => {
      const key = `${metric.method} ${metric.endpoint}`
      if (!endpointGroups.has(key)) {
        endpointGroups.set(key, [])
      }
      endpointGroups.get(key)!.push(metric)
    })

    // Top endpoints by call count
    const topEndpoints = Array.from(endpointGroups.entries())
      .map(([key, metrics]) => {
        const [method, endpoint] = key.split(' ', 2)
        const successCount = metrics.filter(m => m.success).length
        const avgResponseTime = metrics.reduce((sum, m) => sum + m.responseTimeMs, 0) / metrics.length
        
        return {
          endpoint,
          method,
          calls: metrics.length,
          averageResponseTime: avgResponseTime,
          successRate: (successCount / metrics.length) * 100,
        }
      })
      .sort((a, b) => b.calls - a.calls)
      .slice(0, 10)

    // Slowest endpoints
    const slowestEndpoints = Array.from(endpointGroups.entries())
      .map(([key, metrics]) => {
        const [method, endpoint] = key.split(' ', 2)
        const responseTimes = metrics.map(m => m.responseTimeMs).sort((a, b) => a - b)
        const avgResponseTime = responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length
        const p95ResponseTime = responseTimes[Math.floor(responseTimes.length * 0.95)]
        
        return {
          endpoint,
          method,
          averageResponseTime: avgResponseTime,
          p95ResponseTime,
        }
      })
      .sort((a, b) => b.averageResponseTime - a.averageResponseTime)
      .slice(0, 10)

    // Error hotspots
    const errorHotspots = Array.from(endpointGroups.entries())
      .map(([key, metrics]) => {
        const [method, endpoint] = key.split(' ', 2)
        const errorMetrics = metrics.filter(m => !m.success)
        const errorCount = errorMetrics.length
        const errorRate = (errorCount / metrics.length) * 100
        
        const topErrors = Object.entries(
          errorMetrics.reduce((acc, m) => {
            if (m.error) {
              acc[m.error] = (acc[m.error] || 0) + 1
            }
            return acc
          }, {} as Record<string, number>)
        )
        .sort(([,a], [,b]) => b - a)
        .slice(0, 3)
        .map(([error]) => error)
        
        return {
          endpoint,
          method,
          errorCount,
          errorRate,
          topErrors,
        }
      })
      .filter(spot => spot.errorCount > 0)
      .sort((a, b) => b.errorRate - a.errorRate)
      .slice(0, 10)

    // Performance trends (simplified - hourly buckets for the time window)
    const trends = this.calculateTrends(recentMetrics, timeWindow)

    return {
      timeWindow,
      totalAPIRequests: recentMetrics.length,
      overallSuccessRate,
      averageResponseTime,
      requestsPerSecond,
      topEndpoints,
      slowestEndpoints,
      errorHotspots,
      performanceTrends: trends,
    }
  }

  /**
   * Get raw metrics for analysis
   */
  async getRawMetrics(
    endpoint?: string,
    method?: string,
    timeWindow: 'hour' | 'day' | 'week' = 'day',
    limit: number = 1000
  ): Promise<APICallMetric[]> {
    const cutoff = this.getTimeCutoff(timeWindow)
    let filteredMetrics = this.metrics.filter(m => m.timestamp >= cutoff)

    if (endpoint) {
      filteredMetrics = filteredMetrics.filter(m => m.endpoint === endpoint)
    }

    if (method) {
      filteredMetrics = filteredMetrics.filter(m => m.method === method)
    }

    return filteredMetrics
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit)
  }

  private getTimeCutoff(timeWindow: 'hour' | 'day' | 'week'): Date {
    const now = new Date()
    switch (timeWindow) {
      case 'hour':
        return new Date(now.getTime() - 60 * 60 * 1000)
      case 'day':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000)
      case 'week':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      default:
        return new Date(now.getTime() - 24 * 60 * 60 * 1000)
    }
  }

  private getEmptySummary(timeWindow: string): PerformanceSummary {
    return {
      timeWindow,
      totalAPIRequests: 0,
      overallSuccessRate: 0,
      averageResponseTime: 0,
      requestsPerSecond: 0,
      topEndpoints: [],
      slowestEndpoints: [],
      errorHotspots: [],
      performanceTrends: {
        hourly: [],
        daily: [],
      },
    }
  }

  private calculateTrends(metrics: APICallMetric[], timeWindow: string) {
    // Simple trend calculation - group by hour/day and calculate average response time
    const buckets = new Map<string, number[]>()
    
    metrics.forEach(metric => {
      const bucket = timeWindow === 'hour' 
        ? metric.timestamp.toISOString().substr(0, 13) // YYYY-MM-DDTHH
        : metric.timestamp.toISOString().substr(0, 10)  // YYYY-MM-DD
      
      if (!buckets.has(bucket)) {
        buckets.set(bucket, [])
      }
      buckets.get(bucket)!.push(metric.responseTimeMs)
    })

    const hourly = Array.from(buckets.values()).map(responseTimes => 
      responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length
    ).slice(-24) // Last 24 hours/days

    return {
      hourly,
      daily: hourly, // Simplified - in production, calculate separately
    }
  }

  private cleanup(): void {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Keep 7 days
    const beforeCount = this.metrics.length
    
    this.metrics = this.metrics.filter(m => m.timestamp >= cutoff)
    
    const cleanedCount = beforeCount - this.metrics.length
    if (cleanedCount > 0) {
      console.log(`API Performance: Cleaned up ${cleanedCount} old metrics, ${this.metrics.length} remaining`)
    }
  }
}

// Singleton instance
let performanceCollector: APIPerformanceCollector | null = null

export function getPerformanceCollector(): APIPerformanceCollector {
  if (!performanceCollector) {
    performanceCollector = new APIPerformanceCollector()
  }
  return performanceCollector
}

// Helper function to wrap API calls with automatic performance tracking
export async function trackAPICall<T>(
  endpoint: string,
  method: string,
  apiCall: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  const startTime = Date.now()
  let statusCode = 200
  let error: string | undefined
  
  try {
    const result = await apiCall()
    return result
  } catch (err) {
    statusCode = err instanceof Error && 'status' in err ? (err as any).status || 500 : 500
    error = err instanceof Error ? err.message : 'Unknown error'
    throw err
  } finally {
    const responseTime = Date.now() - startTime
    
    await getPerformanceCollector().recordAPICall({
      endpoint,
      method,
      statusCode,
      responseTimeMs: responseTime,
      error,
      metadata,
    })
  }
}