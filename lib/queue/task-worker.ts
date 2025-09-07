import { Redis } from 'ioredis'
import { getRedisClient } from './redis.client'
import { getTaskQueueService } from './task-queue.service'
import {
  Task,
  TaskType,
  TaskStatus,
  TaskData,
  UploadProcessingTaskData,
  ContentModerationTaskData,
  ImagePreprocessingTaskData,
  VTONProcessingTaskData,
  NanoBananaProcessingTaskData,
  WatermarkProcessingTaskData,
  CleanupTaskData,
} from './types'
import { ImagePreprocessingTaskHandler } from '../../services/image-preprocessing/preprocessing-task-handler'
import { VTONProcessingTaskHandler } from '../../services/vton-engine/vton-task-handler'
import { NanoBananaProcessingTaskHandler } from '../../services/nano-banana-api/nano-banana-task-handler'
import { WatermarkProcessingTaskHandler } from '../../services/watermarking/watermark-task-handler'

export interface TaskHandler {
  handle(task: Task): Promise<any>
}

export class TaskWorker {
  private redis: Redis
  private taskQueue: ReturnType<typeof getTaskQueueService>
  private readonly STREAM_KEY = 'vton:tasks'
  private readonly CONSUMER_GROUP = 'vton-workers'
  private readonly CONSUMER_NAME: string
  private running = false
  private handlers: Map<TaskType, TaskHandler> = new Map()
  
  constructor(workerId?: string) {
    this.redis = getRedisClient()
    this.taskQueue = getTaskQueueService()
    this.CONSUMER_NAME = workerId || `worker-${process.pid}-${Date.now()}`
    
    // Register cleanup handler
    process.on('SIGTERM', () => this.stop())
    process.on('SIGINT', () => this.stop())
  }

  // Register a task handler
  registerHandler(type: TaskType, handler: TaskHandler): void {
    this.handlers.set(type, handler)
    console.log(`Registered handler for task type: ${type}`)
  }

  // Start the worker
  async start(): Promise<void> {
    if (this.running) {
      return
    }
    
    this.running = true
    console.log(`Task worker ${this.CONSUMER_NAME} starting...`)
    
    // Process tasks in a loop
    while (this.running) {
      try {
        await this.processNextTask()
      } catch (error) {
        console.error('Error in worker loop:', error)
        // Wait a bit before retrying to avoid tight error loops
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    
    console.log(`Task worker ${this.CONSUMER_NAME} stopped`)
  }

  // Stop the worker
  async stop(): Promise<void> {
    console.log(`Stopping task worker ${this.CONSUMER_NAME}...`)
    this.running = false
  }

  // Process the next task from the queue
  private async processNextTask(): Promise<void> {
    try {
      // Read from stream with consumer group
      const results = await this.redis.xreadgroup(
        'GROUP',
        this.CONSUMER_GROUP,
        this.CONSUMER_NAME,
        'COUNT',
        1,
        'BLOCK',
        5000, // 5 second timeout
        'STREAMS',
        this.STREAM_KEY,
        '>'
      )
      
      if (!results || results.length === 0) {
        return // No messages, continue loop
      }
      
      const [streamName, messages] = results[0]
      
      for (const [messageId, fields] of messages) {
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
        
        // Process the task
        await this.handleTask(taskId, messageId)
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('NOGROUP')) {
        // Consumer group doesn't exist, this will be handled by TaskQueueService
        await new Promise(resolve => setTimeout(resolve, 1000))
      } else {
        console.error('Error reading from stream:', error)
      }
    }
  }

  // Handle a specific task
  private async handleTask(taskId: string, messageId: string): Promise<void> {
    let task: Task | null = null
    
    try {
      // Get task details
      task = await this.taskQueue.getTask(taskId)
      if (!task) {
        console.error(`Task ${taskId} not found`)
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        return
      }
      
      // Check if task is already processed or cancelled
      if (task.status === TaskStatus.COMPLETED || 
          task.status === TaskStatus.FAILED ||
          task.status === TaskStatus.CANCELLED) {
        console.log(`Task ${taskId} already processed with status: ${task.status}`)
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        return
      }
      
      // Check timeout
      const now = Date.now()
      const taskAge = now - task.createdAt.getTime()
      if (taskAge > task.timeout) {
        await this.taskQueue.failTask(taskId, `Task timed out after ${task.timeout}ms`)
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        return
      }
      
      // Get handler for task type
      const handler = this.handlers.get(task.type)
      if (!handler) {
        await this.taskQueue.failTask(taskId, `No handler registered for task type: ${task.type}`)
        await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
        return
      }
      
      console.log(`Processing task ${taskId} (${task.type})`)
      
      // Mark task as processing
      await this.taskQueue.updateTask(taskId, {
        status: TaskStatus.PROCESSING,
        startedAt: new Date(),
      })
      
      // Execute the task handler
      const startTime = Date.now()
      const result = await handler.handle(task)
      const processingTime = Date.now() - startTime
      
      // Mark task as completed
      await this.taskQueue.completeTask(taskId, result, {
        processingTimeMs: processingTime,
        retryCount: task.currentRetry,
        workerId: this.CONSUMER_NAME,
      })
      
      // Acknowledge the message
      await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
      
      console.log(`Task ${taskId} completed in ${processingTime}ms`)
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      console.error(`Task ${taskId} failed:`, errorMessage)
      
      if (task) {
        await this.taskQueue.failTask(taskId, errorMessage)
      }
      
      // Acknowledge the message even on failure to prevent reprocessing
      await this.redis.xack(this.STREAM_KEY, this.CONSUMER_GROUP, messageId)
    }
  }
}

// Example task handlers
export class UploadProcessingHandler implements TaskHandler {
  async handle(task: Task): Promise<any> {
    const data = task.data as UploadProcessingTaskData
    
    // Simulate upload processing
    await task.data.userId // Access to ensure type checking
    
    // Update progress
    const taskQueue = getTaskQueueService()
    await taskQueue.updateProgress(task.id, 25, 'validation', 'Validating file format')
    await new Promise(resolve => setTimeout(resolve, 500))
    
    await taskQueue.updateProgress(task.id, 50, 'processing', 'Processing file metadata')
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    await taskQueue.updateProgress(task.id, 75, 'storage', 'Storing processed file')
    await new Promise(resolve => setTimeout(resolve, 500))
    
    await taskQueue.updateProgress(task.id, 100, 'completed', 'Upload processing completed')
    
    return {
      fileId: data.fileId,
      processedUrl: `${data.fileUrl}-processed`,
      metadata: data.originalMetadata,
    }
  }
}

export class ContentModerationHandler implements TaskHandler {
  async handle(task: Task): Promise<any> {
    const data = task.data as ContentModerationTaskData
    const taskQueue = getTaskQueueService()
    
    await taskQueue.updateProgress(task.id, 33, 'nsfw_check', 'Checking for NSFW content')
    await new Promise(resolve => setTimeout(resolve, 800))
    
    await taskQueue.updateProgress(task.id, 66, 'person_detection', 'Detecting persons in image')
    await new Promise(resolve => setTimeout(resolve, 600))
    
    await taskQueue.updateProgress(task.id, 100, 'completed', 'Content moderation completed')
    
    return {
      approved: true,
      confidence: 0.95,
      flags: [],
      suggestions: [],
    }
  }
}

export class CleanupHandler implements TaskHandler {
  async handle(task: Task): Promise<any> {
    const data = task.data as CleanupTaskData
    const taskQueue = getTaskQueueService()
    
    let progress = 0
    const increment = 100 / data.targetIds.length
    
    for (const targetId of data.targetIds) {
      progress += increment
      await taskQueue.updateProgress(
        task.id,
        Math.min(progress, 100),
        'cleanup',
        `Cleaning up ${data.targetType}: ${targetId}`
      )
      
      // Simulate cleanup work
      await new Promise(resolve => setTimeout(resolve, 200))
    }
    
    return {
      cleanedUp: data.targetIds.length,
      targetType: data.targetType,
      cleanupType: data.cleanupType,
    }
  }
}

// Factory function to create a worker with default handlers
export function createTaskWorker(workerId?: string): TaskWorker {
  const worker = new TaskWorker(workerId)
  
  // Register default handlers
  worker.registerHandler(TaskType.UPLOAD_PROCESSING, new UploadProcessingHandler())
  worker.registerHandler(TaskType.CONTENT_MODERATION, new ContentModerationHandler())
  worker.registerHandler(TaskType.IMAGE_PREPROCESSING, new ImagePreprocessingTaskHandler())
  worker.registerHandler(TaskType.VTON_PROCESSING, new VTONProcessingTaskHandler())
  worker.registerHandler(TaskType.NANO_BANANA_PROCESSING, new NanoBananaProcessingTaskHandler())
  worker.registerHandler(TaskType.WATERMARK_PROCESSING, new WatermarkProcessingTaskHandler())
  worker.registerHandler(TaskType.CLEANUP, new CleanupHandler())
  
  return worker
}