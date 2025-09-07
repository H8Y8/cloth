import { beforeAll, describe, expect, it, afterAll } from '@jest/globals'
import { getTaskQueueService } from '../../../lib/queue/task-queue.service'
import { createTaskWorker } from '../../../lib/queue/task-worker'
import { checkRedisHealth } from '../../../lib/queue/redis.client'
import { TaskType, TaskPriority } from '../../../lib/queue/types'

// Integration tests - requires Redis to be running
describe('Task Queue Integration', () => {
  const taskQueue = getTaskQueueService()
  let redisHealthy = false

  beforeAll(async () => {
    // Check if Redis is available for integration tests
    redisHealthy = await checkRedisHealth()
    
    if (!redisHealthy) {
      console.warn('Redis not available - skipping integration tests')
    }
  })

  afterAll(async () => {
    if (redisHealthy) {
      // Clean up test tasks
      await taskQueue.cleanup(0) // Clean up all tasks
    }
  })

  describe('Basic Task Operations', () => {
    it.skipIf(!redisHealthy)('should add and retrieve a task', async () => {
      const taskData = {
        userId: 'test-user-123',
        sessionId: 'test-session-123',
        requestId: 'test-req-123',
        priority: TaskPriority.NORMAL,
        maxRetries: 3,
        timeout: 300000,
        fileId: 'test-file-123',
        skipCache: false,
        fileType: 'person_photo' as const,
      }

      const taskId = await taskQueue.addTask(TaskType.CONTENT_MODERATION, taskData)
      expect(taskId).toBeTruthy()

      const retrievedTask = await taskQueue.getTask(taskId)
      expect(retrievedTask).toBeTruthy()
      expect(retrievedTask!.id).toBe(taskId)
      expect(retrievedTask!.type).toBe(TaskType.CONTENT_MODERATION)
      expect(retrievedTask!.data.userId).toBe('test-user-123')
    })

    it.skipIf(!redisHealthy)('should update task progress', async () => {
      const taskData = {
        userId: 'test-user-456',
        sessionId: 'test-session-456',
        requestId: 'test-req-456',
        priority: TaskPriority.HIGH,
        maxRetries: 2,
        timeout: 180000,
        targetType: 'file' as const,
        targetIds: ['file1', 'file2'],
        cleanupType: 'soft' as const,
      }

      const taskId = await taskQueue.addTask(TaskType.CLEANUP, taskData)
      
      await taskQueue.updateProgress(taskId, 50, 'processing', 'Halfway done')
      
      const updatedTask = await taskQueue.getTask(taskId)
      expect(updatedTask!.progress).toBe(50)
      expect(updatedTask!.status).toBe('processing')
    })

    it.skipIf(!redisHealthy)('should complete a task', async () => {
      const taskData = {
        userId: 'test-user-789',
        sessionId: 'test-session-789',
        requestId: 'test-req-789',
        priority: TaskPriority.LOW,
        maxRetries: 1,
        timeout: 60000,
        fileId: 'test-file-789',
        fileUrl: 'https://example.com/test.jpg',
        fileType: 'product_image' as const,
        originalMetadata: {
          filename: 'test.jpg',
          contentType: 'image/jpeg',
          size: 100000,
        },
      }

      const taskId = await taskQueue.addTask(TaskType.UPLOAD_PROCESSING, taskData)
      
      const result = { processedUrl: 'https://example.com/processed.jpg' }
      await taskQueue.completeTask(taskId, result)
      
      const completedTask = await taskQueue.getTask(taskId)
      expect(completedTask!.status).toBe('completed')
      expect(completedTask!.progress).toBe(100)
      expect(completedTask!.result).toEqual(result)
    })
  })

  describe('Queue Statistics', () => {
    it.skipIf(!redisHealthy)('should return queue statistics', async () => {
      const stats = await taskQueue.getQueueStats()
      
      expect(stats).toHaveProperty('pending')
      expect(stats).toHaveProperty('processing')
      expect(stats).toHaveProperty('completed')
      expect(stats).toHaveProperty('failed')
      expect(stats).toHaveProperty('totalProcessingTime')
      expect(stats).toHaveProperty('averageProcessingTime')
      expect(stats).toHaveProperty('throughput')
      
      expect(typeof stats.pending).toBe('number')
      expect(typeof stats.completed).toBe('number')
    })
  })

  describe('Task Filtering', () => {
    it.skipIf(!redisHealthy)('should filter tasks by user', async () => {
      const userId = 'filter-test-user'
      
      // Add a task for this user
      await taskQueue.addTask(TaskType.CLEANUP, {
        userId,
        sessionId: 'session1',
        requestId: 'req1',
        priority: TaskPriority.NORMAL,
        maxRetries: 1,
        timeout: 60000,
        targetType: 'file' as const,
        targetIds: ['file1'],
        cleanupType: 'soft' as const,
      })

      const tasks = await taskQueue.getTasks({ userId }, 10, 0)
      expect(tasks.length).toBeGreaterThan(0)
      expect(tasks.every(task => task.data.userId === userId)).toBe(true)
    })
  })

  describe('Error Handling', () => {
    it.skipIf(!redisHealthy)('should handle task failure with retry', async () => {
      const taskData = {
        userId: 'error-test-user',
        sessionId: 'error-session',
        requestId: 'error-req',
        priority: TaskPriority.NORMAL,
        maxRetries: 2,
        timeout: 60000,
        fileId: 'error-file',
        skipCache: false,
        fileType: 'person_photo' as const,
      }

      const taskId = await taskQueue.addTask(TaskType.CONTENT_MODERATION, taskData)
      
      // Fail the task (should retry)
      await taskQueue.failTask(taskId, 'Test failure')
      
      const failedTask = await taskQueue.getTask(taskId)
      expect(failedTask!.status).toBe('retry')
      expect(failedTask!.currentRetry).toBe(1)
    })

    it.skipIf(!redisHealthy)('should handle permanent failure after max retries', async () => {
      const taskData = {
        userId: 'permanent-error-user',
        sessionId: 'permanent-error-session',
        requestId: 'permanent-error-req',
        priority: TaskPriority.NORMAL,
        maxRetries: 1,
        timeout: 60000,
        fileId: 'permanent-error-file',
        skipCache: false,
        fileType: 'person_photo' as const,
      }

      const taskId = await taskQueue.addTask(TaskType.CONTENT_MODERATION, taskData)
      
      // Fail once (will retry)
      await taskQueue.failTask(taskId, 'First failure')
      
      // Fail again (will be permanent)
      await taskQueue.failTask(taskId, 'Second failure')
      
      const permanentlyFailedTask = await taskQueue.getTask(taskId)
      expect(permanentlyFailedTask!.status).toBe('failed')
      expect(permanentlyFailedTask!.currentRetry).toBe(2)
    })
  })
})