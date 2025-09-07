import { NextRequest } from 'next/server'
import {
  withRateLimit,
  withCors,
  withErrorHandler,
  compose,
  createSuccessResponse,
  createErrorResponse,
} from '../../../../lib/api/middleware'
import { getMonitoringManager } from '../../../../services/monitoring/monitoring-manager'

// GET /api/monitoring/status - Get monitoring service status
const getMonitoringStatus = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 60, windowMs: 60 * 1000 }) // 60 per minute
)(async (req: NextRequest) => {
  try {
    const manager = getMonitoringManager()
    const status = await manager.getStatus()
    
    return createSuccessResponse({
      ...status,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      nodeVersion: process.version,
      platform: process.platform,
    })
  } catch (error) {
    console.error('Failed to get monitoring status:', error)
    return createErrorResponse(
      'MONITORING_STATUS_FAILED',
      'Failed to retrieve monitoring status',
      500
    )
  }
})

// POST /api/monitoring/status - Control monitoring services
const controlMonitoringServices = compose(
  withErrorHandler(),
  withCors(),
  withRateLimit({ maxRequests: 10, windowMs: 60 * 1000 }) // 10 per minute
)(async (req: NextRequest) => {
  try {
    const body = await req.json()
    const { action } = body

    if (!action || !['start', 'stop', 'restart'].includes(action)) {
      return createErrorResponse(
        'INVALID_ACTION',
        'Action must be one of: start, stop, restart',
        400
      )
    }

    const manager = getMonitoringManager()
    
    switch (action) {
      case 'start':
        await manager.start()
        break
      case 'stop':
        await manager.stop()
        break
      case 'restart':
        await manager.restart()
        break
    }

    const status = await manager.getStatus()
    
    return createSuccessResponse({
      action,
      timestamp: new Date().toISOString(),
      status,
    })
  } catch (error) {
    console.error('Failed to control monitoring services:', error)
    return createErrorResponse(
      'MONITORING_CONTROL_FAILED',
      'Failed to control monitoring services',
      500
    )
  }
})

export { getMonitoringStatus as GET, controlMonitoringServices as POST }