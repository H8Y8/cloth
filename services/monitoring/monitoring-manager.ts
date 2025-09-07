/**
 * Monitoring Service Manager
 * 
 * Manages the lifecycle of all monitoring services:
 * - External API monitoring (VTON, Nano Banana, Storage)
 * - Performance metrics collection
 * - Cost tracking
 * - Alert system
 */

import { getAPIMonitor, startAPIMonitoring, stopAPIMonitoring } from './external-api-monitor'
import { startAlerting, stopAlerting } from './alerting-system'

interface MonitoringConfig {
  enableExternalAPIMonitoring: boolean
  enablePerformanceTracking: boolean
  enableCostTracking: boolean
  enableAlerting: boolean
  checkIntervalMs: number
}

class MonitoringManager {
  private isRunning = false
  private config: MonitoringConfig

  constructor(config: Partial<MonitoringConfig> = {}) {
    this.config = {
      enableExternalAPIMonitoring: process.env.NODE_ENV === 'production' || process.env.ENABLE_MONITORING === 'true',
      enablePerformanceTracking: true,
      enableCostTracking: true,
      enableAlerting: process.env.NODE_ENV === 'production',
      checkIntervalMs: 30000, // 30 seconds
      ...config
    }
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Monitoring manager already running')
      return
    }

    console.log('Starting monitoring services...')

    try {
      // Start external API monitoring
      if (this.config.enableExternalAPIMonitoring) {
        await startAPIMonitoring()
        console.log('✓ External API monitoring started')
      }

      // Start alerting system
      if (this.config.enableAlerting) {
        await startAlerting()
        console.log('✓ Alerting system started')
      }

      // Future: Start other monitoring services here
      // - Performance metrics collection (collector is passive)
      // - Cost tracking service (integrated with API monitoring)
      // - User behavior analytics (passive service)

      this.isRunning = true
      console.log('Monitoring manager started successfully')
    } catch (error) {
      console.error('Failed to start monitoring services:', error)
      throw error
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      console.log('Monitoring manager not running')
      return
    }

    console.log('Stopping monitoring services...')

    try {
      // Stop external API monitoring
      if (this.config.enableExternalAPIMonitoring) {
        await stopAPIMonitoring()
        console.log('✓ External API monitoring stopped')
      }

      // Stop alerting system
      if (this.config.enableAlerting) {
        await stopAlerting()
        console.log('✓ Alerting system stopped')
      }

      // Future: Stop other monitoring services here

      this.isRunning = false
      console.log('Monitoring manager stopped successfully')
    } catch (error) {
      console.error('Failed to stop monitoring services:', error)
      throw error
    }
  }

  async getStatus(): Promise<{
    running: boolean
    services: {
      externalAPIMonitoring: boolean
      performanceTracking: boolean
      costTracking: boolean
      alerting: boolean
    }
    config: MonitoringConfig
  }> {
    return {
      running: this.isRunning,
      services: {
        externalAPIMonitoring: this.config.enableExternalAPIMonitoring,
        performanceTracking: this.config.enablePerformanceTracking,
        costTracking: this.config.enableCostTracking,
        alerting: this.config.enableAlerting,
      },
      config: this.config,
    }
  }

  async restart(): Promise<void> {
    await this.stop()
    await this.start()
  }
}

// Singleton instance
let monitoringManager: MonitoringManager | null = null

export function getMonitoringManager(): MonitoringManager {
  if (!monitoringManager) {
    monitoringManager = new MonitoringManager()
  }
  return monitoringManager
}

export async function startMonitoring(): Promise<void> {
  const manager = getMonitoringManager()
  await manager.start()
}

export async function stopMonitoring(): Promise<void> {
  if (monitoringManager) {
    await monitoringManager.stop()
  }
}

// Auto-start monitoring in production or when explicitly enabled
if (process.env.NODE_ENV === 'production' || process.env.ENABLE_MONITORING === 'true') {
  startMonitoring().catch(error => {
    console.error('Failed to auto-start monitoring:', error)
  })
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Received SIGINT, stopping monitoring...')
  await stopMonitoring()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, stopping monitoring...')
  await stopMonitoring()
  process.exit(0)
})