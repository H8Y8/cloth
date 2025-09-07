import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  withValidation,
  withRateLimit,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
} from '../../../../lib/api/middleware'
import { getAPIMonitor } from '../../../../services/monitoring/external-api-monitor'
import { getPerformanceCollector } from '../../../../services/monitoring/api-performance-collector'
import { getUserAnalytics } from '../../../../services/analytics/user-behavior-analytics'
import { checkDatabaseHealth } from '../../../../lib/database'
import { checkRedisHealth } from '../../../../lib/queue/redis.client'

const GetDashboardSchema = z.object({
  timeWindow: z.enum(['hour', 'day', 'week']).optional().default('day'),
  includeUserAnalytics: z.boolean().optional().default(true),
  includePerformanceMetrics: z.boolean().optional().default(true),
  includeExternalAPIs: z.boolean().optional().default(true),
  includeInfrastructure: z.boolean().optional().default(true),
})

// GET /api/monitoring/dashboard - Get unified monitoring dashboard
const getMonitoringDashboard = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 60, windowMs: 60 * 1000 }), // 60 per minute
  withValidation(GetDashboardSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof GetDashboardSchema>) => {
  const { 
    timeWindow, 
    includeUserAnalytics, 
    includePerformanceMetrics, 
    includeExternalAPIs,
    includeInfrastructure 
  } = validatedData
  
  try {
    const dashboard: any = {
      timeWindow,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      nodeVersion: process.version,
      platform: process.platform,
    }

    // Infrastructure health
    if (includeInfrastructure) {
      const [dbHealthy, redisHealthy] = await Promise.all([
        checkDatabaseHealth().catch(() => false),
        checkRedisHealth().catch(() => false)
      ])

      dashboard.infrastructure = {
        database: dbHealthy ? 'healthy' : 'unhealthy',
        redis: redisHealthy ? 'healthy' : 'unhealthy',
        api: 'healthy',
        overall: dbHealthy && redisHealthy ? 'healthy' : 'degraded',
      }
    }

    // External API status
    if (includeExternalAPIs) {
      const apiMonitor = getAPIMonitor()
      const [overallAPIHealth, externalAPIStatuses] = await Promise.all([
        apiMonitor.getOverallHealth(),
        apiMonitor.getAllServiceStatuses()
      ])

      dashboard.externalAPIs = {
        overall: overallAPIHealth.status,
        healthyServices: overallAPIHealth.healthyServices,
        totalServices: overallAPIHealth.totalServices,
        issues: overallAPIHealth.issues,
        services: externalAPIStatuses.map(service => ({
          service: service.service,
          status: service.status,
          healthy: service.health.healthy,
          responseTimeMs: service.health.responseTimeMs,
          errorRate: service.health.errorRate,
          successRate: service.health.successRate,
          lastChecked: service.health.lastChecked,
          // Cost and performance summary
          cost: {
            totalCost: service.cost.totalCost,
            requestCount: service.cost.requestCount,
            quotaUsed: service.cost.quotaUsed,
            quotaLimit: service.cost.quotaLimit,
            quotaPercentage: service.cost.quotaLimit > 0 
              ? (service.cost.quotaUsed / service.cost.quotaLimit) * 100 
              : 0,
          },
          performance: {
            averageResponseTime: service.performance.averageResponseTime,
            p95ResponseTime: service.performance.p95ResponseTime,
            successRate: service.performance.successRate,
            requestCount: service.performance.requestCount,
          }
        })),
      }
    }

    // Performance metrics
    if (includePerformanceMetrics) {
      const collector = getPerformanceCollector()
      const performanceSummary = await collector.getPerformanceSummary(timeWindow)
      
      dashboard.performance = {
        summary: {
          totalAPIRequests: performanceSummary.totalAPIRequests,
          overallSuccessRate: performanceSummary.overallSuccessRate,
          averageResponseTime: performanceSummary.averageResponseTime,
          requestsPerSecond: performanceSummary.requestsPerSecond,
        },
        topEndpoints: performanceSummary.topEndpoints.slice(0, 5),
        slowestEndpoints: performanceSummary.slowestEndpoints.slice(0, 5),
        errorHotspots: performanceSummary.errorHotspots.slice(0, 3),
        trends: performanceSummary.performanceTrends,
      }
    }

    // User analytics
    if (includeUserAnalytics) {
      const analytics = getUserAnalytics()
      const userMetrics = await analytics.getMetrics(timeWindow)
      
      dashboard.userAnalytics = {
        users: {
          total: userMetrics.totalUsers,
          active: userMetrics.activeUsers,
        },
        sessions: {
          total: userMetrics.totalSessions,
          averageDuration: userMetrics.averageSessionDuration,
        },
        conversion: {
          uploadSuccessRate: userMetrics.uploadSuccessRate,
          tryonCompletionRate: userMetrics.tryonCompletionRate,
          editingUsageRate: userMetrics.editingUsageRate,
          sharingRate: userMetrics.sharingRate,
          funnel: userMetrics.conversionFunnel,
        },
        quality: {
          errorRate: userMetrics.errorRate,
        },
        devices: userMetrics.deviceBreakdown,
        browsers: userMetrics.browserBreakdown,
        popularFeatures: userMetrics.popularFeatures.slice(0, 5),
      }
    }

    // System alerts and issues
    const alerts: string[] = []
    
    if (includeInfrastructure && dashboard.infrastructure?.overall !== 'healthy') {
      alerts.push('Infrastructure health degraded')
    }
    
    if (includeExternalAPIs && dashboard.externalAPIs?.overall !== 'healthy') {
      alerts.push(`External API issues: ${dashboard.externalAPIs.issues.length} problems detected`)
    }
    
    if (includePerformanceMetrics && dashboard.performance?.summary?.overallSuccessRate < 95) {
      alerts.push(`API success rate low: ${dashboard.performance.summary.overallSuccessRate.toFixed(1)}%`)
    }
    
    if (includeUserAnalytics && dashboard.userAnalytics?.quality?.errorRate > 5) {
      alerts.push(`User error rate high: ${dashboard.userAnalytics.quality.errorRate.toFixed(1)}%`)
    }

    // Cost alerts
    if (includeExternalAPIs && dashboard.externalAPIs?.services) {
      dashboard.externalAPIs.services.forEach((service: any) => {
        if (service.cost.quotaPercentage > 80) {
          alerts.push(`${service.service} quota usage high: ${service.cost.quotaPercentage.toFixed(1)}%`)
        }
      })
    }

    dashboard.alerts = alerts
    dashboard.alertLevel = alerts.length === 0 ? 'none' : 
                         alerts.length <= 2 ? 'low' : 
                         alerts.length <= 5 ? 'medium' : 'high'

    return createSuccessResponse(dashboard)
  } catch (error) {
    console.error('Failed to get monitoring dashboard:', error)
    return createErrorResponse(
      'DASHBOARD_FAILED',
      'Failed to retrieve monitoring dashboard',
      500
    )
  }
})

export { getMonitoringDashboard as GET }