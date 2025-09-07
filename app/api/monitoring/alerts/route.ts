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
import { getAlertingSystem } from '../../../../services/monitoring/alerting-system'

const GetAlertsSchema = z.object({
  type: z.enum(['active', 'stats', 'rules']).optional().default('active'),
  limit: z.number().min(1).max(1000).optional().default(100),
})

const AlertActionSchema = z.object({
  action: z.enum(['acknowledge', 'resolve']),
  alertId: z.string().min(1, 'Alert ID is required'),
  actionBy: z.string().optional(),
})

// GET /api/monitoring/alerts - Get alerts, stats, or rules
const getAlerts = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 100, windowMs: 60 * 1000 }), // 100 per minute
  withValidation(GetAlertsSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof GetAlertsSchema>) => {
  const { type, limit } = validatedData
  
  try {
    const alertingSystem = getAlertingSystem()
    
    switch (type) {
      case 'active': {
        const activeAlerts = await alertingSystem.getActiveAlerts()
        return createSuccessResponse({
          type: 'active',
          count: activeAlerts.length,
          data: activeAlerts.slice(0, limit),
          timestamp: new Date().toISOString(),
        })
      }

      case 'stats': {
        const stats = await alertingSystem.getAlertStats()
        return createSuccessResponse({
          type: 'stats',
          data: stats,
          timestamp: new Date().toISOString(),
        })
      }

      case 'rules': {
        const rules = await alertingSystem.getRules()
        return createSuccessResponse({
          type: 'rules',
          count: rules.length,
          data: rules.slice(0, limit),
          timestamp: new Date().toISOString(),
        })
      }

      default:
        return createErrorResponse(
          'INVALID_TYPE',
          'Type must be one of: active, stats, rules',
          400
        )
    }
  } catch (error) {
    console.error('Failed to get alerts:', error)
    return createErrorResponse(
      'ALERTS_GET_FAILED',
      'Failed to retrieve alerts',
      500
    )
  }
})

// POST /api/monitoring/alerts - Perform actions on alerts
const alertActions = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 50, windowMs: 60 * 1000 }), // 50 per minute
  withValidation(AlertActionSchema)
)(async (req: NextRequest, validatedData: z.infer<typeof AlertActionSchema>) => {
  const { action, alertId, actionBy } = validatedData
  
  try {
    const alertingSystem = getAlertingSystem()
    let success = false

    switch (action) {
      case 'acknowledge':
        success = await alertingSystem.acknowledgeAlert(alertId, actionBy)
        break
      case 'resolve':
        success = await alertingSystem.resolveAlert(alertId, actionBy)
        break
    }

    if (!success) {
      return createErrorResponse(
        'ACTION_FAILED',
        `Failed to ${action} alert: Alert not found or action already performed`,
        404
      )
    }

    return createSuccessResponse({
      action,
      alertId,
      success: true,
      actionBy,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Failed to perform alert action:', error)
    return createErrorResponse(
      'ALERT_ACTION_FAILED',
      'Failed to perform alert action',
      500
    )
  }
})

export { getAlerts as GET, alertActions as POST }