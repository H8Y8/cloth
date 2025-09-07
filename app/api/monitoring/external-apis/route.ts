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

const GetMonitoringSchema = z.object({
  service: z.string().optional(),
  includeMetrics: z.boolean().optional().default(true),
  includeCosts: z.boolean().optional().default(true),
})

// GET /api/monitoring/external-apis - Get external API monitoring status
const getExternalAPIMonitoring = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 100, windowMs: 60 * 1000 }), // 100 per minute
  withValidation(GetMonitoringSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof GetMonitoringSchema>) => {
  const { service, includeMetrics, includeCosts } = validatedData
  
  try {
    const apiMonitor = getAPIMonitor()
    
    if (service) {
      // Get specific service status
      const serviceStatus = await apiMonitor.getServiceStatus(service)
      
      if (!serviceStatus) {
        return createErrorResponse(
          'SERVICE_NOT_FOUND',
          `Service '${service}' not found`,
          404
        )
      }

      // Filter response based on query parameters
      const response: any = {
        service: serviceStatus.service,
        status: serviceStatus.status,
        health: serviceStatus.health,
        alerts: serviceStatus.alerts,
      }

      if (includeMetrics) {
        response.performance = serviceStatus.performance
      }

      if (includeCosts) {
        response.cost = serviceStatus.cost
      }

      return createSuccessResponse(response)
    }

    // Get all services status
    const [overallHealth, allStatuses] = await Promise.all([
      apiMonitor.getOverallHealth(),
      apiMonitor.getAllServiceStatuses()
    ])

    const response: any = {
      overall: overallHealth,
      services: allStatuses.map(status => {
        const serviceData: any = {
          service: status.service,
          status: status.status,
          health: status.health,
          alerts: status.alerts,
        }

        if (includeMetrics) {
          serviceData.performance = status.performance
        }

        if (includeCosts) {
          serviceData.cost = status.cost
        }

        return serviceData
      }),
      lastUpdated: new Date().toISOString(),
    }

    return createSuccessResponse(response)
  } catch (error) {
    console.error('Failed to get external API monitoring:', error)
    return createErrorResponse(
      'MONITORING_FAILED',
      'Failed to retrieve monitoring data',
      500
    )
  }
})

export { getExternalAPIMonitoring as GET }