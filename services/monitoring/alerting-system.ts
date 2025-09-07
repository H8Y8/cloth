/**
 * Alerting System
 * 
 * Monitors various metrics and triggers alerts when thresholds are breached:
 * - External API failures and high error rates
 * - Cost and quota overruns
 * - Performance degradation
 * - Infrastructure issues
 * - User experience problems
 */

interface AlertRule {
  id: string
  name: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: 'api' | 'cost' | 'performance' | 'infrastructure' | 'user_experience'
  condition: AlertCondition
  cooldownMs: number // Minimum time between alerts of same type
  enabled: boolean
}

interface AlertCondition {
  type: 'threshold' | 'rate' | 'percentage' | 'boolean'
  metric: string
  operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'ne'
  value: number | boolean | string
  timeWindow?: 'minute' | 'hour' | 'day'
  minimumSamples?: number
}

interface Alert {
  id: string
  ruleId: string
  ruleName: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: string
  message: string
  details: Record<string, any>
  timestamp: Date
  resolved: boolean
  resolvedAt?: Date
  resolvedBy?: string
  acknowledged: boolean
  acknowledgedAt?: Date
  acknowledgedBy?: string
}

interface AlertStats {
  totalAlerts: number
  activeAlerts: number
  resolvedAlerts: number
  alertsByCategory: Record<string, number>
  alertsBySeverity: Record<string, number>
  topRules: Array<{ ruleId: string; ruleName: string; count: number }>
  recentAlerts: Alert[]
}

class AlertingSystem {
  private rules: Map<string, AlertRule> = new Map()
  private alerts: Map<string, Alert> = new Map()
  private lastAlertTime: Map<string, Date> = new Map()
  private checkInterval: NodeJS.Timeout | null = null
  
  constructor() {
    this.initializeDefaultRules()
    this.startMonitoring()
  }

  private initializeDefaultRules(): void {
    const defaultRules: AlertRule[] = [
      // External API alerts
      {
        id: 'api_health_degraded',
        name: 'External API Health Degraded',
        description: 'One or more external APIs are experiencing issues',
        severity: 'high',
        category: 'api',
        condition: {
          type: 'boolean',
          metric: 'external_api_healthy',
          operator: 'eq',
          value: false,
        },
        cooldownMs: 5 * 60 * 1000, // 5 minutes
        enabled: true,
      },
      {
        id: 'api_error_rate_high',
        name: 'API Error Rate High',
        description: 'API error rate exceeds acceptable threshold',
        severity: 'medium',
        category: 'api',
        condition: {
          type: 'percentage',
          metric: 'api_error_rate',
          operator: 'gt',
          value: 10, // 10%
          timeWindow: 'hour',
          minimumSamples: 10,
        },
        cooldownMs: 15 * 60 * 1000, // 15 minutes
        enabled: true,
      },
      {
        id: 'api_response_time_slow',
        name: 'API Response Time Slow',
        description: 'API response times are slower than expected',
        severity: 'medium',
        category: 'performance',
        condition: {
          type: 'threshold',
          metric: 'api_avg_response_time',
          operator: 'gt',
          value: 5000, // 5 seconds
          timeWindow: 'hour',
          minimumSamples: 5,
        },
        cooldownMs: 15 * 60 * 1000, // 15 minutes
        enabled: true,
      },

      // Cost alerts
      {
        id: 'cost_quota_high',
        name: 'Cost Quota Usage High',
        description: 'External API quota usage is approaching limits',
        severity: 'medium',
        category: 'cost',
        condition: {
          type: 'percentage',
          metric: 'quota_usage_percentage',
          operator: 'gt',
          value: 80, // 80%
        },
        cooldownMs: 30 * 60 * 1000, // 30 minutes
        enabled: true,
      },
      {
        id: 'cost_quota_critical',
        name: 'Cost Quota Critical',
        description: 'External API quota usage is near maximum limits',
        severity: 'critical',
        category: 'cost',
        condition: {
          type: 'percentage',
          metric: 'quota_usage_percentage',
          operator: 'gt',
          value: 95, // 95%
        },
        cooldownMs: 10 * 60 * 1000, // 10 minutes
        enabled: true,
      },
      {
        id: 'daily_cost_high',
        name: 'Daily Cost High',
        description: 'Daily external API costs are higher than expected',
        severity: 'medium',
        category: 'cost',
        condition: {
          type: 'threshold',
          metric: 'daily_total_cost',
          operator: 'gt',
          value: 50, // $50 per day
          timeWindow: 'day',
        },
        cooldownMs: 2 * 60 * 60 * 1000, // 2 hours
        enabled: true,
      },

      // Infrastructure alerts
      {
        id: 'infrastructure_unhealthy',
        name: 'Infrastructure Unhealthy',
        description: 'Core infrastructure components are not healthy',
        severity: 'critical',
        category: 'infrastructure',
        condition: {
          type: 'boolean',
          metric: 'infrastructure_healthy',
          operator: 'eq',
          value: false,
        },
        cooldownMs: 5 * 60 * 1000, // 5 minutes
        enabled: true,
      },
      {
        id: 'redis_connection_failed',
        name: 'Redis Connection Failed',
        description: 'Redis connection health check failed',
        severity: 'high',
        category: 'infrastructure',
        condition: {
          type: 'boolean',
          metric: 'redis_healthy',
          operator: 'eq',
          value: false,
        },
        cooldownMs: 5 * 60 * 1000, // 5 minutes
        enabled: true,
      },
      {
        id: 'database_connection_failed',
        name: 'Database Connection Failed',
        description: 'Database connection health check failed',
        severity: 'critical',
        category: 'infrastructure',
        condition: {
          type: 'boolean',
          metric: 'database_healthy',
          operator: 'eq',
          value: false,
        },
        cooldownMs: 2 * 60 * 1000, // 2 minutes
        enabled: true,
      },

      // User experience alerts
      {
        id: 'user_error_rate_high',
        name: 'User Error Rate High',
        description: 'Users are experiencing high error rates',
        severity: 'medium',
        category: 'user_experience',
        condition: {
          type: 'percentage',
          metric: 'user_error_rate',
          operator: 'gt',
          value: 5, // 5%
          timeWindow: 'hour',
          minimumSamples: 20,
        },
        cooldownMs: 20 * 60 * 1000, // 20 minutes
        enabled: true,
      },
      {
        id: 'tryon_completion_rate_low',
        name: 'Try-On Completion Rate Low',
        description: 'Try-on completion rate is lower than expected',
        severity: 'medium',
        category: 'user_experience',
        condition: {
          type: 'percentage',
          metric: 'tryon_completion_rate',
          operator: 'lt',
          value: 70, // 70%
          timeWindow: 'hour',
          minimumSamples: 10,
        },
        cooldownMs: 30 * 60 * 1000, // 30 minutes
        enabled: true,
      },
    ]

    defaultRules.forEach(rule => {
      this.rules.set(rule.id, rule)
    })
  }

  async startMonitoring(): Promise<void> {
    if (this.checkInterval) {
      return
    }

    console.log('Starting alerting system monitoring...')
    
    // Check alerts every minute
    this.checkInterval = setInterval(async () => {
      try {
        await this.checkAllRules()
      } catch (error) {
        console.error('Alert check failed:', error)
      }
    }, 60 * 1000) // 1 minute
  }

  async stopMonitoring(): Promise<void> {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
      console.log('Alerting system monitoring stopped')
    }
  }

  private async checkAllRules(): Promise<void> {
    const enabledRules = Array.from(this.rules.values()).filter(rule => rule.enabled)
    
    for (const rule of enabledRules) {
      try {
        await this.checkRule(rule)
      } catch (error) {
        console.error(`Failed to check rule ${rule.id}:`, error)
      }
    }
  }

  private async checkRule(rule: AlertRule): Promise<void> {
    // Check cooldown
    const lastAlert = this.lastAlertTime.get(rule.id)
    if (lastAlert && Date.now() - lastAlert.getTime() < rule.cooldownMs) {
      return
    }

    // Get metric value
    const metricValue = await this.getMetricValue(rule.condition.metric, rule.condition.timeWindow)
    if (metricValue === null || metricValue === undefined) {
      return
    }

    // Evaluate condition
    const conditionMet = this.evaluateCondition(rule.condition, metricValue)
    
    if (conditionMet) {
      await this.triggerAlert(rule, metricValue)
    }
  }

  private async getMetricValue(metric: string, timeWindow?: string): Promise<any> {
    // In a real implementation, this would fetch metrics from the monitoring services
    // For now, we'll use the existing services to get real data
    
    try {
      switch (metric) {
        case 'external_api_healthy': {
          const { getAPIMonitor } = await import('./external-api-monitor')
          const monitor = getAPIMonitor()
          const health = await monitor.getOverallHealth()
          return health.status === 'healthy'
        }
        
        case 'api_error_rate': {
          const { getPerformanceCollector } = await import('./api-performance-collector')
          const collector = getPerformanceCollector()
          const summary = await collector.getPerformanceSummary(timeWindow as any || 'hour')
          return 100 - summary.overallSuccessRate
        }
        
        case 'api_avg_response_time': {
          const { getPerformanceCollector } = await import('./api-performance-collector')
          const collector = getPerformanceCollector()
          const summary = await collector.getPerformanceSummary(timeWindow as any || 'hour')
          return summary.averageResponseTime
        }
        
        case 'quota_usage_percentage': {
          const { getAPIMonitor } = await import('./external-api-monitor')
          const monitor = getAPIMonitor()
          const statuses = await monitor.getAllServiceStatuses()
          const maxUsage = Math.max(...statuses.map(s => 
            s.cost.quotaLimit > 0 ? (s.cost.quotaUsed / s.cost.quotaLimit) * 100 : 0
          ))
          return maxUsage
        }
        
        case 'daily_total_cost': {
          const { getAPIMonitor } = await import('./external-api-monitor')
          const monitor = getAPIMonitor()
          const statuses = await monitor.getAllServiceStatuses()
          return statuses.reduce((sum, s) => sum + s.cost.totalCost, 0)
        }
        
        case 'infrastructure_healthy': {
          const { checkDatabaseHealth } = await import('../../lib/database')
          const { checkRedisHealth } = await import('../../lib/queue/redis.client')
          const [dbHealthy, redisHealthy] = await Promise.all([
            checkDatabaseHealth().catch(() => false),
            checkRedisHealth().catch(() => false)
          ])
          return dbHealthy && redisHealthy
        }
        
        case 'redis_healthy': {
          const { checkRedisHealth } = await import('../../lib/queue/redis.client')
          return await checkRedisHealth().catch(() => false)
        }
        
        case 'database_healthy': {
          const { checkDatabaseHealth } = await import('../../lib/database')
          return await checkDatabaseHealth().catch(() => false)
        }
        
        case 'user_error_rate': {
          const { getUserAnalytics } = await import('../analytics/user-behavior-analytics')
          const analytics = getUserAnalytics()
          const metrics = await analytics.getMetrics(timeWindow as any || 'hour')
          return metrics.errorRate
        }
        
        case 'tryon_completion_rate': {
          const { getUserAnalytics } = await import('../analytics/user-behavior-analytics')
          const analytics = getUserAnalytics()
          const metrics = await analytics.getMetrics(timeWindow as any || 'hour')
          return metrics.tryonCompletionRate
        }
        
        default:
          console.warn(`Unknown metric: ${metric}`)
          return null
      }
    } catch (error) {
      console.error(`Failed to get metric ${metric}:`, error)
      return null
    }
  }

  private evaluateCondition(condition: AlertCondition, value: any): boolean {
    switch (condition.operator) {
      case 'gt':
        return value > condition.value
      case 'gte':
        return value >= condition.value
      case 'lt':
        return value < condition.value
      case 'lte':
        return value <= condition.value
      case 'eq':
        return value === condition.value
      case 'ne':
        return value !== condition.value
      default:
        return false
    }
  }

  private async triggerAlert(rule: AlertRule, metricValue: any): Promise<void> {
    const alertId = `${rule.id}_${Date.now()}`
    
    const alert: Alert = {
      id: alertId,
      ruleId: rule.id,
      ruleName: rule.name,
      severity: rule.severity,
      category: rule.category,
      message: this.buildAlertMessage(rule, metricValue),
      details: {
        ruleName: rule.name,
        ruleDescription: rule.description,
        metric: rule.condition.metric,
        threshold: rule.condition.value,
        actualValue: metricValue,
        operator: rule.condition.operator,
        timeWindow: rule.condition.timeWindow,
      },
      timestamp: new Date(),
      resolved: false,
      acknowledged: false,
    }

    this.alerts.set(alertId, alert)
    this.lastAlertTime.set(rule.id, new Date())

    // Log alert
    console.warn(`ALERT [${rule.severity.toUpperCase()}] ${rule.name}: ${alert.message}`, {
      alertId,
      category: rule.category,
      details: alert.details,
    })

    // In production, send notifications here:
    // - Email alerts for critical/high severity
    // - Slack/Discord webhooks
    // - SMS for critical alerts
    // - Push notifications to admin dashboard
  }

  private buildAlertMessage(rule: AlertRule, metricValue: any): string {
    const condition = rule.condition
    let valueStr = metricValue
    
    if (condition.type === 'percentage') {
      valueStr = `${metricValue.toFixed(1)}%`
    } else if (condition.type === 'threshold' && typeof metricValue === 'number') {
      valueStr = metricValue.toLocaleString()
    }

    return `${rule.description} (${condition.metric}: ${valueStr})`
  }

  async getActiveAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values())
      .filter(alert => !alert.resolved)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  async getAlertStats(): Promise<AlertStats> {
    const allAlerts = Array.from(this.alerts.values())
    const activeAlerts = allAlerts.filter(a => !a.resolved)
    const resolvedAlerts = allAlerts.filter(a => a.resolved)

    const alertsByCategory: Record<string, number> = {}
    const alertsBySeverity: Record<string, number> = {}
    const ruleCount: Record<string, number> = {}

    allAlerts.forEach(alert => {
      alertsByCategory[alert.category] = (alertsByCategory[alert.category] || 0) + 1
      alertsBySeverity[alert.severity] = (alertsBySeverity[alert.severity] || 0) + 1
      ruleCount[alert.ruleId] = (ruleCount[alert.ruleId] || 0) + 1
    })

    const topRules = Object.entries(ruleCount)
      .map(([ruleId, count]) => ({
        ruleId,
        ruleName: this.rules.get(ruleId)?.name || ruleId,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    const recentAlerts = allAlerts
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 10)

    return {
      totalAlerts: allAlerts.length,
      activeAlerts: activeAlerts.length,
      resolvedAlerts: resolvedAlerts.length,
      alertsByCategory,
      alertsBySeverity,
      topRules,
      recentAlerts,
    }
  }

  async acknowledgeAlert(alertId: string, acknowledgedBy?: string): Promise<boolean> {
    const alert = this.alerts.get(alertId)
    if (!alert || alert.acknowledged) {
      return false
    }

    alert.acknowledged = true
    alert.acknowledgedAt = new Date()
    alert.acknowledgedBy = acknowledgedBy

    console.log(`Alert acknowledged: ${alertId} by ${acknowledgedBy || 'system'}`)
    return true
  }

  async resolveAlert(alertId: string, resolvedBy?: string): Promise<boolean> {
    const alert = this.alerts.get(alertId)
    if (!alert || alert.resolved) {
      return false
    }

    alert.resolved = true
    alert.resolvedAt = new Date()
    alert.resolvedBy = resolvedBy

    console.log(`Alert resolved: ${alertId} by ${resolvedBy || 'system'}`)
    return true
  }

  async getRules(): Promise<AlertRule[]> {
    return Array.from(this.rules.values())
  }

  async updateRule(ruleId: string, updates: Partial<AlertRule>): Promise<boolean> {
    const rule = this.rules.get(ruleId)
    if (!rule) {
      return false
    }

    Object.assign(rule, updates)
    return true
  }
}

// Singleton instance
let alertingSystem: AlertingSystem | null = null

export function getAlertingSystem(): AlertingSystem {
  if (!alertingSystem) {
    alertingSystem = new AlertingSystem()
  }
  return alertingSystem
}

export async function startAlerting(): Promise<void> {
  const system = getAlertingSystem()
  await system.startMonitoring()
}

export async function stopAlerting(): Promise<void> {
  if (alertingSystem) {
    await alertingSystem.stopMonitoring()
  }
}