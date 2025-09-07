import { Redis } from 'ioredis'
import { getRedisClient } from './redis.client'
import { getTaskQueueService } from './task-queue.service'
import {
  Task,
  TaskType,
  TaskStatus,
  TaskHandler
} from './task-worker'

/**
 * Enhanced Task Worker with advanced features:
 * - Concurrent processing with worker pools
 * - Circuit breaker pattern for fault tolerance
 * - Advanced retry strategies with exponential backoff
 * - Performance monitoring and metrics
 * - Health checking and graceful shutdown
 */

export interface WorkerConfig {
  maxConcurrentTasks: number
  enableCircuitBreaker: boolean
  circuitBreakerThreshold: number
  circuitBreakerTimeout: number
  retryStrategy: RetryStrategy
  healthCheckInterval: number
  metricsEnabled: boolean
  gracefulShutdownTimeout: number
}

export interface RetryStrategy {
  maxRetries: number
  initialDelay: number
  maxDelay: number
  exponentialBase: number
  jitterEnabled: boolean
}

export interface CircuitBreakerState {
  isOpen: boolean
  failureCount: number
  lastFailureTime: number
  successCount: number
  requestCount: number
}

export interface WorkerMetrics {
  tasksProcessed: number
  tasksSuccessful: number
  tasksFailed: number
  averageProcessingTime: number
  currentConcurrency: number
  queueWaitTime: number
  circuitBreakerTrips: number
  retryAttempts: number
  uptimeMs: number
}

export class EnhancedTaskWorker {
  private redis: Redis
  private taskQueue: ReturnType<typeof getTaskQueueService>
  private readonly STREAM_KEY = 'vton:tasks'
  private readonly CONSUMER_GROUP = 'vton-workers'
  private readonly CONSUMER_NAME: string
  private readonly WORKER_METRICS_KEY: string
  
  private running = false
  private handlers: Map<TaskType, TaskHandler> = new Map()
  private activeTasksCount = 0
  private circuitBreakers: Map<TaskType, CircuitBreakerState> = new Map()
  private metrics: WorkerMetrics
  private startTime: number
  private healthCheckTimer?: NodeJS.Timeout
  private metricsTimer?: NodeJS.Timeout
  
  private config: WorkerConfig = {
    maxConcurrentTasks: 5,
    enableCircuitBreaker: true,
    circuitBreakerThreshold: 5,
    circuitBreakerTimeout: 30000, // 30 seconds
    retryStrategy: {
      maxRetries: 3,
      initialDelay: 1000,
      maxDelay: 30000,
      exponentialBase: 2,
      jitterEnabled: true
    },
    healthCheckInterval: 10000, // 10 seconds
    metricsEnabled: true,
    gracefulShutdownTimeout: 30000 // 30 seconds
  }

  constructor(workerId?: string, config?: Partial<WorkerConfig>) {
    this.redis = getRedisClient()
    this.taskQueue = getTaskQueueService()
    this.CONSUMER_NAME = workerId || `enhanced-worker-${process.pid}-${Date.now()}`
    this.WORKER_METRICS_KEY = `vton:worker:metrics:${this.CONSUMER_NAME}`
    
    if (config) {
      this.config = { ...this.config, ...config }
    }
    
    this.startTime = Date.now()
    this.initializeMetrics()
    
    // Register cleanup handlers
    process.on('SIGTERM', () => this.gracefulShutdown())
    process.on('SIGINT', () => this.gracefulShutdown())
  }

  private initializeMetrics(): void {
    this.metrics = {
      tasksProcessed: 0,
      tasksSuccessful: 0,
      tasksFailed: 0,
      averageProcessingTime: 0,
      currentConcurrency: 0,
      queueWaitTime: 0,
      circuitBreakerTrips: 0,
      retryAttempts: 0,
      uptimeMs: 0
    }
  }

  registerHandler(type: TaskType, handler: TaskHandler): void {
    this.handlers.set(type, handler)
    this.circuitBreakers.set(type, {
      isOpen: false,
      failureCount: 0,
      lastFailureTime: 0,
      successCount: 0,
      requestCount: 0
    })
    console.log(`Enhanced handler registered for task type: ${type}`)
  }

  async start(): Promise<void> {
    if (this.running) {
      return
    }
    
    this.running = true
    console.log(`Enhanced Task Worker ${this.CONSUMER_NAME} starting with config:`, this.config)
    
    // Start health monitoring
    if (this.config.healthCheckInterval > 0) {
      this.startHealthMonitoring()
    }
    
    // Start metrics reporting
    if (this.config.metricsEnabled) {
      this.startMetricsReporting()
    }
    
    // Start concurrent task processing
    const promises: Promise<void>[] = []
    for (let i = 0; i < this.config.maxConcurrentTasks; i++) {
      promises.push(this.workerLoop(i))
    }
    
    await Promise.all(promises)
    console.log(`Enhanced Task Worker ${this.CONSUMER_NAME} stopped`)
  }

  async stop(): Promise<void> {
    console.log(`Stopping enhanced task worker ${this.CONSUMER_NAME}...`)
    this.running = false
    
    // Clear timers
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer)
    }
    if (this.metricsTimer) {
      clearInterval(this.metricsTimer)
    }
    
    // Wait for active tasks to complete
    await this.waitForActiveTasks()
  }

  private async gracefulShutdown(): Promise<void> {
    console.log(`Initiating graceful shutdown for ${this.CONSUMER_NAME}...`)
    
    this.running = false
    
    // Wait for active tasks with timeout
    const shutdownPromise = this.waitForActiveTasks()
    const timeoutPromise = new Promise<void>((resolve) => {
      setTimeout(resolve, this.config.gracefulShutdownTimeout)
    })
    
    await Promise.race([shutdownPromise, timeoutPromise])
    
    console.log(`Enhanced Task Worker ${this.CONSUMER_NAME} gracefully shut down`)
    process.exit(0)
  }

  private async waitForActiveTasks(): Promise<void> {
    console.log(`Waiting for ${this.activeTasksCount} active tasks to complete...`)
    
    while (this.activeTasksCount > 0 && this.running) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    
    console.log('All active tasks completed')
  }

  private async workerLoop(workerId: number): Promise<void> {
    console.log(`Worker loop ${workerId} started`)
    
    while (this.running) {
      try {
        await this.processNextTask()
      } catch (error) {
        console.error(`Error in worker loop ${workerId}:`, error)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    
    console.log(`Worker loop ${workerId} stopped`)
  }

  private async processNextTask(): Promise<void> {
    try {
      const results = await this.redis.xreadgroup(
        'GROUP',
        this.CONSUMER_GROUP,
        this.CONSUMER_NAME,
        'COUNT',
        1,
        'BLOCK',
        5000,
        'STREAMS',
        this.STREAM_KEY,
        '>'
      )
      
      if (!results || results.length === 0) {
        return
      }
      
      const [, messages] = results[0]
      
      for (const [messageId, fields] of messages) {
        if (this.activeTasksCount >= this.config.maxConcurrentTasks) {
          continue // Skip if at max concurrency
        }
        
        const messageData: Record<string, string> = {}
        for (let i = 0; i < fields.length; i += 2) {
          messageData[fields[i]] = fields[i + 1]
        }
        
        const taskId = messageData.taskId
        if (!taskId) {
          console.error('Message missing taskId:', messageData)
          await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
          continue
        }
        
        // Process task concurrently
        this.handleTaskWithEnhancements(taskId, messageId)
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('NOGROUP')) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      } else {
        console.error('Error reading from stream:', error)
      }
    }
  }

  private async handleTaskWithEnhancements(taskId: string, messageId: string): Promise<void> {
    this.activeTasksCount++
    this.metrics.currentConcurrency = this.activeTasksCount
    
    try {
      const task = await this.taskQueue.getTask(taskId)
      if (!task) {
        console.error(`Task ${taskId} not found`)
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        return
      }
      
      // Check circuit breaker
      if (this.config.enableCircuitBreaker && this.isCircuitBreakerOpen(task.type)) {
        console.log(`Circuit breaker is open for task type ${task.type}, skipping task ${taskId}`)
        await this.taskQueue.failTask(taskId, 'Circuit breaker is open')
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        return
      }
      
      // Process with retry strategy
      await this.processTaskWithRetry(task, messageId)
      
    } catch (error) {
      console.error(`Enhanced task processing failed for ${taskId}:`, error)
    } finally {
      this.activeTasksCount--
      this.metrics.currentConcurrency = this.activeTasksCount
    }
  }

  private async processTaskWithRetry(task: Task, messageId: string): Promise<void> {
    const startTime = Date.now()
    let lastError: Error | null = null
    
    for (let attempt = 0; attempt <= this.config.retryStrategy.maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          const delay = this.calculateRetryDelay(attempt)
          console.log(`Retrying task ${task.id}, attempt ${attempt + 1}/${this.config.retryStrategy.maxRetries + 1} after ${delay}ms`)
          await new Promise(resolve => setTimeout(resolve, delay))
          this.metrics.retryAttempts++
        }
        
        // Get handler
        const handler = this.handlers.get(task.type)
        if (!handler) {
          throw new Error(`No handler registered for task type: ${task.type}`)
        }
        
        // Update task status
        await this.taskQueue.updateTask(task.id, {
          status: TaskStatus.PROCESSING,
          startedAt: new Date(),
        })
        
        // Execute handler
        const result = await handler.handle(task)
        
        // Task completed successfully
        const processingTime = Date.now() - startTime
        await this.taskQueue.completeTask(task.id, result, {
          processingTimeMs: processingTime,
          retryCount: attempt,
          workerId: this.CONSUMER_NAME,
        })
        
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        
        // Update metrics and circuit breaker
        this.updateSuccessMetrics(task.type, processingTime)
        console.log(`Enhanced task ${task.id} completed successfully in ${processingTime}ms (attempt ${attempt + 1})`)
        
        return // Success, exit retry loop
        
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')
        console.error(`Task ${task.id} attempt ${attempt + 1} failed:`, lastError.message)
        
        // Update circuit breaker on failure
        this.updateCircuitBreakerOnFailure(task.type)
        
        if (attempt === this.config.retryStrategy.maxRetries) {
          // Final failure
          await this.taskQueue.failTask(task.id, lastError.message)
          await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
          
          this.updateFailureMetrics(task.type)
          break
        }
      }
    }
  }

  private calculateRetryDelay(attempt: number): number {
    const { initialDelay, maxDelay, exponentialBase, jitterEnabled } = this.config.retryStrategy
    
    let delay = initialDelay * Math.pow(exponentialBase, attempt - 1)
    delay = Math.min(delay, maxDelay)
    
    if (jitterEnabled) {
      // Add random jitter (±25%)
      const jitter = delay * 0.25 * (Math.random() - 0.5)
      delay += jitter
    }
    
    return Math.floor(delay)
  }

  private isCircuitBreakerOpen(taskType: TaskType): boolean {
    const breaker = this.circuitBreakers.get(taskType)
    if (!breaker) return false
    
    if (!breaker.isOpen) return false
    
    // Check if timeout period has passed
    const now = Date.now()
    if (now - breaker.lastFailureTime > this.config.circuitBreakerTimeout) {
      // Reset to half-open state
      breaker.isOpen = false
      breaker.failureCount = 0
      console.log(`Circuit breaker for ${taskType} reset to half-open state`)
    }
    
    return breaker.isOpen
  }

  private updateCircuitBreakerOnFailure(taskType: TaskType): void {
    const breaker = this.circuitBreakers.get(taskType)
    if (!breaker) return
    
    breaker.failureCount++
    breaker.requestCount++
    breaker.lastFailureTime = Date.now()
    
    if (breaker.failureCount >= this.config.circuitBreakerThreshold && !breaker.isOpen) {
      breaker.isOpen = true
      this.metrics.circuitBreakerTrips++
      console.warn(`Circuit breaker opened for task type ${taskType} after ${breaker.failureCount} failures`)
    }
  }

  private updateSuccessMetrics(taskType: TaskType, processingTime: number): void {
    // Update circuit breaker
    const breaker = this.circuitBreakers.get(taskType)
    if (breaker) {
      breaker.successCount++
      breaker.requestCount++
      breaker.failureCount = Math.max(0, breaker.failureCount - 1) // Gradually reduce failure count
    }
    
    // Update worker metrics
    this.metrics.tasksProcessed++
    this.metrics.tasksSuccessful++
    
    // Update average processing time
    const totalTime = this.metrics.averageProcessingTime * (this.metrics.tasksProcessed - 1) + processingTime
    this.metrics.averageProcessingTime = totalTime / this.metrics.tasksProcessed
  }

  private updateFailureMetrics(taskType: TaskType): void {
    this.metrics.tasksProcessed++
    this.metrics.tasksFailed++
  }

  private startHealthMonitoring(): void {
    this.healthCheckTimer = setInterval(async () => {
      try {
        await this.performHealthCheck()
      } catch (error) {
        console.error('Health check failed:', error)
      }
    }, this.config.healthCheckInterval)
  }

  private startMetricsReporting(): void {
    this.metricsTimer = setInterval(async () => {
      try {
        await this.reportMetrics()
      } catch (error) {
        console.error('Metrics reporting failed:', error)
      }
    }, 30000) // Report every 30 seconds
  }

  private async performHealthCheck(): Promise<void> {
    // Test Redis connection
    await this.redis.ping()
    
    // Update uptime
    this.metrics.uptimeMs = Date.now() - this.startTime
    
    // Log health status
    console.log(`Health check passed for ${this.CONSUMER_NAME} - Uptime: ${Math.floor(this.metrics.uptimeMs / 1000)}s, Active tasks: ${this.activeTasksCount}`)
  }

  private async reportMetrics(): Promise<void> {
    if (!this.config.metricsEnabled) return
    
    this.metrics.uptimeMs = Date.now() - this.startTime
    
    // Store metrics in Redis
    await this.redis.setex(
      this.WORKER_METRICS_KEY,
      3600, // 1 hour TTL
      JSON.stringify({
        ...this.metrics,
        timestamp: new Date(),
        workerId: this.CONSUMER_NAME,
        circuitBreakers: Object.fromEntries(this.circuitBreakers)
      })
    )
    
    console.log(`Metrics reported for ${this.CONSUMER_NAME}:`, {
      processed: this.metrics.tasksProcessed,
      successful: this.metrics.tasksSuccessful,
      failed: this.metrics.tasksFailed,
      avgTime: Math.round(this.metrics.averageProcessingTime),
      concurrency: this.metrics.currentConcurrency
    })
  }

  // Public method to get current metrics
  getMetrics(): WorkerMetrics & { circuitBreakers: Map<TaskType, CircuitBreakerState> } {
    this.metrics.uptimeMs = Date.now() - this.startTime
    return {
      ...this.metrics,
      circuitBreakers: new Map(this.circuitBreakers)
    }
  }
}