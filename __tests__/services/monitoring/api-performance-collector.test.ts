/**
 * @jest-environment node
 */

import { getPerformanceCollector, trackAPICall } from '../../../services/monitoring/api-performance-collector'

describe('APIPerformanceCollector', () => {
  let collector: ReturnType<typeof getPerformanceCollector>
  
  beforeEach(() => {
    collector = getPerformanceCollector()
  })

  describe('API Call Recording', () => {
    it('should record successful API calls', async () => {
      await collector.recordAPICall({
        endpoint: '/api/test',
        method: 'GET',
        statusCode: 200,
        responseTimeMs: 150,
      })

      const summary = await collector.getPerformanceSummary('hour')
      expect(summary.totalAPIRequests).toBe(1)
      expect(summary.overallSuccessRate).toBe(100)
      expect(summary.averageResponseTime).toBe(150)
    })

    it('should record failed API calls', async () => {
      await collector.recordAPICall({
        endpoint: '/api/fail',
        method: 'POST',
        statusCode: 500,
        responseTimeMs: 300,
        error: 'Internal server error',
      })

      const summary = await collector.getPerformanceSummary('hour')
      expect(summary.totalAPIRequests).toBe(1)
      expect(summary.overallSuccessRate).toBe(0)
      expect(summary.averageResponseTime).toBe(300)
    })

    it('should calculate success rate correctly with mixed results', async () => {
      // Record 3 successful and 2 failed calls
      for (let i = 0; i < 3; i++) {
        await collector.recordAPICall({
          endpoint: '/api/mixed',
          method: 'GET',
          statusCode: 200,
          responseTimeMs: 100 + i * 10,
        })
      }

      for (let i = 0; i < 2; i++) {
        await collector.recordAPICall({
          endpoint: '/api/mixed',
          method: 'GET',
          statusCode: 500,
          responseTimeMs: 200 + i * 10,
          error: 'Server error',
        })
      }

      const summary = await collector.getPerformanceSummary('hour')
      expect(summary.totalAPIRequests).toBe(5)
      expect(summary.overallSuccessRate).toBe(60) // 3/5 * 100
      expect(summary.averageResponseTime).toBe(130) // (100+110+120+200+210)/5
    })

    it('should track metadata and additional fields', async () => {
      await collector.recordAPICall({
        endpoint: '/api/metadata',
        method: 'POST',
        statusCode: 201,
        responseTimeMs: 250,
        userAgent: 'Mozilla/5.0',
        userId: 'user123',
        deviceId: 'device456',
        requestSize: 1024,
        responseSize: 2048,
        metadata: {
          feature: 'upload',
          version: '1.0',
        },
      })

      const rawMetrics = await collector.getRawMetrics('/api/metadata', 'POST', 'hour', 10)
      expect(rawMetrics.length).toBe(1)
      
      const metric = rawMetrics[0]
      expect(metric.userAgent).toBe('Mozilla/5.0')
      expect(metric.userId).toBe('user123')
      expect(metric.deviceId).toBe('device456')
      expect(metric.requestSize).toBe(1024)
      expect(metric.responseSize).toBe(2048)
      expect(metric.metadata).toEqual({
        feature: 'upload',
        version: '1.0',
      })
    })
  })

  describe('Endpoint Statistics', () => {
    beforeEach(async () => {
      // Set up test data
      const testCalls = [
        { endpoint: '/api/upload', method: 'POST', statusCode: 200, responseTimeMs: 100 },
        { endpoint: '/api/upload', method: 'POST', statusCode: 200, responseTimeMs: 150 },
        { endpoint: '/api/upload', method: 'POST', statusCode: 200, responseTimeMs: 200 },
        { endpoint: '/api/upload', method: 'POST', statusCode: 500, responseTimeMs: 300 },
        { endpoint: '/api/process', method: 'POST', statusCode: 200, responseTimeMs: 5000 },
      ]

      for (const call of testCalls) {
        await collector.recordAPICall(call)
      }
    })

    it('should get endpoint statistics', async () => {
      const stats = await collector.getEndpointStats('/api/upload', 'POST', 'hour')
      
      expect(stats).not.toBeNull()
      if (stats) {
        expect(stats.endpoint).toBe('/api/upload')
        expect(stats.method).toBe('POST')
        expect(stats.totalCalls).toBe(4)
        expect(stats.successfulCalls).toBe(3)
        expect(stats.failedCalls).toBe(1)
        expect(stats.successRate).toBe(75) // 3/4 * 100
        expect(stats.averageResponseTime).toBe(187.5) // (100+150+200+300)/4
        expect(stats.minResponseTime).toBe(100)
        expect(stats.maxResponseTime).toBe(300)
        expect(stats.medianResponseTime).toBe(175) // Middle of sorted [100,150,200,300]
      }
    })

    it('should calculate percentiles correctly', async () => {
      // Add more data points for better percentile testing
      const responseTimes = [100, 150, 200, 250, 300, 350, 400, 450, 500, 550]
      
      for (let i = 0; i < responseTimes.length; i++) {
        await collector.recordAPICall({
          endpoint: '/api/percentile',
          method: 'GET',
          statusCode: 200,
          responseTimeMs: responseTimes[i],
        })
      }

      const stats = await collector.getEndpointStats('/api/percentile', 'GET', 'hour')
      
      expect(stats).not.toBeNull()
      if (stats) {
        expect(stats.totalCalls).toBe(10)
        expect(stats.p95ResponseTime).toBe(500) // 95th percentile of sorted array
        expect(stats.p99ResponseTime).toBe(550) // 99th percentile of sorted array
        expect(stats.medianResponseTime).toBe(300) // 50th percentile
      }
    })

    it('should handle error breakdown', async () => {
      await collector.recordAPICall({
        endpoint: '/api/errors',
        method: 'GET',
        statusCode: 400,
        responseTimeMs: 100,
        error: 'Bad Request',
      })

      await collector.recordAPICall({
        endpoint: '/api/errors',
        method: 'GET',
        statusCode: 500,
        responseTimeMs: 200,
        error: 'Internal Server Error',
      })

      await collector.recordAPICall({
        endpoint: '/api/errors',
        method: 'GET',
        statusCode: 500,
        responseTimeMs: 150,
        error: 'Internal Server Error',
      })

      const stats = await collector.getEndpointStats('/api/errors', 'GET', 'hour')
      
      expect(stats).not.toBeNull()
      if (stats) {
        expect(stats.errorBreakdown).toEqual({
          'Bad Request': 1,
          'Internal Server Error': 2,
        })
        expect(stats.statusCodeBreakdown).toEqual({
          '400': 1,
          '500': 2,
        })
      }
    })

    it('should return null for non-existent endpoints', async () => {
      const stats = await collector.getEndpointStats('/api/nonexistent', 'GET', 'hour')
      expect(stats).toBeNull()
    })
  })

  describe('Performance Summary', () => {
    beforeEach(async () => {
      // Create diverse test data
      const endpoints = [
        { path: '/api/upload', calls: 10, avgTime: 200, errorRate: 0.1 },
        { path: '/api/process', calls: 5, avgTime: 5000, errorRate: 0.2 },
        { path: '/api/download', calls: 20, avgTime: 100, errorRate: 0.05 },
        { path: '/api/search', calls: 8, avgTime: 300, errorRate: 0.15 },
      ]

      for (const endpoint of endpoints) {
        for (let i = 0; i < endpoint.calls; i++) {
          const isError = Math.random() < endpoint.errorRate
          const responseTime = endpoint.avgTime + (Math.random() - 0.5) * 100
          
          await collector.recordAPICall({
            endpoint: endpoint.path,
            method: 'POST',
            statusCode: isError ? 500 : 200,
            responseTimeMs: responseTime,
            error: isError ? 'Server error' : undefined,
          })
        }
      }
    })

    it('should generate performance summary', async () => {
      const summary = await collector.getPerformanceSummary('hour')
      
      expect(summary.timeWindow).toBe('hour')
      expect(summary.totalAPIRequests).toBeGreaterThan(0)
      expect(summary.overallSuccessRate).toBeGreaterThan(0)
      expect(summary.overallSuccessRate).toBeLessThanOrEqual(100)
      expect(summary.averageResponseTime).toBeGreaterThan(0)
      expect(summary.requestsPerSecond).toBeGreaterThan(0)
      
      expect(Array.isArray(summary.topEndpoints)).toBe(true)
      expect(Array.isArray(summary.slowestEndpoints)).toBe(true)
      expect(Array.isArray(summary.errorHotspots)).toBe(true)
    })

    it('should identify top endpoints by call count', async () => {
      const summary = await collector.getPerformanceSummary('hour')
      
      expect(summary.topEndpoints.length).toBeGreaterThan(0)
      
      // Should be sorted by calls (descending)
      if (summary.topEndpoints.length > 1) {
        expect(summary.topEndpoints[0].calls).toBeGreaterThanOrEqual(
          summary.topEndpoints[1].calls
        )
      }
      
      const topEndpoint = summary.topEndpoints[0]
      expect(topEndpoint.endpoint).toBeDefined()
      expect(topEndpoint.method).toBeDefined()
      expect(typeof topEndpoint.calls).toBe('number')
      expect(typeof topEndpoint.averageResponseTime).toBe('number')
      expect(typeof topEndpoint.successRate).toBe('number')
    })

    it('should identify slowest endpoints', async () => {
      const summary = await collector.getPerformanceSummary('hour')
      
      expect(summary.slowestEndpoints.length).toBeGreaterThan(0)
      
      // Should be sorted by response time (descending)
      if (summary.slowestEndpoints.length > 1) {
        expect(summary.slowestEndpoints[0].averageResponseTime).toBeGreaterThanOrEqual(
          summary.slowestEndpoints[1].averageResponseTime
        )
      }
      
      const slowestEndpoint = summary.slowestEndpoints[0]
      expect(slowestEndpoint.endpoint).toBeDefined()
      expect(slowestEndpoint.method).toBeDefined()
      expect(typeof slowestEndpoint.averageResponseTime).toBe('number')
      expect(typeof slowestEndpoint.p95ResponseTime).toBe('number')
    })

    it('should identify error hotspots', async () => {
      const summary = await collector.getPerformanceSummary('hour')
      
      // Filter out endpoints with no errors
      const errorEndpoints = summary.errorHotspots.filter(spot => spot.errorCount > 0)
      
      if (errorEndpoints.length > 0) {
        // Should be sorted by error rate (descending)
        if (errorEndpoints.length > 1) {
          expect(errorEndpoints[0].errorRate).toBeGreaterThanOrEqual(
            errorEndpoints[1].errorRate
          )
        }
        
        const errorHotspot = errorEndpoints[0]
        expect(errorHotspot.endpoint).toBeDefined()
        expect(errorHotspot.method).toBeDefined()
        expect(typeof errorHotspot.errorCount).toBe('number')
        expect(typeof errorHotspot.errorRate).toBe('number')
        expect(Array.isArray(errorHotspot.topErrors)).toBe(true)
        expect(errorHotspot.errorCount).toBeGreaterThan(0)
        expect(errorHotspot.errorRate).toBeGreaterThan(0)
      }
    })
  })

  describe('Raw Metrics Retrieval', () => {
    it('should retrieve raw metrics with filters', async () => {
      await collector.recordAPICall({
        endpoint: '/api/test1',
        method: 'GET',
        statusCode: 200,
        responseTimeMs: 100,
      })

      await collector.recordAPICall({
        endpoint: '/api/test2',
        method: 'POST',
        statusCode: 201,
        responseTimeMs: 150,
      })

      // Get all metrics
      const allMetrics = await collector.getRawMetrics(undefined, undefined, 'hour', 100)
      expect(allMetrics.length).toBeGreaterThanOrEqual(2)

      // Filter by endpoint
      const test1Metrics = await collector.getRawMetrics('/api/test1', undefined, 'hour', 100)
      expect(test1Metrics.length).toBe(1)
      expect(test1Metrics[0].endpoint).toBe('/api/test1')

      // Filter by method
      const postMetrics = await collector.getRawMetrics(undefined, 'POST', 'hour', 100)
      expect(postMetrics.length).toBe(1)
      expect(postMetrics[0].method).toBe('POST')

      // Filter by both
      const specificMetrics = await collector.getRawMetrics('/api/test2', 'POST', 'hour', 100)
      expect(specificMetrics.length).toBe(1)
      expect(specificMetrics[0].endpoint).toBe('/api/test2')
      expect(specificMetrics[0].method).toBe('POST')
    })

    it('should respect limit parameter', async () => {
      // Add multiple metrics
      for (let i = 0; i < 10; i++) {
        await collector.recordAPICall({
          endpoint: '/api/limit',
          method: 'GET',
          statusCode: 200,
          responseTimeMs: 100 + i,
        })
      }

      const limitedMetrics = await collector.getRawMetrics('/api/limit', undefined, 'hour', 5)
      expect(limitedMetrics.length).toBe(5)

      // Should be sorted by timestamp (newest first)
      if (limitedMetrics.length > 1) {
        expect(limitedMetrics[0].timestamp.getTime()).toBeGreaterThanOrEqual(
          limitedMetrics[1].timestamp.getTime()
        )
      }
    })
  })

  describe('Track API Call Helper', () => {
    it('should track successful API calls automatically', async () => {
      const mockAPICall = jest.fn().mockResolvedValue({ data: 'success' })
      
      const result = await trackAPICall('/api/helper', 'GET', mockAPICall, {
        feature: 'test'
      })

      expect(result).toEqual({ data: 'success' })
      expect(mockAPICall).toHaveBeenCalled()

      // Verify metrics were recorded
      const stats = await collector.getEndpointStats('/api/helper', 'GET', 'hour')
      expect(stats).not.toBeNull()
      if (stats) {
        expect(stats.totalCalls).toBe(1)
        expect(stats.successfulCalls).toBe(1)
        expect(stats.successRate).toBe(100)
      }
    })

    it('should track failed API calls automatically', async () => {
      const mockError = new Error('API call failed')
      const mockAPICall = jest.fn().mockRejectedValue(mockError)
      
      await expect(
        trackAPICall('/api/helper-fail', 'POST', mockAPICall)
      ).rejects.toThrow('API call failed')

      expect(mockAPICall).toHaveBeenCalled()

      // Verify error metrics were recorded
      const stats = await collector.getEndpointStats('/api/helper-fail', 'POST', 'hour')
      expect(stats).not.toBeNull()
      if (stats) {
        expect(stats.totalCalls).toBe(1)
        expect(stats.failedCalls).toBe(1)
        expect(stats.successRate).toBe(0)
        expect(stats.errorBreakdown['API call failed']).toBe(1)
      }
    })

    it('should measure response time accurately', async () => {
      const mockAPICall = jest.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100))
        return { data: 'delayed' }
      })
      
      const startTime = Date.now()
      await trackAPICall('/api/timing', 'GET', mockAPICall)
      const endTime = Date.now()
      const actualDuration = endTime - startTime

      const stats = await collector.getEndpointStats('/api/timing', 'GET', 'hour')
      expect(stats).not.toBeNull()
      if (stats) {
        expect(stats.averageResponseTime).toBeGreaterThan(50) // At least some delay
        expect(stats.averageResponseTime).toBeLessThan(actualDuration + 50) // Within reasonable bounds
      }
    })
  })
})