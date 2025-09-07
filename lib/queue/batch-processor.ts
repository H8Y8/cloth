import { Redis } from 'ioredis'
import { getRedisClient } from './redis.client'
import { getTaskQueueService } from './task-queue.service'
import { Task, TaskType, TaskStatus, TaskHandler } from './task-worker'

/**
 * Batch Processing Service
 * 
 * Handles batch processing of similar tasks for improved efficiency:
 * - Groups similar tasks together for batch processing
 * - Optimizes resource utilization for GPU-intensive tasks
 * - Reduces overhead for I/O operations
 * - Supports dynamic batch sizing based on system load
 */

export interface BatchConfig {
  maxBatchSize: number
  maxWaitTimeMs: number
  batchTimeoutMs: number
  enableDynamicSizing: boolean
  priorityBatching: boolean
}

export interface BatchGroup {
  taskType: TaskType
  tasks: Task[]
  priority: number
  createdAt: number
  timeoutAt: number
}

export interface BatchHandler {
  canBatch(taskType: TaskType): boolean
  processBatch(tasks: Task[]): Promise<any[]>
}

export interface BatchMetrics {
  batchesProcessed: number
  tasksProcessedInBatches: number
  averageBatchSize: number
  averageWaitTime: number
  batchEfficiencyRatio: number
  timeoutedBatches: number
}

export class BatchProcessor {
  private redis: Redis
  private taskQueue: ReturnType<typeof getTaskQueueService>
  private batchHandlers: Map<TaskType, BatchHandler> = new Map()
  private pendingBatches: Map<string, BatchGroup> = new Map()
  private running = false
  private processingTimer?: NodeJS.Timeout
  private metrics: BatchMetrics
  
  private config: BatchConfig = {
    maxBatchSize: 10,
    maxWaitTimeMs: 5000,
    batchTimeoutMs: 60000,
    enableDynamicSizing: true,
    priorityBatching: true
  }

  constructor(config?: Partial<BatchConfig>) {
    this.redis = getRedisClient()
    this.taskQueue = getTaskQueueService()
    
    if (config) {
      this.config = { ...this.config, ...config }
    }
    
    this.initializeMetrics()
  }

  private initializeMetrics(): void {
    this.metrics = {
      batchesProcessed: 0,
      tasksProcessedInBatches: 0,
      averageBatchSize: 0,
      averageWaitTime: 0,
      batchEfficiencyRatio: 0,
      timeoutedBatches: 0
    }
  }

  registerBatchHandler(taskType: TaskType, handler: BatchHandler): void {
    this.batchHandlers.set(taskType, handler)
    console.log(`Batch handler registered for task type: ${taskType}`)
  }

  async start(): Promise<void> {
    if (this.running) return
    
    this.running = true
    console.log('Batch Processor starting...')
    
    // Start batch processing timer
    this.processingTimer = setInterval(() => {
      this.processBatches().catch(error => {
        console.error('Batch processing error:', error)
      })
    }, 1000) // Check every second
  }

  async stop(): Promise<void> {
    console.log('Stopping Batch Processor...')
    this.running = false
    
    if (this.processingTimer) {
      clearInterval(this.processingTimer)
    }
    
    // Process remaining batches
    await this.processBatches()
    console.log('Batch Processor stopped')
  }

  async addTaskToBatch(task: Task): Promise<boolean> {
    const handler = this.batchHandlers.get(task.type)
    if (!handler || !handler.canBatch(task.type)) {
      return false // Task cannot be batched
    }
    
    const batchKey = this.getBatchKey(task)
    let batch = this.pendingBatches.get(batchKey)
    
    if (!batch) {
      // Create new batch
      batch = {
        taskType: task.type,
        tasks: [],
        priority: task.priority,
        createdAt: Date.now(),
        timeoutAt: Date.now() + this.config.batchTimeoutMs
      }
      this.pendingBatches.set(batchKey, batch)
    }
    
    batch.tasks.push(task)
    console.log(`Task ${task.id} added to batch ${batchKey} (${batch.tasks.length}/${this.config.maxBatchSize})`)
    
    // Check if batch is ready for processing
    if (this.shouldProcessBatch(batch)) {
      await this.processBatch(batchKey, batch)
    }
    
    return true
  }

  private getBatchKey(task: Task): string {
    // Group by task type and priority if priority batching is enabled
    const prioritySuffix = this.config.priorityBatching ? `-${task.priority}` : ''
    return `${task.type}${prioritySuffix}`
  }

  private shouldProcessBatch(batch: BatchGroup): boolean {
    const now = Date.now()
    
    // Check if batch is full
    if (batch.tasks.length >= this.config.maxBatchSize) {
      return true
    }
    
    // Check if max wait time has passed
    if (now - batch.createdAt >= this.config.maxWaitTimeMs) {
      return true
    }
    
    // Check if batch has timed out
    if (now >= batch.timeoutAt) {
      return true
    }
    
    // Dynamic sizing based on system load
    if (this.config.enableDynamicSizing) {
      const systemLoad = this.getCurrentSystemLoad()
      const dynamicMaxSize = Math.max(1, Math.floor(this.config.maxBatchSize * systemLoad))
      
      if (batch.tasks.length >= dynamicMaxSize) {
        return true
      }
    }
    
    return false
  }

  private getCurrentSystemLoad(): number {
    // Simple heuristic based on pending batches count
    // In production, this could use actual system metrics
    const totalPendingTasks = Array.from(this.pendingBatches.values())
      .reduce((sum, batch) => sum + batch.tasks.length, 0)
    
    if (totalPendingTasks < 5) return 0.5 // Low load - smaller batches
    if (totalPendingTasks < 20) return 1.0 // Normal load
    return 1.5 // High load - larger batches
  }

  private async processBatches(): Promise<void> {
    const now = Date.now()
    const batchesToProcess: Array<[string, BatchGroup]> = []
    
    // Find batches ready for processing
    for (const [key, batch] of this.pendingBatches.entries()) {
      if (this.shouldProcessBatch(batch)) {
        batchesToProcess.push([key, batch])
      }
    }
    
    // Process batches concurrently
    const processingPromises = batchesToProcess.map(([key, batch]) =>
      this.processBatch(key, batch)
    )
    
    await Promise.all(processingPromises)
  }

  private async processBatch(batchKey: string, batch: BatchGroup): Promise<void> {
    const startTime = Date.now()
    
    try {
      console.log(`Processing batch ${batchKey} with ${batch.tasks.length} tasks`)
      
      // Remove batch from pending
      this.pendingBatches.delete(batchKey)
      
      // Get batch handler
      const handler = this.batchHandlers.get(batch.taskType)
      if (!handler) {
        throw new Error(`No batch handler found for task type: ${batch.taskType}`)
      }
      
      // Update all tasks to processing status
      const updatePromises = batch.tasks.map(task =>
        this.taskQueue.updateTask(task.id, {
          status: TaskStatus.PROCESSING,
          startedAt: new Date()
        })
      )
      await Promise.all(updatePromises)
      
      // Process the batch
      const results = await handler.processBatch(batch.tasks)
      
      // Complete all tasks
      const completionPromises = batch.tasks.map((task, index) =>
        this.taskQueue.completeTask(task.id, results[index] || null, {
          processingTimeMs: Date.now() - startTime,
          retryCount: task.currentRetry,
          workerId: `batch-processor`,
          batchSize: batch.tasks.length,
          batchId: batchKey
        })
      )
      
      await Promise.all(completionPromises)
      
      // Update metrics
      this.updateBatchMetrics(batch, Date.now() - startTime, Date.now() - batch.createdAt)
      
      console.log(`Batch ${batchKey} completed successfully in ${Date.now() - startTime}ms`)
      
    } catch (error) {
      console.error(`Batch ${batchKey} processing failed:`, error)
      
      // Fail all tasks in the batch
      const failurePromises = batch.tasks.map(task =>
        this.taskQueue.failTask(task.id, `Batch processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      )
      
      await Promise.all(failurePromises)
      
      // Check if batch timed out
      if (Date.now() >= batch.timeoutAt) {
        this.metrics.timeoutedBatches++
      }
    }
  }

  private updateBatchMetrics(batch: BatchGroup, processingTime: number, waitTime: number): void {
    this.metrics.batchesProcessed++
    this.metrics.tasksProcessedInBatches += batch.tasks.length
    
    // Update average batch size
    const totalTasks = this.metrics.averageBatchSize * (this.metrics.batchesProcessed - 1) + batch.tasks.length
    this.metrics.averageBatchSize = totalTasks / this.metrics.batchesProcessed
    
    // Update average wait time
    const totalWaitTime = this.metrics.averageWaitTime * (this.metrics.batchesProcessed - 1) + waitTime
    this.metrics.averageWaitTime = totalWaitTime / this.metrics.batchesProcessed
    
    // Calculate efficiency ratio (batch processing time vs estimated individual processing time)
    const estimatedIndividualTime = processingTime * batch.tasks.length
    this.metrics.batchEfficiencyRatio = estimatedIndividualTime / processingTime
  }

  getMetrics(): BatchMetrics & { pendingBatches: number; pendingTasks: number } {
    const pendingTasks = Array.from(this.pendingBatches.values())
      .reduce((sum, batch) => sum + batch.tasks.length, 0)
    
    return {
      ...this.metrics,
      pendingBatches: this.pendingBatches.size,
      pendingTasks
    }
  }

  // Get status of all pending batches
  getPendingBatches(): Array<{ key: string; taskType: TaskType; taskCount: number; waitTime: number; priority: number }> {
    const now = Date.now()
    
    return Array.from(this.pendingBatches.entries()).map(([key, batch]) => ({
      key,
      taskType: batch.taskType,
      taskCount: batch.tasks.length,
      waitTime: now - batch.createdAt,
      priority: batch.priority
    }))
  }
}

/**
 * Example Batch Handlers for different task types
 */

export class VTONBatchHandler implements BatchHandler {
  canBatch(taskType: TaskType): boolean {
    return taskType === TaskType.VTON_PROCESSING
  }

  async processBatch(tasks: Task[]): Promise<any[]> {
    console.log(`Processing VTON batch with ${tasks.length} tasks`)
    
    // Group tasks by model and parameters for optimal GPU utilization
    const taskGroups = this.groupTasksByModelAndParams(tasks)
    const results: any[] = new Array(tasks.length)
    
    for (const group of taskGroups) {
      // Process similar tasks together to maximize GPU efficiency
      const groupResults = await this.processVTONGroup(group.tasks)
      
      // Map results back to original task order
      group.tasks.forEach((task, index) => {
        const originalIndex = tasks.findIndex(t => t.id === task.id)
        results[originalIndex] = groupResults[index]
      })
    }
    
    return results
  }

  private groupTasksByModelAndParams(tasks: Task[]): Array<{ key: string; tasks: Task[] }> {
    const groups = new Map<string, Task[]>()
    
    for (const task of tasks) {
      // Group by model and key parameters
      const data = task.data as any
      const key = `${data.model || 'default'}-${JSON.stringify(data.parameters || {})}`
      
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)!.push(task)
    }
    
    return Array.from(groups.entries()).map(([key, tasks]) => ({ key, tasks }))
  }

  private async processVTONGroup(tasks: Task[]): Promise<any[]> {
    // Simulate batch VTON processing
    // In production, this would optimize GPU memory usage and model loading
    
    const results = tasks.map(task => ({
      taskId: task.id,
      success: true,
      outputImageUrl: `https://storage.example.com/vton-results/${task.id}-result.jpg`,
      processingTimeMs: 3000 + Math.random() * 2000,
      batchProcessed: true
    }))
    
    // Simulate parallel processing time (more efficient than sequential)
    const batchProcessingTime = Math.max(...results.map(r => r.processingTimeMs)) * 0.6
    await new Promise(resolve => setTimeout(resolve, batchProcessingTime))
    
    return results
  }
}

export class WatermarkBatchHandler implements BatchHandler {
  canBatch(taskType: TaskType): boolean {
    return taskType === TaskType.WATERMARK_PROCESSING
  }

  async processBatch(tasks: Task[]): Promise<any[]> {
    console.log(`Processing Watermark batch with ${tasks.length} tasks`)
    
    // Batch watermarking can share resources and optimize I/O
    const results = await Promise.all(tasks.map(async (task) => {
      const data = task.data as any
      
      return {
        taskId: task.id,
        success: true,
        watermarkedImageUrl: `https://storage.example.com/watermarked/${task.id}-watermarked.jpg`,
        watermarkType: data.watermarkType,
        processingTimeMs: 500 + Math.random() * 1000,
        batchProcessed: true
      }
    }))
    
    // Simulate optimized batch processing (I/O optimization, shared resources)
    const batchProcessingTime = Math.min(2000, results.length * 200)
    await new Promise(resolve => setTimeout(resolve, batchProcessingTime))
    
    return results
  }
}