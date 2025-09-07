import { NextRequest } from 'next/server'
import { checkDatabaseHealth } from '../../../lib/database'
import { checkRedisHealth } from '../../../lib/queue/redis.client'
import { getAPIMonitor } from '../../../services/monitoring/external-api-monitor'
import { createSuccessResponse, createErrorResponse } from '../../../lib/api/middleware'

// Health check endpoint
export async function GET(req: NextRequest) {
  try {
    // Check internal infrastructure
    const [dbHealthy, redisHealthy] = await Promise.all([
      checkDatabaseHealth(),
      checkRedisHealth()
    ])

    // Check external APIs
    const apiMonitor = getAPIMonitor()
    const [overallAPIHealth, externalAPIStatuses] = await Promise.all([
      apiMonitor.getOverallHealth(),
      apiMonitor.getAllServiceStatuses()
    ])

    const allInfraHealthy = dbHealthy && redisHealthy
    const allExternalAPIsHealthy = overallAPIHealth.status === 'healthy'
    const overallHealthy = allInfraHealthy && (overallAPIHealth.status === 'healthy' || overallAPIHealth.status === 'degraded')

    const health = {
      status: overallHealthy ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      infrastructure: {
        database: dbHealthy ? 'healthy' : 'unhealthy',
        redis: redisHealthy ? 'healthy' : 'unhealthy',
        api: 'healthy',
      },
      externalAPIs: {
        overall: overallAPIHealth.status,
        healthyServices: overallAPIHealth.healthyServices,
        totalServices: overallAPIHealth.totalServices,
        services: externalAPIStatuses.reduce((acc, service) => {
          acc[service.service] = {
            status: service.status,
            healthy: service.health.healthy,
            responseTimeMs: service.health.responseTimeMs,
            lastChecked: service.health.lastChecked,
            errorRate: service.health.errorRate,
            successRate: service.health.successRate,
            issues: service.health.issues,
          }
          return acc
        }, {} as Record<string, any>)
      },
      issues: [
        ...(!dbHealthy ? ['Database connection failed'] : []),
        ...(!redisHealthy ? ['Redis connection failed'] : []),
        ...overallAPIHealth.issues
      ]
    }

    const status = overallHealthy ? 200 : 503

    return createSuccessResponse(health, status)
  } catch (error) {
    return createErrorResponse(
      'HEALTH_CHECK_FAILED',
      'Health check failed',
      503,
      error
    )
  }
}