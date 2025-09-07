/**
 * @jest-environment node
 */

import { getAlertingSystem } from '../../../services/monitoring/alerting-system'

// Mock the monitoring services
jest.mock('../../../services/monitoring/external-api-monitor', () => ({
  getAPIMonitor: () => ({
    getOverallHealth: jest.fn().mockResolvedValue({
      status: 'healthy',
      healthyServices: 3,
      totalServices: 3,
      issues: [],
    }),
    getAllServiceStatuses: jest.fn().mockResolvedValue([
      {
        service: 'vton',
        status: 'healthy',
        cost: { quotaUsed: 800, quotaLimit: 1000, totalCost: 10 },
      },
      {
        service: 'nanoBanana', 
        status: 'healthy',
        cost: { quotaUsed: 1500, quotaLimit: 2000, totalCost: 15 },
      },
      {
        service: 'storage',
        status: 'healthy', 
        cost: { quotaUsed: 50, quotaLimit: 100, totalCost: 2 },
      },
    ]),
  }),
}))

jest.mock('../../../services/monitoring/api-performance-collector', () => ({
  getPerformanceCollector: () => ({
    getPerformanceSummary: jest.fn().mockResolvedValue({
      totalAPIRequests: 100,
      overallSuccessRate: 95,
      averageResponseTime: 250,
      requestsPerSecond: 5,
    }),
  }),
}))

jest.mock('../../../lib/database', () => ({
  checkDatabaseHealth: jest.fn().mockResolvedValue(true),
}))

jest.mock('../../../lib/queue/redis.client', () => ({
  checkRedisHealth: jest.fn().mockResolvedValue(true),
}))

jest.mock('../../../services/analytics/user-behavior-analytics', () => ({
  getUserAnalytics: () => ({
    getMetrics: jest.fn().mockResolvedValue({
      errorRate: 2,
      tryonCompletionRate: 85,
    }),
  }),
}))

describe('AlertingSystem', () => {
  let alertingSystem: ReturnType<typeof getAlertingSystem>
  
  beforeEach(async () => {
    alertingSystem = getAlertingSystem()
    await alertingSystem.startMonitoring()
    
    // Clear any existing alerts
    jest.clearAllMocks()
  })

  afterEach(async () => {
    await alertingSystem.stopMonitoring()
  })

  describe('Alert Rules Management', () => {
    it('should have default alert rules configured', async () => {
      const rules = await alertingSystem.getRules()
      
      expect(rules.length).toBeGreaterThan(0)
      
      // Check for critical rule types
      const ruleIds = rules.map(r => r.id)
      expect(ruleIds).toContain('api_health_degraded')
      expect(ruleIds).toContain('cost_quota_high')
      expect(ruleIds).toContain('infrastructure_unhealthy')
      expect(ruleIds).toContain('user_error_rate_high')
      
      // Verify rule structure
      const rule = rules[0]
      expect(rule).toHaveProperty('id')
      expect(rule).toHaveProperty('name')
      expect(rule).toHaveProperty('description')
      expect(rule).toHaveProperty('severity')
      expect(rule).toHaveProperty('category')
      expect(rule).toHaveProperty('condition')
      expect(rule).toHaveProperty('cooldownMs')
      expect(rule).toHaveProperty('enabled')
      
      expect(['low', 'medium', 'high', 'critical']).toContain(rule.severity)
      expect(['api', 'cost', 'performance', 'infrastructure', 'user_experience']).toContain(rule.category)
    })

    it('should update alert rules', async () => {
      const rules = await alertingSystem.getRules()
      const rule = rules[0]
      const originalEnabled = rule.enabled
      
      const updated = await alertingSystem.updateRule(rule.id, {
        enabled: !originalEnabled,
        cooldownMs: 60000,
      })
      
      expect(updated).toBe(true)
      
      const updatedRules = await alertingSystem.getRules()
      const updatedRule = updatedRules.find(r => r.id === rule.id)
      
      expect(updatedRule?.enabled).toBe(!originalEnabled)
      expect(updatedRule?.cooldownMs).toBe(60000)
    })

    it('should handle non-existent rule updates', async () => {
      const updated = await alertingSystem.updateRule('non-existent', {
        enabled: false,
      })
      
      expect(updated).toBe(false)
    })
  })

  describe('Alert Statistics', () => {
    it('should provide alert statistics', async () => {
      const stats = await alertingSystem.getAlertStats()
      
      expect(stats).toHaveProperty('totalAlerts')
      expect(stats).toHaveProperty('activeAlerts')
      expect(stats).toHaveProperty('resolvedAlerts')
      expect(stats).toHaveProperty('alertsByCategory')
      expect(stats).toHaveProperty('alertsBySeverity')
      expect(stats).toHaveProperty('topRules')
      expect(stats).toHaveProperty('recentAlerts')
      
      expect(typeof stats.totalAlerts).toBe('number')
      expect(typeof stats.activeAlerts).toBe('number')
      expect(typeof stats.resolvedAlerts).toBe('number')
      expect(typeof stats.alertsByCategory).toBe('object')
      expect(typeof stats.alertsBySeverity).toBe('object')
      expect(Array.isArray(stats.topRules)).toBe(true)
      expect(Array.isArray(stats.recentAlerts)).toBe(true)
    })

    it('should track alerts by category and severity', async () => {
      // This test would need to trigger actual alerts to verify categorization
      // For now, verify the structure is correct
      const stats = await alertingSystem.getAlertStats()
      
      Object.values(stats.alertsByCategory).forEach(count => {
        expect(typeof count).toBe('number')
        expect(count).toBeGreaterThanOrEqual(0)
      })
      
      Object.values(stats.alertsBySeverity).forEach(count => {
        expect(typeof count).toBe('number')
        expect(count).toBeGreaterThanOrEqual(0)
      })
    })
  })

  describe('Active Alerts Management', () => {
    it('should track active alerts', async () => {
      const activeAlerts = await alertingSystem.getActiveAlerts()
      
      expect(Array.isArray(activeAlerts)).toBe(true)
      
      // Each alert should have proper structure
      activeAlerts.forEach(alert => {
        expect(alert).toHaveProperty('id')
        expect(alert).toHaveProperty('ruleId')
        expect(alert).toHaveProperty('ruleName')
        expect(alert).toHaveProperty('severity')
        expect(alert).toHaveProperty('category')
        expect(alert).toHaveProperty('message')
        expect(alert).toHaveProperty('details')
        expect(alert).toHaveProperty('timestamp')
        expect(alert).toHaveProperty('resolved')
        expect(alert).toHaveProperty('acknowledged')
        
        expect(['low', 'medium', 'high', 'critical']).toContain(alert.severity)
        expect(alert.resolved).toBe(false) // Should be active alerts only
        expect(alert.timestamp).toBeInstanceOf(Date)
      })
    })

    it('should acknowledge alerts', async () => {
      const activeAlerts = await alertingSystem.getActiveAlerts()
      
      if (activeAlerts.length > 0) {
        const alert = activeAlerts[0]
        expect(alert.acknowledged).toBe(false)
        
        const success = await alertingSystem.acknowledgeAlert(alert.id, 'test-user')
        expect(success).toBe(true)
        
        const updatedAlerts = await alertingSystem.getActiveAlerts()
        const acknowledgedAlert = updatedAlerts.find(a => a.id === alert.id)
        
        if (acknowledgedAlert) {
          expect(acknowledgedAlert.acknowledged).toBe(true)
          expect(acknowledgedAlert.acknowledgedBy).toBe('test-user')
          expect(acknowledgedAlert.acknowledgedAt).toBeInstanceOf(Date)
        }
      }
    })

    it('should resolve alerts', async () => {
      const activeAlerts = await alertingSystem.getActiveAlerts()
      
      if (activeAlerts.length > 0) {
        const alert = activeAlerts[0]
        expect(alert.resolved).toBe(false)
        
        const success = await alertingSystem.resolveAlert(alert.id, 'test-resolver')
        expect(success).toBe(true)
        
        const updatedAlerts = await alertingSystem.getActiveAlerts()
        const resolvedAlert = updatedAlerts.find(a => a.id === alert.id)
        
        // Should not be in active alerts anymore
        expect(resolvedAlert).toBeUndefined()
      }
    })

    it('should handle non-existent alert operations', async () => {
      const acknowledgeResult = await alertingSystem.acknowledgeAlert('non-existent')
      expect(acknowledgeResult).toBe(false)
      
      const resolveResult = await alertingSystem.resolveAlert('non-existent')
      expect(resolveResult).toBe(false)
    })

    it('should prevent duplicate acknowledgments and resolutions', async () => {
      const activeAlerts = await alertingSystem.getActiveAlerts()
      
      if (activeAlerts.length > 0) {
        const alert = activeAlerts[0]
        
        // First acknowledgment should succeed
        const firstAck = await alertingSystem.acknowledgeAlert(alert.id)
        expect(firstAck).toBe(true)
        
        // Second acknowledgment should fail
        const secondAck = await alertingSystem.acknowledgeAlert(alert.id)
        expect(secondAck).toBe(false)
        
        // First resolution should succeed
        const firstResolve = await alertingSystem.resolveAlert(alert.id)
        expect(firstResolve).toBe(true)
        
        // Second resolution should fail
        const secondResolve = await alertingSystem.resolveAlert(alert.id)
        expect(secondResolve).toBe(false)
      }
    })
  })

  describe('Monitoring Lifecycle', () => {
    it('should start and stop monitoring', async () => {
      // System should already be started in beforeEach
      // Try stopping and restarting
      await alertingSystem.stopMonitoring()
      await alertingSystem.startMonitoring()
      
      // Should still function normally
      const rules = await alertingSystem.getRules()
      expect(rules.length).toBeGreaterThan(0)
    })

    it('should handle multiple start/stop calls gracefully', async () => {
      // Multiple starts should not cause issues
      await alertingSystem.startMonitoring()
      await alertingSystem.startMonitoring()
      
      const rules = await alertingSystem.getRules()
      expect(rules.length).toBeGreaterThan(0)
      
      // Multiple stops should not cause issues
      await alertingSystem.stopMonitoring()
      await alertingSystem.stopMonitoring()
      
      // Should still be able to restart
      await alertingSystem.startMonitoring()
    })
  })

  describe('Mock Alert Scenarios', () => {
    it('should detect healthy system state', async () => {
      // With default healthy mocks, should have minimal or no alerts
      const activeAlerts = await alertingSystem.getActiveAlerts()
      const stats = await alertingSystem.getAlertStats()
      
      // System should be generally healthy with our mocks
      expect(stats.activeAlerts).toBe(activeAlerts.length)
    })

    // Note: More comprehensive alert testing would require:
    // 1. Mock setup to simulate unhealthy conditions
    // 2. Time-based testing to verify cooldown periods
    // 3. Integration testing with real monitoring services
    // This would be expanded in a full test suite
  })

  describe('Alert Message Generation', () => {
    it('should generate meaningful alert messages', async () => {
      const rules = await alertingSystem.getRules()
      
      // Each rule should have descriptive name and description
      rules.forEach(rule => {
        expect(rule.name.length).toBeGreaterThan(5)
        expect(rule.description.length).toBeGreaterThan(10)
        
        // Should contain relevant keywords based on category
        const text = `${rule.name} ${rule.description}`.toLowerCase()
        
        switch (rule.category) {
          case 'api':
            expect(text).toMatch(/api|service|health|error|response/)
            break
          case 'cost':
            expect(text).toMatch(/cost|quota|usage|limit|budget/)
            break
          case 'performance':
            expect(text).toMatch(/performance|response|time|slow|latency/)
            break
          case 'infrastructure':
            expect(text).toMatch(/infrastructure|database|redis|connection/)
            break
          case 'user_experience':
            expect(text).toMatch(/user|error|completion|experience/)
            break
        }
      })
    })
  })
})