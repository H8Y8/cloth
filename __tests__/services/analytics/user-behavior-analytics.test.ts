/**
 * @jest-environment node
 */

import { getUserAnalytics, trackUserEvent } from '../../../services/analytics/user-behavior-analytics'

describe('UserBehaviorAnalytics', () => {
  let analytics: ReturnType<typeof getUserAnalytics>
  
  beforeEach(() => {
    // Get a fresh instance for each test
    analytics = getUserAnalytics()
    
    // Clear any existing data
    // Note: In a real implementation, we'd want a way to reset the analytics instance
  })

  describe('Event Tracking', () => {
    it('should track basic user events', async () => {
      const deviceId = 'test-device-123'
      const sessionId = 'test-session-456'
      
      await analytics.trackEvent({
        deviceId,
        sessionId,
        event: 'page_view',
        category: 'navigation',
        properties: { page: 'homepage' },
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.totalUsers).toBeGreaterThan(0)
      expect(metrics.totalSessions).toBeGreaterThan(0)
    })

    it('should track upload events correctly', async () => {
      const deviceId = 'test-device-upload'
      const sessionId = 'test-session-upload'

      // Track upload started
      await trackUserEvent.upload.started(deviceId, sessionId, {
        fileSize: 1024000,
        fileType: 'image/jpeg'
      })

      // Track upload success
      await trackUserEvent.upload.success(deviceId, sessionId, {
        processingTime: 2500
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.uploadSuccessRate).toBe(100)
    })

    it('should track upload failures correctly', async () => {
      const deviceId = 'test-device-fail'
      const sessionId = 'test-session-fail'

      // Track upload started
      await trackUserEvent.upload.started(deviceId, sessionId)

      // Track upload error
      await trackUserEvent.upload.error(deviceId, sessionId, 'File too large')

      const metrics = await analytics.getMetrics('day')
      expect(metrics.uploadSuccessRate).toBe(0)
      expect(metrics.errorRate).toBeGreaterThan(0)
    })

    it('should track try-on processing events', async () => {
      const deviceId = 'test-device-tryon'
      const sessionId = 'test-session-tryon'

      // Successful try-on flow
      await trackUserEvent.processing.started(deviceId, sessionId, {
        model: 'OutfitAnyone',
        quality: 'balanced'
      })

      await trackUserEvent.processing.completed(deviceId, sessionId, {
        processingTime: 8500,
        resultQuality: 'high'
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.tryonCompletionRate).toBe(100)
    })

    it('should track editing feature usage', async () => {
      const deviceId = 'test-device-edit'
      const sessionId = 'test-session-edit'

      // Complete a try-on first
      await trackUserEvent.processing.completed(deviceId, sessionId)

      // Use editing features
      await trackUserEvent.editing.used(deviceId, sessionId, 'color_adjustment', {
        intensity: 0.7
      })

      await trackUserEvent.editing.used(deviceId, sessionId, 'lighting_fix', {
        method: 'nano_banana'
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.editingUsageRate).toBe(200) // 2 edits per completion
    })

    it('should track sharing behavior', async () => {
      const deviceId = 'test-device-share'
      const sessionId = 'test-session-share'

      // Complete a try-on
      await trackUserEvent.processing.completed(deviceId, sessionId)

      // Share the result
      await trackUserEvent.sharing.initiated(deviceId, sessionId, 'social_media', {
        platform: 'instagram'
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.sharingRate).toBe(100)
    })
  })

  describe('Metrics Calculation', () => {
    it('should calculate conversion funnel correctly', async () => {
      const devices = ['device1', 'device2', 'device3']
      const session = 'funnel-test-session'

      // All devices land on the page (implicit)
      
      // 2 devices start upload
      await trackUserEvent.upload.started(devices[0], session)
      await trackUserEvent.upload.started(devices[1], session)

      // Both succeed
      await trackUserEvent.upload.success(devices[0], session)
      await trackUserEvent.upload.success(devices[1], session)

      // 2 devices start try-on
      await trackUserEvent.processing.started(devices[0], session)
      await trackUserEvent.processing.started(devices[1], session)

      // Both complete
      await trackUserEvent.processing.completed(devices[0], session)
      await trackUserEvent.processing.completed(devices[1], session)

      // 1 device shares
      await trackUserEvent.sharing.initiated(devices[0], session, 'email')

      const metrics = await analytics.getMetrics('day')
      
      expect(metrics.conversionFunnel.landing).toBe(3)
      expect(metrics.conversionFunnel.upload).toBe(2)
      expect(metrics.conversionFunnel.processing).toBe(2)
      expect(metrics.conversionFunnel.completed).toBe(2)
      expect(metrics.conversionFunnel.shared).toBe(1)
    })

    it('should calculate success rates correctly', async () => {
      const deviceId = 'success-rate-test'
      const sessionId = 'success-session'

      // 3 uploads: 2 success, 1 failure
      await trackUserEvent.upload.started(deviceId, sessionId + '1')
      await trackUserEvent.upload.success(deviceId, sessionId + '1')

      await trackUserEvent.upload.started(deviceId, sessionId + '2')
      await trackUserEvent.upload.success(deviceId, sessionId + '2')

      await trackUserEvent.upload.started(deviceId, sessionId + '3')
      await trackUserEvent.upload.error(deviceId, sessionId + '3', 'Network error')

      const metrics = await analytics.getMetrics('day')
      expect(Math.round(metrics.uploadSuccessRate)).toBe(67) // 2/3 * 100
    })

    it('should track popular features correctly', async () => {
      const deviceId = 'features-test'
      const sessionId = 'features-session'

      // Track various events with different frequencies
      await trackUserEvent.upload.started(deviceId, sessionId, { type: 'person' })
      await trackUserEvent.upload.started(deviceId, sessionId, { type: 'garment' })
      await trackUserEvent.upload.success(deviceId, sessionId)

      await trackUserEvent.processing.started(deviceId, sessionId)
      await trackUserEvent.processing.completed(deviceId, sessionId)

      await trackUserEvent.editing.used(deviceId, sessionId, 'color')
      await trackUserEvent.editing.used(deviceId, sessionId, 'color') // Popular
      await trackUserEvent.editing.used(deviceId, sessionId, 'lighting')

      const metrics = await analytics.getMetrics('day')
      expect(metrics.popularFeatures.length).toBeGreaterThan(0)
      
      // Most popular should be the editing.editing_used feature
      const topFeature = metrics.popularFeatures[0]
      expect(topFeature.feature).toBe('editing.editing_used')
      expect(topFeature.usage).toBe(3)
    })
  })

  describe('Session Tracking', () => {
    it('should track session duration correctly', async () => {
      const deviceId = 'session-test'
      const sessionId = 'duration-session'

      // Simulate session with multiple events over time
      await analytics.trackEvent({
        deviceId,
        sessionId,
        event: 'session_start',
        category: 'navigation'
      })

      // Wait a bit to simulate time passing
      await new Promise(resolve => setTimeout(resolve, 100))

      await analytics.trackEvent({
        deviceId,
        sessionId,
        event: 'page_view',
        category: 'navigation'
      })

      await new Promise(resolve => setTimeout(resolve, 100))

      await analytics.trackEvent({
        deviceId,
        sessionId,
        event: 'session_end',
        category: 'navigation'
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.averageSessionDuration).toBeGreaterThan(0)
    })

    it('should track multiple sessions per device', async () => {
      const deviceId = 'multi-session-device'
      
      // Session 1
      await analytics.trackEvent({
        deviceId,
        sessionId: 'session-1',
        event: 'start',
        category: 'navigation'
      })

      // Session 2
      await analytics.trackEvent({
        deviceId,
        sessionId: 'session-2',
        event: 'start',
        category: 'navigation'
      })

      const metrics = await analytics.getMetrics('day')
      expect(metrics.totalUsers).toBe(1) // Same device
      expect(metrics.totalSessions).toBe(2) // Different sessions
    })
  })

  describe('Event History', () => {
    it('should retrieve event history by device', async () => {
      const deviceId = 'history-device'
      const sessionId = 'history-session'

      await trackUserEvent.upload.started(deviceId, sessionId)
      await trackUserEvent.upload.success(deviceId, sessionId)
      await trackUserEvent.processing.started(deviceId, sessionId)

      const history = await analytics.getEventHistory(deviceId)
      
      expect(history.length).toBe(3)
      expect(history[0].deviceId).toBe(deviceId)
      
      // Should be sorted by timestamp (newest first)
      expect(history[0].timestamp.getTime()).toBeGreaterThanOrEqual(
        history[1].timestamp.getTime()
      )
    })

    it('should filter event history by category', async () => {
      const deviceId = 'filter-device'
      const sessionId = 'filter-session'

      await trackUserEvent.upload.started(deviceId, sessionId)
      await trackUserEvent.processing.started(deviceId, sessionId)
      await trackUserEvent.editing.used(deviceId, sessionId, 'color')

      const uploadHistory = await analytics.getEventHistory(deviceId, undefined, 'upload')
      expect(uploadHistory.length).toBe(1)
      expect(uploadHistory[0].category).toBe('upload')

      const processingHistory = await analytics.getEventHistory(deviceId, undefined, 'processing')
      expect(processingHistory.length).toBe(1)
      expect(processingHistory[0].category).toBe('processing')
    })

    it('should limit event history results', async () => {
      const deviceId = 'limit-device'
      const sessionId = 'limit-session'

      // Add more events than the limit
      for (let i = 0; i < 5; i++) {
        await analytics.trackEvent({
          deviceId,
          sessionId,
          event: `event_${i}`,
          category: 'navigation'
        })
      }

      const limitedHistory = await analytics.getEventHistory(deviceId, undefined, undefined, 3)
      expect(limitedHistory.length).toBe(3)
    })
  })

  describe('Time Windows', () => {
    it('should respect time window filters for metrics', async () => {
      const deviceId = 'time-window-test'
      const sessionId = 'time-session'

      // Add some events
      await trackUserEvent.upload.started(deviceId, sessionId)
      await trackUserEvent.upload.success(deviceId, sessionId)

      // Test different time windows
      const hourMetrics = await analytics.getMetrics('hour')
      const dayMetrics = await analytics.getMetrics('day')
      const weekMetrics = await analytics.getMetrics('week')

      // All should contain our recent events
      expect(hourMetrics.totalUsers).toBeGreaterThan(0)
      expect(dayMetrics.totalUsers).toBeGreaterThan(0)
      expect(weekMetrics.totalUsers).toBeGreaterThan(0)

      // Day and week should have at least as many events as hour
      expect(dayMetrics.totalUsers).toBeGreaterThanOrEqual(hourMetrics.totalUsers)
      expect(weekMetrics.totalUsers).toBeGreaterThanOrEqual(dayMetrics.totalUsers)
    })
  })
})