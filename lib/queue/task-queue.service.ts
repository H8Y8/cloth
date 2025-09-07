import { Redis } from 'ioredis'
import { v4 as uuidv4 } from 'uuid'
import { getRedisClient } from './redis.client'
import {
  Task,
  TaskType,
  TaskStatus,
  TaskPriority,
  TaskData,
  TaskProgress,
  TaskResult,
  TaskFilter,
  QueueStats,
} from './types'

export class TaskQueueService {
  private redis: Redis
  private readonly STREAM_KEY = 'vton:tasks'
  private readonly CONSUMER_GROUP = 'vton-workers'
  private readonly TASK_KEY_PREFIX = 'vton:task:'
  private readonly PROGRESS_CHANNEL_PREFIX = 'vton:progress:'
  private readonly RESULT_CHANNEL_PREFIX = 'vton:result:'
  
  constructor() {
    this.redis = getRedisClient()
    this.initializeConsumerGroup()
  }

  private async initializeConsumerGroup(): Promise<void> {
    try {
      // Create consumer group if it doesn't exist
      await this.redis.xgroup('CREATE', this.STREAM_KEY, this.CONSUMER_GROUP, '$', 'MKSTREAM')
    } catch (error: any) {
      // Group already exists, which is fine
      if (!error.message.includes('BUSYGROUP')) {
        console.error('Failed to create consumer group:', error)
      }
    }
  }

  // Add a new task to the queue
  async addTask(type: TaskType, data: TaskData, priority: TaskPriority = TaskPriority.NORMAL): Promise<string> {
    const taskId = uuidv4()
    const now = new Date()
    
    const task: Task = {
      id: taskId,
      type,
      status: TaskStatus.PENDING,
      priority,
      data,
      progress: 0,
      maxRetries: data.maxRetries || 3,
      currentRetry: 0,
      createdAt: now,
      updatedAt: now,
      timeout: data.timeout || 300000, // 5 minutes default
    }

    const pipeline = this.redis.pipeline()
    
    // Store task details
    pipeline.setex(
      `${this.TASK_KEY_PREFIX}${taskId}`,
      86400, // 24 hours TTL
      JSON.stringify(task)
    )
    
    // Add to stream with priority-based score
    pipeline.xadd(
      this.STREAM_KEY,
      '*',
      'taskId', taskId,
      'type', type,
      'priority', priority.toString(),
      'timestamp', now.toISOString()
    )
    
    await pipeline.exec()
    
    console.log(`Task ${taskId} (${type}) added to queue with priority ${priority}`)
    return taskId
  }

  // Get task details
  async getTask(taskId: string): Promise<Task | null> {
    const taskData = await this.redis.get(`${this.TASK_KEY_PREFIX}${taskId}`)
    if (!taskData) {
      return null
    }
    
    const task = JSON.parse(taskData) as Task
    // Convert date strings back to Date objects
    task.createdAt = new Date(task.createdAt)
    task.updatedAt = new Date(task.updatedAt)
    if (task.startedAt) task.startedAt = new Date(task.startedAt)
    if (task.completedAt) task.completedAt = new Date(task.completedAt)
    
    return task
  }

  // Update task status and details
  async updateTask(taskId: string, updates: Partial<Task>): Promise<void> {
    const currentTask = await this.getTask(taskId)
    if (!currentTask) {
      throw new Error(`Task ${taskId} not found`)
    }
    
    const updatedTask: Task = {
      ...currentTask,
      ...updates,
      updatedAt: new Date(),
    }
    
    await this.redis.setex(
      `${this.TASK_KEY_PREFIX}${taskId}`,
      86400, // 24 hours TTL
      JSON.stringify(updatedTask)
    )
    
    console.log(`Task ${taskId} updated: status=${updatedTask.status}, progress=${updatedTask.progress}%`)
  }

  // Update task progress and publish to real-time channel
  async updateProgress(taskId: string, progress: number, stage: string, message: string): Promise<void> {
    // Update task progress
    await this.updateTask(taskId, { progress, status: TaskStatus.PROCESSING })
    
    // Publish progress update
    const progressUpdate: TaskProgress = {
      taskId,
      progress,
      stage,
      message,
      timestamp: new Date(),
    }
    
    await this.redis.publish(
      `${this.PROGRESS_CHANNEL_PREFIX}${taskId}`,
      JSON.stringify(progressUpdate)
    )
    
    console.log(`Progress update for task ${taskId}: ${progress}% - ${stage}: ${message}`)
  }

  // Mark task as completed and publish result
  async completeTask(taskId: string, result?: any, metrics?: any): Promise<void> {
    const completedAt = new Date()
    
    await this.updateTask(taskId, {
      status: TaskStatus.COMPLETED,
      progress: 100,
      result,
      completedAt,
    })
    
    // Publish completion result
    const taskResult: TaskResult = {
      taskId,
      status: TaskStatus.COMPLETED,
      result,
      metrics,
    }
    
    await this.redis.publish(
      `${this.RESULT_CHANNEL_PREFIX}${taskId}`,
      JSON.stringify(taskResult)
    )
    
    console.log(`Task ${taskId} completed successfully`)
  }

  // Mark task as failed
  async failTask(taskId: string, error: string): Promise<void> {
    const task = await this.getTask(taskId)
    if (!task) {
      throw new Error(`Task ${taskId} not found`)
    }
    
    const shouldRetry = task.currentRetry < task.maxRetries
    const newStatus = shouldRetry ? TaskStatus.RETRY : TaskStatus.FAILED
    
    await this.updateTask(taskId, {
      status: newStatus,
      error,
      currentRetry: task.currentRetry + 1,
      completedAt: newStatus === TaskStatus.FAILED ? new Date() : undefined,
    })
    
    if (shouldRetry) {
      console.log(`Task ${taskId} will retry (${task.currentRetry + 1}/${task.maxRetries})`)
      // Re-add to queue for retry
      await this.redis.xadd(
        this.STREAM_KEY,
        '*',
        'taskId', taskId,
        'type', task.type,
        'priority', task.priority.toString(),
        'timestamp', new Date().toISOString(),
        'retry', 'true'
      )
    } else {
      console.log(`Task ${taskId} failed permanently: ${error}`)
      // Publish failure result
      const taskResult: TaskResult = {
        taskId,
        status: TaskStatus.FAILED,
        error,
      }
      
      await this.redis.publish(
        `${this.RESULT_CHANNEL_PREFIX}${taskId}`,
        JSON.stringify(taskResult)
      )
    }
  }

  // Cancel a task
  async cancelTask(taskId: string): Promise<boolean> {
    const task = await this.getTask(taskId)
    if (!task) {
      return false
    }
    
    if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.FAILED) {
      return false // Cannot cancel completed or failed tasks
    }
    
    await this.updateTask(taskId, {
      status: TaskStatus.CANCELLED,
      completedAt: new Date(),
    })
    
    console.log(`Task ${taskId} cancelled`)
    return true
  }

  // Get tasks with filtering
  async getTasks(filter: TaskFilter, limit: number = 50, offset: number = 0): Promise<Task[]> {
    // For MVP, we'll implement a simple scan-based approach
    // In production, consider using secondary indexes for better performance
    const pattern = `${this.TASK_KEY_PREFIX}*`
    const keys = await this.redis.keys(pattern)
    
    if (keys.length === 0) {
      return []
    }
    
    const taskDataList = await this.redis.mget(...keys)
    const tasks: Task[] = []
    
    for (const taskData of taskDataList) {
      if (!taskData) continue
      
      const task = JSON.parse(taskData) as Task
      // Convert date strings back to Date objects
      task.createdAt = new Date(task.createdAt)
      task.updatedAt = new Date(task.updatedAt)
      if (task.startedAt) task.startedAt = new Date(task.startedAt)
      if (task.completedAt) task.completedAt = new Date(task.completedAt)
      
      // Apply filters
      if (filter.type && task.type !== filter.type) continue
      if (filter.status && task.status !== filter.status) continue
      if (filter.userId && task.data.userId !== filter.userId) continue
      if (filter.sessionId && task.data.sessionId !== filter.sessionId) continue
      if (filter.priority && task.priority !== filter.priority) continue
      if (filter.createdAfter && task.createdAt < filter.createdAfter) continue
      if (filter.createdBefore && task.createdAt > filter.createdBefore) continue
      
      tasks.push(task)
    }
    
    // Sort by priority (descending) and creation time (ascending)
    tasks.sort((a, b) => {
      if (a.priority !== b.priority) {
        return b.priority - a.priority
      }
      return a.createdAt.getTime() - b.createdAt.getTime()
    })
    
    return tasks.slice(offset, offset + limit)
  }

  // Get queue statistics
  async getQueueStats(): Promise<QueueStats> {
    const pattern = `${this.TASK_KEY_PREFIX}*`
    const keys = await this.redis.keys(pattern)
    
    if (keys.length === 0) {
      return {
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        totalProcessingTime: 0,
        averageProcessingTime: 0,
        throughput: 0,
      }
    }
    
    const taskDataList = await this.redis.mget(...keys)
    const stats: QueueStats = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      totalProcessingTime: 0,
      averageProcessingTime: 0,
      throughput: 0,
    }
    
    let totalProcessingTime = 0
    let completedTasks = 0
    
    for (const taskData of taskDataList) {
      if (!taskData) continue
      
      const task = JSON.parse(taskData) as Task
      
      switch (task.status) {
        case TaskStatus.PENDING:
        case TaskStatus.RETRY:
          stats.pending++
          break
        case TaskStatus.PROCESSING:
          stats.processing++
          break
        case TaskStatus.COMPLETED:
          stats.completed++
          completedTasks++
          if (task.startedAt && task.completedAt) {
            totalProcessingTime += task.completedAt.getTime() - task.startedAt.getTime()
          }
          break
        case TaskStatus.FAILED:
        case TaskStatus.CANCELLED:
          stats.failed++
          break
      }
    }
    
    stats.totalProcessingTime = totalProcessingTime
    stats.averageProcessingTime = completedTasks > 0 ? totalProcessingTime / completedTasks : 0
    
    // Calculate throughput (tasks per minute) for the last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    let recentCompletions = 0
    
    for (const taskData of taskDataList) {
      if (!taskData) continue
      const task = JSON.parse(taskData) as Task
      if (task.status === TaskStatus.COMPLETED && task.completedAt && new Date(task.completedAt) > oneHourAgo) {
        recentCompletions++
      }
    }
    
    stats.throughput = recentCompletions / 60 // tasks per minute
    
    return stats
  }

  // Clean up old tasks
  async cleanup(olderThanHours: number = 24): Promise<number> {
    const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)
    const pattern = `${this.TASK_KEY_PREFIX}*`
    const keys = await this.redis.keys(pattern)
    
    let cleanedCount = 0
    
    for (const key of keys) {
      const taskData = await this.redis.get(key)
      if (!taskData) continue
      
      const task = JSON.parse(taskData) as Task
      const taskDate = new Date(task.completedAt || task.updatedAt)
      
      if (taskDate < cutoffTime && (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.FAILED)) {
        await this.redis.del(key)
        cleanedCount++
      }
    }
    
    console.log(`Cleaned up ${cleanedCount} old tasks`)
    return cleanedCount
  }

  // Subscribe to task progress updates
  subscribeToProgress(taskId: string, callback: (progress: TaskProgress) => void): () => void {
    const subscriber = this.redis.duplicate()
    const channel = `${this.PROGRESS_CHANNEL_PREFIX}${taskId}`
    
    subscriber.subscribe(channel)
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const progress = JSON.parse(message) as TaskProgress
          progress.timestamp = new Date(progress.timestamp)
          callback(progress)
        } catch (error) {
          console.error('Error parsing progress message:', error)
        }
      }
    })
    
    // Return unsubscribe function
    return () => {
      subscriber.unsubscribe(channel)
      subscriber.disconnect()
    }
  }

  // Subscribe to task result updates
  subscribeToResults(taskId: string, callback: (result: TaskResult) => void): () => void {
    const subscriber = this.redis.duplicate()
    const channel = `${this.RESULT_CHANNEL_PREFIX}${taskId}`
    
    subscriber.subscribe(channel)
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const result = JSON.parse(message) as TaskResult
          callback(result)
        } catch (error) {
          console.error('Error parsing result message:', error)
        }
      }
    })
    
    // Return unsubscribe function
    return () => {
      subscriber.unsubscribe(channel)
      subscriber.disconnect()
    }
  }
}

// Singleton instance
let taskQueueService: TaskQueueService | null = null

export function getTaskQueueService(): TaskQueueService {
  if (!taskQueueService) {
    taskQueueService = new TaskQueueService()
  }
  return taskQueueService
}