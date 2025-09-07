/**
 * @jest-environment node
 */

import { ExternalAPIMonitor } from '../../../services/monitoring/external-api-monitor'

// Mock fetch globally
global.fetch = jest.fn()

describe('ExternalAPIMonitor', () => {
  let monitor: ExternalAPIMonitor
  const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

  beforeEach(() => {
    monitor = new ExternalAPIMonitor({
      checkIntervalMs: 1000,
      timeoutMs: 5000,
      enableCostTracking: true,
      enablePerformanceTracking: true,
    })
    
    // Clear all mocks before each test
    mockFetch.mockClear()
  })

  afterEach(async () => {
    await monitor.stop()
  })

  describe('Service Health Checks', () => {
    it('should start and stop monitoring successfully', async () => {
      expect(monitor).toBeDefined()
      
      // Mock successful health check responses
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: () => Promise.resolve({}),
      } as Response)

      await monitor.start()
      
      // Give it a moment to perform initial health checks
      await new Promise(resolve => setTimeout(resolve, 100))
      
      await monitor.stop()
    })

    it('should get overall health status', async () => {
      // Mock health check responses for all services
      mockFetch
        .mockResolvedValueOnce({ // VTON health check
          ok: true,
          status: 200,
          statusText: 'OK',
          json: () => Promise.resolve({}),
        } as Response)
        .mockResolvedValueOnce({ // Nano Banana health check
          ok: true,
          status: 200,
          statusText: 'OK',
          json: () => Promise.resolve({}),
        } as Response)
        .mockResolvedValueOnce({ // Storage health check
          ok: true,
          status: 200,
          statusText: 'OK',
          json: () => Promise.resolve({}),
        } as Response)

      await monitor.start()
      
      // Wait for health checks to complete
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const overallHealth = await monitor.getOverallHealth()
      
      expect(overallHealth).toEqual({
        status: expect.any(String),
        healthyServices: expect.any(Number),
        totalServices: expect.any(Number),
        issues: expect.any(Array),
      })
      
      expect(['healthy', 'degraded', 'critical']).toContain(overallHealth.status)
      expect(overallHealth.totalServices).toBeGreaterThan(0)
    })

    it('should get service status for specific services', async () => {
      // Mock VTON service health check
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: () => Promise.resolve({}),
      } as Response)

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const vtonStatus = await monitor.getServiceStatus('vton')
      
      if (vtonStatus) {
        expect(vtonStatus).toHaveProperty('service', 'vton')
        expect(vtonStatus).toHaveProperty('status')
        expect(vtonStatus).toHaveProperty('health')
        expect(vtonStatus).toHaveProperty('performance')
        expect(vtonStatus).toHaveProperty('cost')
        expect(vtonStatus).toHaveProperty('alerts')
        
        expect(['healthy', 'degraded', 'down', 'unknown']).toContain(vtonStatus.status)
      }
    })

    it('should handle service health check failures', async () => {
      // Mock failed health check
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const vtonStatus = await monitor.getServiceStatus('vton')
      
      if (vtonStatus) {
        expect(vtonStatus.status).toBe('down')
        expect(vtonStatus.health.healthy).toBe(false)
        expect(vtonStatus.health.issues.length).toBeGreaterThan(0)
        expect(vtonStatus.alerts.length).toBeGreaterThan(0)
      }
    })

    it('should get all service statuses', async () => {
      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const allStatuses = await monitor.getAllServiceStatuses()
      
      expect(Array.isArray(allStatuses)).toBe(true)
      
      if (allStatuses.length > 0) {
        const status = allStatuses[0]
        expect(status).toHaveProperty('service')
        expect(status).toHaveProperty('status')
        expect(status).toHaveProperty('health')
        expect(status).toHaveProperty('performance')
        expect(status).toHaveProperty('cost')
      }
    })
  })

  describe('Performance Metrics', () => {
    it('should generate performance metrics for VTON service', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: () => Promise.resolve({}),
      } as Response)

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const vtonStatus = await monitor.getServiceStatus('vton')
      
      if (vtonStatus) {
        const performance = vtonStatus.performance
        
        expect(performance.service).toBe('vton')
        expect(typeof performance.averageResponseTime).toBe('number')
        expect(typeof performance.medianResponseTime).toBe('number')
        expect(typeof performance.p95ResponseTime).toBe('number')
        expect(typeof performance.p99ResponseTime).toBe('number')
        expect(typeof performance.successRate).toBe('number')
        expect(typeof performance.errorRate).toBe('number')
        expect(typeof performance.requestCount).toBe('number')
        expect(performance.period).toBe('1h')
        expect(performance.lastUpdated).toBeInstanceOf(Date)
        
        // Validate ranges
        expect(performance.successRate).toBeGreaterThanOrEqual(0)
        expect(performance.successRate).toBeLessThanOrEqual(100)
        expect(performance.errorRate).toBeGreaterThanOrEqual(0)
        expect(performance.errorRate).toBeLessThanOrEqual(100)
      }
    })

    it('should generate different metrics for different services', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({}) } as Response) // VTON
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({}) } as Response) // Nano Banana
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({}) } as Response) // Storage

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 300))
      
      const allStatuses = await monitor.getAllServiceStatuses()
      
      if (allStatuses.length >= 2) {
        const service1 = allStatuses[0]
        const service2 = allStatuses[1]
        
        // Services should have different performance characteristics
        expect(service1.service).not.toBe(service2.service)
        
        // Response times should generally be different (allowing for some randomness)
        const timeDiff = Math.abs(
          service1.performance.averageResponseTime - service2.performance.averageResponseTime
        )
        expect(timeDiff).toBeGreaterThan(100) // At least 100ms difference expected
      }
    })
  })

  describe('Cost Metrics', () => {
    it('should generate cost metrics for all services', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      } as Response)

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 300))
      
      const allStatuses = await monitor.getAllServiceStatuses()
      
      expect(allStatuses.length).toBeGreaterThan(0)
      
      for (const status of allStatuses) {
        const cost = status.cost
        
        expect(typeof cost.service).toBe('string')
        expect(typeof cost.totalCost).toBe('number')
        expect(typeof cost.costPerRequest).toBe('number')
        expect(typeof cost.requestCount).toBe('number')
        expect(typeof cost.quotaUsed).toBe('number')
        expect(typeof cost.quotaLimit).toBe('number')
        expect(typeof cost.quotaPercentage).toBe('number')
        expect(cost.period).toBe('daily')
        expect(cost.lastUpdated).toBeInstanceOf(Date)
        
        // Validate cost metrics are reasonable
        expect(cost.totalCost).toBeGreaterThanOrEqual(0)
        expect(cost.costPerRequest).toBeGreaterThanOrEqual(0)
        expect(cost.requestCount).toBeGreaterThanOrEqual(0)
        expect(cost.quotaUsed).toBeGreaterThanOrEqual(0)
        expect(cost.quotaLimit).toBeGreaterThanOrEqual(0)
        
        // Calculate quota percentage
        if (cost.quotaLimit > 0) {
          const expectedPercentage = (cost.quotaUsed / cost.quotaLimit) * 100
          expect(Math.abs(cost.quotaPercentage - expectedPercentage)).toBeLessThan(0.1)
        }
      }
    })

    it('should have different cost structures for different services', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      } as Response)

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 300))
      
      const allStatuses = await monitor.getAllServiceStatuses()
      const services = ['vton', 'nanoBanana', 'storage']
      
      // Check that we have metrics for expected services
      for (const serviceName of services) {
        const serviceStatus = allStatuses.find(s => s.service === serviceName)
        expect(serviceStatus).toBeDefined()
        
        if (serviceStatus) {
          // VTON should be more expensive than storage
          if (serviceName === 'vton') {
            expect(serviceStatus.cost.costPerRequest).toBeGreaterThan(0.1)
          } else if (serviceName === 'storage') {
            expect(serviceStatus.cost.costPerRequest).toBeLessThan(0.01)
          }
        }
      }
    })
  })

  describe('Error Handling', () => {
    it('should handle network timeouts gracefully', async () => {
      // Mock timeout error
      mockFetch.mockRejectedValueOnce(new Error('Request timeout'))

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const overallHealth = await monitor.getOverallHealth()
      
      // Should still return a valid response even with errors
      expect(overallHealth).toBeDefined()
      expect(typeof overallHealth.status).toBe('string')
      expect(Array.isArray(overallHealth.issues)).toBe(true)
    })

    it('should handle HTTP error status codes', async () => {
      // Mock 500 error
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: () => Promise.resolve({}),
      } as Response)

      await monitor.start()
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const vtonStatus = await monitor.getServiceStatus('vton')
      
      if (vtonStatus) {
        expect(vtonStatus.status).toBe('degraded')
        expect(vtonStatus.health.healthy).toBe(false)
        expect(vtonStatus.health.issues.length).toBeGreaterThan(0)
        expect(vtonStatus.health.issues[0]).toContain('500')
      }
    })

    it('should return null for non-existent services', async () => {
      const nonExistentService = await monitor.getServiceStatus('nonexistent')
      expect(nonExistentService).toBeNull()
    })
  })
})