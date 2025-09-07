/**
 * User Behavior Analytics Service
 * 
 * Tracks user interactions, conversion metrics, and usage patterns:
 * - Upload success/failure rates
 * - Try-on completion rates
 * - Feature usage statistics
 * - Session duration and engagement
 * - Device and browser analytics
 * - Error patterns and drop-off points
 */

interface UserEvent {
  userId?: string
  deviceId: string
  sessionId: string
  event: string
  category: 'upload' | 'processing' | 'editing' | 'sharing' | 'error' | 'navigation'
  properties?: Record<string, any>
  timestamp: Date
  userAgent?: string
  ipAddress?: string
  referer?: string
}

interface AnalyticsMetrics {
  totalUsers: number
  activeUsers: number
  totalSessions: number
  averageSessionDuration: number
  uploadSuccessRate: number
  tryonCompletionRate: number
  editingUsageRate: number
  sharingRate: number
  errorRate: number
  popularFeatures: { feature: string; usage: number }[]
  deviceBreakdown: Record<string, number>
  browserBreakdown: Record<string, number>
  conversionFunnel: {
    landing: number
    upload: number
    processing: number
    completed: number
    shared: number
  }
}

class UserBehaviorAnalytics {
  private events: Map<string, UserEvent[]> = new Map() // In production, use Redis or database
  private sessions: Map<string, { startTime: Date; lastActivity: Date; events: number }> = new Map()
  
  constructor() {
    // Clean up old data periodically
    setInterval(() => this.cleanupOldData(), 60 * 60 * 1000) // Every hour
  }

  async trackEvent(event: Omit<UserEvent, 'timestamp'>): Promise<void> {
    const fullEvent: UserEvent = {
      ...event,
      timestamp: new Date(),
    }

    // Store event
    const deviceEvents = this.events.get(event.deviceId) || []
    deviceEvents.push(fullEvent)
    this.events.set(event.deviceId, deviceEvents)

    // Update session tracking
    const session = this.sessions.get(event.sessionId) || {
      startTime: new Date(),
      lastActivity: new Date(),
      events: 0,
    }
    session.lastActivity = new Date()
    session.events++
    this.sessions.set(event.sessionId, session)

    // Log analytics event for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log(`Analytics: ${event.category}.${event.event}`, {
        deviceId: event.deviceId.substring(0, 8),
        sessionId: event.sessionId.substring(0, 8),
        properties: event.properties,
      })
    }
  }

  async getMetrics(timeWindow: 'hour' | 'day' | 'week' | 'month' = 'day'): Promise<AnalyticsMetrics> {
    const now = new Date()
    const windowMs = this.getTimeWindowMs(timeWindow)
    const cutoff = new Date(now.getTime() - windowMs)

    // Get recent events
    const recentEvents: UserEvent[] = []
    for (const events of this.events.values()) {
      recentEvents.push(...events.filter(e => e.timestamp >= cutoff))
    }

    // Calculate metrics
    const uniqueDevices = new Set(recentEvents.map(e => e.deviceId))
    const uniqueSessions = new Set(recentEvents.map(e => e.sessionId))
    
    // Upload metrics
    const uploadEvents = recentEvents.filter(e => e.category === 'upload')
    const successfulUploads = uploadEvents.filter(e => e.event === 'upload_success').length
    const failedUploads = uploadEvents.filter(e => e.event === 'upload_error').length
    const uploadSuccessRate = successfulUploads + failedUploads > 0 
      ? (successfulUploads / (successfulUploads + failedUploads)) * 100 
      : 0

    // Try-on completion rate
    const tryonStarted = recentEvents.filter(e => e.event === 'tryon_started').length
    const tryonCompleted = recentEvents.filter(e => e.event === 'tryon_completed').length
    const tryonCompletionRate = tryonStarted > 0 ? (tryonCompleted / tryonStarted) * 100 : 0

    // Feature usage
    const editingEvents = recentEvents.filter(e => e.category === 'editing').length
    const sharingEvents = recentEvents.filter(e => e.category === 'sharing').length
    const editingUsageRate = tryonCompleted > 0 ? (editingEvents / tryonCompleted) * 100 : 0
    const sharingRate = tryonCompleted > 0 ? (sharingEvents / tryonCompleted) * 100 : 0

    // Error rate
    const errorEvents = recentEvents.filter(e => e.category === 'error').length
    const totalEvents = recentEvents.length
    const errorRate = totalEvents > 0 ? (errorEvents / totalEvents) * 100 : 0

    // Session duration
    const recentSessions = Array.from(this.sessions.entries())
      .filter(([_, session]) => session.startTime >= cutoff)
    const averageSessionDuration = recentSessions.length > 0
      ? recentSessions.reduce((sum, [_, session]) => {
          const duration = session.lastActivity.getTime() - session.startTime.getTime()
          return sum + duration
        }, 0) / recentSessions.length / 1000 // in seconds
      : 0

    // Device and browser breakdown
    const deviceBreakdown: Record<string, number> = {}
    const browserBreakdown: Record<string, number> = {}
    
    recentEvents.forEach(event => {
      if (event.userAgent) {
        const deviceType = this.getDeviceType(event.userAgent)
        const browser = this.getBrowser(event.userAgent)
        
        deviceBreakdown[deviceType] = (deviceBreakdown[deviceType] || 0) + 1
        browserBreakdown[browser] = (browserBreakdown[browser] || 0) + 1
      }
    })

    // Popular features
    const featureUsage: Record<string, number> = {}
    recentEvents.forEach(event => {
      const feature = `${event.category}.${event.event}`
      featureUsage[feature] = (featureUsage[feature] || 0) + 1
    })
    
    const popularFeatures = Object.entries(featureUsage)
      .map(([feature, usage]) => ({ feature, usage }))
      .sort((a, b) => b.usage - a.usage)
      .slice(0, 10)

    // Conversion funnel
    const landing = uniqueDevices.size
    const upload = new Set(recentEvents.filter(e => e.event === 'upload_started').map(e => e.deviceId)).size
    const processing = new Set(recentEvents.filter(e => e.event === 'tryon_started').map(e => e.deviceId)).size
    const completed = new Set(recentEvents.filter(e => e.event === 'tryon_completed').map(e => e.deviceId)).size
    const shared = new Set(recentEvents.filter(e => e.category === 'sharing').map(e => e.deviceId)).size

    return {
      totalUsers: uniqueDevices.size,
      activeUsers: uniqueDevices.size, // In production, track daily/monthly active users differently
      totalSessions: uniqueSessions.size,
      averageSessionDuration,
      uploadSuccessRate,
      tryonCompletionRate,
      editingUsageRate,
      sharingRate,
      errorRate,
      popularFeatures,
      deviceBreakdown,
      browserBreakdown,
      conversionFunnel: {
        landing,
        upload,
        processing,
        completed,
        shared,
      },
    }
  }

  async getEventHistory(
    deviceId?: string,
    sessionId?: string,
    category?: string,
    limit: number = 100
  ): Promise<UserEvent[]> {
    let events: UserEvent[] = []

    if (deviceId) {
      events = this.events.get(deviceId) || []
    } else {
      events = Array.from(this.events.values()).flat()
    }

    if (sessionId) {
      events = events.filter(e => e.sessionId === sessionId)
    }

    if (category) {
      events = events.filter(e => e.category === category)
    }

    return events
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit)
  }

  private getTimeWindowMs(timeWindow: 'hour' | 'day' | 'week' | 'month'): number {
    switch (timeWindow) {
      case 'hour': return 60 * 60 * 1000
      case 'day': return 24 * 60 * 60 * 1000
      case 'week': return 7 * 24 * 60 * 60 * 1000
      case 'month': return 30 * 24 * 60 * 60 * 1000
      default: return 24 * 60 * 60 * 1000
    }
  }

  private getDeviceType(userAgent: string): string {
    if (/Mobile|Android|iPhone|iPad/.test(userAgent)) {
      if (/iPad/.test(userAgent)) return 'tablet'
      return 'mobile'
    }
    return 'desktop'
  }

  private getBrowser(userAgent: string): string {
    if (/Chrome/.test(userAgent)) return 'chrome'
    if (/Safari/.test(userAgent) && !/Chrome/.test(userAgent)) return 'safari'
    if (/Firefox/.test(userAgent)) return 'firefox'
    if (/Edge/.test(userAgent)) return 'edge'
    return 'other'
  }

  private cleanupOldData(): void {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days

    // Clean up events
    for (const [deviceId, events] of this.events.entries()) {
      const recentEvents = events.filter(e => e.timestamp >= cutoff)
      if (recentEvents.length === 0) {
        this.events.delete(deviceId)
      } else {
        this.events.set(deviceId, recentEvents)
      }
    }

    // Clean up sessions
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.lastActivity < cutoff) {
        this.sessions.delete(sessionId)
      }
    }

    console.log(`Analytics: Cleaned up old data, ${this.events.size} devices, ${this.sessions.size} sessions remaining`)
  }
}

// Singleton instance
let analytics: UserBehaviorAnalytics | null = null

export function getUserAnalytics(): UserBehaviorAnalytics {
  if (!analytics) {
    analytics = new UserBehaviorAnalytics()
  }
  return analytics
}

// Helper function for tracking common events
export const trackUserEvent = {
  upload: {
    started: (deviceId: string, sessionId: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'upload_started',
        category: 'upload',
        properties,
      }),
    
    success: (deviceId: string, sessionId: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'upload_success',
        category: 'upload',
        properties,
      }),
    
    error: (deviceId: string, sessionId: string, error: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'upload_error',
        category: 'upload',
        properties: { error, ...properties },
      }),
  },
  
  processing: {
    started: (deviceId: string, sessionId: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'tryon_started',
        category: 'processing',
        properties,
      }),
    
    completed: (deviceId: string, sessionId: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'tryon_completed',
        category: 'processing',
        properties,
      }),
    
    error: (deviceId: string, sessionId: string, error: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'tryon_error',
        category: 'processing',
        properties: { error, ...properties },
      }),
  },
  
  editing: {
    used: (deviceId: string, sessionId: string, editType: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'editing_used',
        category: 'editing',
        properties: { editType, ...properties },
      }),
  },
  
  sharing: {
    initiated: (deviceId: string, sessionId: string, method: string, properties?: Record<string, any>) =>
      getUserAnalytics().trackEvent({
        deviceId,
        sessionId,
        event: 'share_initiated',
        category: 'sharing',
        properties: { method, ...properties },
      }),
  },
}