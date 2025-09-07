/**
 * Device Identification and Tracking System
 * 
 * Provides enhanced device identification and user tracking capabilities
 * without requiring JWT authentication. Uses device fingerprinting and
 * behavioral analysis for anonymous user identification.
 */

import { prisma } from '../database'
import { NextRequest } from 'next/server'

export interface DeviceFingerprint {
  deviceId: string
  userAgent: string
  acceptLanguage: string
  acceptEncoding: string
  screenResolution?: string
  timezone?: string
  platform?: string
  hardwareConcurrency?: number
  colorDepth?: number
  touchPoints?: number
  browserFingerprint: string
  ipAddress: string
  geolocation?: {
    country?: string
    region?: string
    city?: string
  }
}

export interface DeviceIdentificationResult {
  userId: string
  deviceId: string
  isNewDevice: boolean
  isNewUser: boolean
  confidenceScore: number
  riskScore: number
  deviceCategory: 'mobile' | 'tablet' | 'desktop' | 'unknown'
  browserCategory: 'safari' | 'chrome' | 'firefox' | 'edge' | 'unknown'
  metadata: {
    firstSeen: Date
    lastSeen: Date
    requestCount: number
    suspiciousActivity: boolean
  }
}

export class DeviceIdentificationService {
  private static instance: DeviceIdentificationService
  
  static getInstance(): DeviceIdentificationService {
    if (!DeviceIdentificationService.instance) {
      DeviceIdentificationService.instance = new DeviceIdentificationService()
    }
    return DeviceIdentificationService.instance
  }

  /**
   * Extract device fingerprint from request
   */
  extractFingerprint(req: NextRequest): DeviceFingerprint {
    const headers = req.headers
    const deviceId = headers.get('x-device-id') || this.generateFallbackDeviceId(req)
    
    // Extract browser and device information
    const userAgent = headers.get('user-agent') || ''
    const acceptLanguage = headers.get('accept-language') || ''
    const acceptEncoding = headers.get('accept-encoding') || ''
    
    // Extract IP address
    const ipAddress = this.extractIpAddress(req)
    
    // Parse additional device info from headers (typically sent by frontend)
    const screenResolution = headers.get('x-screen-resolution')
    const timezone = headers.get('x-timezone')
    const platform = headers.get('x-platform')
    const hardwareConcurrency = headers.get('x-hardware-concurrency') 
      ? parseInt(headers.get('x-hardware-concurrency')!) 
      : undefined
    const colorDepth = headers.get('x-color-depth') 
      ? parseInt(headers.get('x-color-depth')!) 
      : undefined
    const touchPoints = headers.get('x-touch-points')
      ? parseInt(headers.get('x-touch-points')!)
      : undefined
    
    // Generate browser fingerprint
    const browserFingerprint = this.generateBrowserFingerprint({
      userAgent,
      acceptLanguage,
      acceptEncoding,
      screenResolution,
      timezone,
      platform,
      hardwareConcurrency,
      colorDepth,
      touchPoints
    })
    
    return {
      deviceId,
      userAgent,
      acceptLanguage,
      acceptEncoding,
      screenResolution,
      timezone,
      platform,
      hardwareConcurrency,
      colorDepth,
      touchPoints,
      browserFingerprint,
      ipAddress
    }
  }

  /**
   * Identify or create device/user based on fingerprint
   */
  async identifyDevice(fingerprint: DeviceFingerprint): Promise<DeviceIdentificationResult> {
    const startTime = Date.now()
    
    try {
      // First, try to find existing device by ID
      let device = await prisma.device.findUnique({
        where: { deviceId: fingerprint.deviceId },
        include: {
          user: true,
          deviceSessions: {
            orderBy: { lastUsedAt: 'desc' },
            take: 5
          }
        }
      })

      let isNewDevice = false
      let isNewUser = false
      let user: any

      if (!device) {
        // Try to find by browser fingerprint (potential device ID change)
        device = await prisma.device.findFirst({
          where: { 
            browserFingerprint: fingerprint.browserFingerprint,
            ipAddress: fingerprint.ipAddress
          },
          include: {
            user: true,
            deviceSessions: {
              orderBy: { lastUsedAt: 'desc' },
              take: 5
            }
          }
        })

        if (device && device.user) {
          // Update device ID for existing device
          device = await prisma.device.update({
            where: { id: device.id },
            data: { deviceId: fingerprint.deviceId },
            include: {
              user: true,
              deviceSessions: {
                orderBy: { lastUsedAt: 'desc' },
                take: 5
              }
            }
          })
          user = device.user
        } else {
          // Create new device and user
          isNewDevice = true
          isNewUser = true
          
          user = await prisma.user.create({
            data: {
              deviceId: fingerprint.deviceId,
              ipAddress: fingerprint.ipAddress,
              dailyUsageCount: 0,
              lastUsedAt: new Date()
            }
          })

          device = await prisma.device.create({
            data: {
              deviceId: fingerprint.deviceId,
              userId: user.id,
              userAgent: fingerprint.userAgent,
              browserFingerprint: fingerprint.browserFingerprint,
              ipAddress: fingerprint.ipAddress,
              deviceCategory: this.categorizeDevice(fingerprint),
              browserCategory: this.categorizeBrowser(fingerprint),
              platform: fingerprint.platform,
              screenResolution: fingerprint.screenResolution,
              timezone: fingerprint.timezone,
              hardwareConcurrency: fingerprint.hardwareConcurrency,
              colorDepth: fingerprint.colorDepth,
              touchPoints: fingerprint.touchPoints,
              firstSeenAt: new Date(),
              lastSeenAt: new Date(),
              requestCount: 1
            },
            include: {
              user: true,
              deviceSessions: true
            }
          })
        }
      } else {
        // Update existing device
        user = device.user
        device = await prisma.device.update({
          where: { id: device.id },
          data: {
            userAgent: fingerprint.userAgent,
            ipAddress: fingerprint.ipAddress,
            lastSeenAt: new Date(),
            requestCount: { increment: 1 },
            // Update other fields if they've changed
            ...(fingerprint.screenResolution && { screenResolution: fingerprint.screenResolution }),
            ...(fingerprint.timezone && { timezone: fingerprint.timezone }),
            ...(fingerprint.platform && { platform: fingerprint.platform })
          },
          include: {
            user: true,
            deviceSessions: {
              orderBy: { lastUsedAt: 'desc' },
              take: 5
            }
          }
        })
        
        // Update user last used
        user = await prisma.user.update({
          where: { id: user.id },
          data: { 
            lastUsedAt: new Date(),
            ipAddress: fingerprint.ipAddress
          }
        })
      }

      // Create device session
      await this.createDeviceSession(device.id, fingerprint)

      // Calculate confidence and risk scores
      const confidenceScore = this.calculateConfidenceScore(device, fingerprint)
      const riskScore = this.calculateRiskScore(device, fingerprint)
      
      // Check for suspicious activity
      const suspiciousActivity = await this.detectSuspiciousActivity(device, fingerprint)

      return {
        userId: user.id,
        deviceId: device.deviceId,
        isNewDevice,
        isNewUser,
        confidenceScore,
        riskScore,
        deviceCategory: device.deviceCategory as any,
        browserCategory: device.browserCategory as any,
        metadata: {
          firstSeen: device.firstSeenAt,
          lastSeen: device.lastSeenAt,
          requestCount: device.requestCount,
          suspiciousActivity
        }
      }

    } catch (error) {
      console.error('Device identification error:', error)
      
      // Fallback: create temporary anonymous user
      return {
        userId: `anonymous_${Date.now()}`,
        deviceId: fingerprint.deviceId,
        isNewDevice: true,
        isNewUser: true,
        confidenceScore: 0.1,
        riskScore: 0.8,
        deviceCategory: this.categorizeDevice(fingerprint),
        browserCategory: this.categorizeBrowser(fingerprint),
        metadata: {
          firstSeen: new Date(),
          lastSeen: new Date(),
          requestCount: 1,
          suspiciousActivity: true
        }
      }
    }
  }

  /**
   * Enhanced rate limiting with device-based tracking
   */
  async checkDeviceRateLimit(
    deviceId: string,
    endpoint: string,
    maxRequests: number,
    windowMs: number
  ): Promise<{
    allowed: boolean
    remaining: number
    resetTime: number
    deviceRiskFactor: number
  }> {
    const now = Date.now()
    const windowStart = now - windowMs

    // Get device info for risk assessment
    const device = await prisma.device.findUnique({
      where: { deviceId },
      include: { deviceSessions: { take: 10, orderBy: { createdAt: 'desc' } } }
    })

    // Calculate risk factor based on device behavior
    const deviceRiskFactor = device ? this.calculateDeviceRiskFactor(device) : 1.0

    // Adjust rate limit based on risk
    const adjustedMaxRequests = Math.floor(maxRequests / deviceRiskFactor)

    // Clean up old rate limit logs
    await prisma.rateLimitLog.deleteMany({
      where: {
        identifier: deviceId,
        windowEnd: { lt: new Date(windowStart) }
      }
    })

    // Count current requests
    const currentCount = await prisma.rateLimitLog.count({
      where: {
        identifier: deviceId,
        action: endpoint,
        windowStart: { gte: new Date(windowStart) }
      }
    })

    const allowed = currentCount < adjustedMaxRequests
    const remaining = Math.max(0, adjustedMaxRequests - currentCount)
    const resetTime = now + windowMs

    if (allowed) {
      // Log this request
      await prisma.rateLimitLog.create({
        data: {
          identifier: deviceId,
          action: endpoint,
          windowStart: new Date(now),
          windowEnd: new Date(resetTime)
        }
      })
    }

    return {
      allowed,
      remaining,
      resetTime,
      deviceRiskFactor
    }
  }

  // Private helper methods

  private extractIpAddress(req: NextRequest): string {
    return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
           req.headers.get('x-real-ip') ||
           req.headers.get('cf-connecting-ip') ||
           '127.0.0.1'
  }

  private generateFallbackDeviceId(req: NextRequest): string {
    const userAgent = req.headers.get('user-agent') || ''
    const acceptLanguage = req.headers.get('accept-language') || ''
    const ipAddress = this.extractIpAddress(req)
    
    const fallbackString = `${userAgent}${acceptLanguage}${ipAddress}`
    return this.simpleHash(fallbackString)
  }

  private generateBrowserFingerprint(data: any): string {
    const fingerprintData = JSON.stringify(data, Object.keys(data).sort())
    return this.simpleHash(fingerprintData)
  }

  private categorizeDevice(fingerprint: DeviceFingerprint): 'mobile' | 'tablet' | 'desktop' | 'unknown' {
    const userAgent = fingerprint.userAgent.toLowerCase()
    
    if (fingerprint.touchPoints && fingerprint.touchPoints > 0) {
      // Has touch capability
      if (fingerprint.screenResolution) {
        const [width, height] = fingerprint.screenResolution.split('x').map(Number)
        const minDimension = Math.min(width, height)
        const maxDimension = Math.max(width, height)
        
        if (maxDimension <= 768) return 'mobile'
        if (maxDimension <= 1024) return 'tablet'
        return 'desktop' // Large touch screen
      }
      
      if (userAgent.includes('mobile')) return 'mobile'
      if (userAgent.includes('tablet') || userAgent.includes('ipad')) return 'tablet'
    }
    
    if (userAgent.includes('mobile') || userAgent.includes('phone')) return 'mobile'
    if (userAgent.includes('tablet') || userAgent.includes('ipad')) return 'tablet'
    if (userAgent.includes('desktop') || userAgent.includes('windows') || userAgent.includes('macintosh')) return 'desktop'
    
    return 'unknown'
  }

  private categorizeBrowser(fingerprint: DeviceFingerprint): 'safari' | 'chrome' | 'firefox' | 'edge' | 'unknown' {
    const userAgent = fingerprint.userAgent.toLowerCase()
    
    if (userAgent.includes('safari') && !userAgent.includes('chrome')) return 'safari'
    if (userAgent.includes('chrome')) return 'chrome'
    if (userAgent.includes('firefox')) return 'firefox'
    if (userAgent.includes('edge')) return 'edge'
    
    return 'unknown'
  }

  private async createDeviceSession(deviceId: string, fingerprint: DeviceFingerprint): Promise<void> {
    try {
      await prisma.deviceSession.create({
        data: {
          deviceId,
          ipAddress: fingerprint.ipAddress,
          userAgent: fingerprint.userAgent,
          geolocation: fingerprint.geolocation ? JSON.stringify(fingerprint.geolocation) : null,
          createdAt: new Date(),
          lastUsedAt: new Date()
        }
      })
    } catch (error) {
      // Session creation is non-critical, log and continue
      console.warn('Failed to create device session:', error)
    }
  }

  private calculateConfidenceScore(device: any, fingerprint: DeviceFingerprint): number {
    let score = 0.5 // Base score

    // Device ID consistency
    if (device.deviceId === fingerprint.deviceId) score += 0.3

    // Browser fingerprint consistency
    if (device.browserFingerprint === fingerprint.browserFingerprint) score += 0.2

    // IP address consistency
    if (device.ipAddress === fingerprint.ipAddress) score += 0.1

    // User agent consistency
    if (device.userAgent === fingerprint.userAgent) score += 0.1

    // Request count (more requests = higher confidence)
    if (device.requestCount > 1) score += Math.min(0.2, device.requestCount * 0.01)

    return Math.min(1.0, score)
  }

  private calculateRiskScore(device: any, fingerprint: DeviceFingerprint): number {
    let risk = 0.1 // Base risk

    // New device/user = higher risk
    if (!device.id) risk += 0.3

    // IP address changes frequently
    const recentSessions = device.deviceSessions || []
    const uniqueIPs = new Set(recentSessions.map((s: any) => s.ipAddress)).size
    if (uniqueIPs > 3) risk += 0.2

    // High request frequency
    if (device.requestCount > 100) {
      const hoursSinceFirst = (Date.now() - device.firstSeenAt.getTime()) / (1000 * 60 * 60)
      const requestsPerHour = device.requestCount / hoursSinceFirst
      if (requestsPerHour > 20) risk += 0.3
    }

    // Browser fingerprint mismatch (possible spoofing)
    if (device.browserFingerprint && device.browserFingerprint !== fingerprint.browserFingerprint) {
      risk += 0.2
    }

    return Math.min(1.0, risk)
  }

  private async detectSuspiciousActivity(device: any, fingerprint: DeviceFingerprint): Promise<boolean> {
    // Check for rapid IP changes
    const recentSessions = device.deviceSessions || []
    if (recentSessions.length > 5) {
      const uniqueIPs = new Set(recentSessions.slice(0, 5).map((s: any) => s.ipAddress))
      if (uniqueIPs.size >= 4) return true
    }

    // Check for unusual request patterns
    if (device.requestCount > 50) {
      const hoursSinceFirst = (Date.now() - device.firstSeenAt.getTime()) / (1000 * 60 * 60)
      if (hoursSinceFirst < 1 && device.requestCount > 50) return true
    }

    // Check for blocked user attempts
    const user = await prisma.user.findUnique({ where: { id: device.userId } })
    if (user?.isBlocked) return true

    return false
  }

  private calculateDeviceRiskFactor(device: any): number {
    let factor = 1.0

    // New devices get higher rate limit restrictions
    const ageHours = (Date.now() - device.firstSeenAt.getTime()) / (1000 * 60 * 60)
    if (ageHours < 1) factor *= 2.0
    else if (ageHours < 24) factor *= 1.5

    // High-frequency devices
    const requestsPerHour = device.requestCount / Math.max(1, ageHours)
    if (requestsPerHour > 10) factor *= 1.5

    // Multiple IP addresses
    const recentSessions = device.deviceSessions || []
    const uniqueIPs = new Set(recentSessions.map((s: any) => s.ipAddress)).size
    if (uniqueIPs > 2) factor *= 1.3

    return Math.min(3.0, factor) // Cap at 3x restriction
  }

  private simpleHash(str: string): string {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36)
  }
}