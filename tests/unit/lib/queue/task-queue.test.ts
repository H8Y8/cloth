import { beforeEach, describe, expect, it, jest, afterEach } from '@jest/globals'
import { TaskQueueService } from '../../../../lib/queue/task-queue.service'
import { TaskType, TaskPriority, TaskStatus } from '../../../../lib/queue/types'

// Mock Redis client
jest.mock('../../../../lib/queue/redis.client', () => ({
  getRedisClient: jest.fn(),
  closeRedisConnection: jest.fn(),
  checkRedisHealth: jest.fn(),
}))

// Mock the TaskQueueService constructor to prevent Redis connection
jest.mock('../../../../lib/queue/task-queue.service', () => {
  const actual = jest.requireActual('../../../../lib/queue/task-queue.service')
  
  class MockTaskQueueService extends actual.TaskQueueService {
    constructor() {
      super()
      // Override initializeConsumerGroup to prevent Redis calls during construction
      this.initializeConsumerGroup = jest.fn().mockResolvedValue(undefined)
    }
  }
  
  return {
    ...actual,
    TaskQueueService: MockTaskQueueService,
    getTaskQueueService: jest.fn(() => new MockTaskQueueService()),
  }
})

describe('TaskQueueService', () => {
  let taskQueue: TaskQueueService
  let mockRedis: any

  beforeEach(() => {
    // Mock Redis instance
    mockRedis = {
      setex: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
      mget: jest.fn(),
      keys: jest.fn().mockResolvedValue([]),
      xadd: jest.fn().mockResolvedValue('1234567890-0'),
      xgroup: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      publish: jest.fn().mockResolvedValue(1),
      pipeline: jest.fn(() => ({
        setex: jest.fn().mockReturnThis(),
        xadd: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([['OK'], ['1234567890-0']]),
      })),
      duplicate: jest.fn(() => ({
        subscribe: jest.fn().mockResolvedValue(1),
        on: jest.fn(),
        unsubscribe: jest.fn().mockResolvedValue(1),
        disconnect: jest.fn().mockResolvedValue('OK'),
      })),
    }

    // Mock the getRedisClient function
    const { getRedisClient } = require('../../../../lib/queue/redis.client')
    ;(getRedisClient as jest.Mock).mockReturnValue(mockRedis)

    taskQueue = new TaskQueueService()
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('addTask', () => {
    it('should add a new task to the queue', async () => {
      const taskData = {
        userId: 'user123',
        sessionId: 'session123',
        requestId: 'req123',
        priority: TaskPriority.NORMAL,
        maxRetries: 3,
        timeout: 300000,
        fileId: 'file123',
        fileUrl: 'https://example.com/file.jpg',
        fileType: 'person_photo' as const,
        originalMetadata: {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
          size: 50000,
        },
      }

      const taskId = await taskQueue.addTask(TaskType.UPLOAD_PROCESSING, taskData)

      expect(taskId).toBeTruthy()
      expect(typeof taskId).toBe('string')
      expect(mockRedis.pipeline).toHaveBeenCalled()
    })

    it('should use default priority if not specified', async () => {
      const taskData = {
        userId: 'user123',
        sessionId: 'session123',
        requestId: 'req123',
        maxRetries: 3,
        timeout: 300000,
        fileId: 'file123',
        skipCache: false,
        fileType: 'person_photo' as const,
      }

      const taskId = await taskQueue.addTask(TaskType.CONTENT_MODERATION, taskData)

      expect(taskId).toBeTruthy()
      expect(mockRedis.pipeline).toHaveBeenCalled()
    })
  })

  describe('getTask', () => {
    it('should return null for non-existent task', async () => {
      mockRedis.get.mockResolvedValue(null)

      const task = await taskQueue.getTask('nonexistent')

      expect(task).toBeNull()
      expect(mockRedis.get).toHaveBeenCalledWith('vton:task:nonexistent')
    })

    it('should return task details for existing task', async () => {
      const taskData = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PENDING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 0,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify(taskData))

      const task = await taskQueue.getTask('task123')

      expect(task).toBeTruthy()
      expect(task!.id).toBe('task123')
      expect(task!.type).toBe(TaskType.UPLOAD_PROCESSING)
      expect(task!.status).toBe(TaskStatus.PENDING)
      expect(task!.createdAt).toBeInstanceOf(Date)
      expect(task!.updatedAt).toBeInstanceOf(Date)
    })
  })

  describe('updateTask', () => {
    it('should update existing task', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PENDING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 0,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
      }))

      await taskQueue.updateTask('task123', { 
        status: TaskStatus.PROCESSING, 
        progress: 50 
      })

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"status":"processing"')
      )
      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"progress":50')
      )
    })

    it('should throw error for non-existent task', async () => {
      mockRedis.get.mockResolvedValue(null)

      await expect(taskQueue.updateTask('nonexistent', { status: TaskStatus.PROCESSING }))
        .rejects.toThrow('Task nonexistent not found')
    })
  })

  describe('updateProgress', () => {
    it('should update task progress and publish progress event', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PENDING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 0,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
      }))

      await taskQueue.updateProgress('task123', 75, 'processing', 'Almost done')

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"progress":75')
      )
      expect(mockRedis.publish).toHaveBeenCalledWith(
        'vton:progress:task123',
        expect.stringContaining('"progress":75')
      )
    })
  })

  describe('completeTask', () => {
    it('should mark task as completed and publish result', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PROCESSING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 50,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
      }))

      const result = { processedUrl: 'https://example.com/processed.jpg' }
      const metrics = { processingTimeMs: 5000 }

      await taskQueue.completeTask('task123', result, metrics)

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"status":"completed"')
      )
      expect(mockRedis.publish).toHaveBeenCalledWith(
        'vton:result:task123',
        expect.stringContaining('"status":"completed"')
      )
    })
  })

  describe('failTask', () => {
    it('should retry task if retries available', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PROCESSING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 25,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
      }))

      await taskQueue.failTask('task123', 'Processing failed')

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"status":"retry"')
      )
      expect(mockRedis.xadd).toHaveBeenCalledWith(
        'vton:tasks',
        '*',
        'taskId', 'task123',
        'type', TaskType.UPLOAD_PROCESSING,
        'priority', TaskPriority.NORMAL.toString(),
        'timestamp', expect.any(String),
        'retry', 'true'
      )
    })

    it('should fail task permanently if max retries exceeded', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PROCESSING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 25,
        maxRetries: 3,
        currentRetry: 3,
        createdAt: new Date(),
        updatedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
      }))

      await taskQueue.failTask('task123', 'Processing failed')

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"status":"failed"')
      )
      expect(mockRedis.publish).toHaveBeenCalledWith(
        'vton:result:task123',
        expect.stringContaining('"status":"failed"')
      )
    })
  })

  describe('cancelTask', () => {
    it('should cancel pending task', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.PENDING,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 0,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
      }))

      const cancelled = await taskQueue.cancelTask('task123')

      expect(cancelled).toBe(true)
      expect(mockRedis.setex).toHaveBeenCalledWith(
        'vton:task:task123',
        86400,
        expect.stringContaining('"status":"cancelled"')
      )
    })

    it('should not cancel completed task', async () => {
      const existingTask = {
        id: 'task123',
        type: TaskType.UPLOAD_PROCESSING,
        status: TaskStatus.COMPLETED,
        priority: TaskPriority.NORMAL,
        data: {
          userId: 'user123',
          sessionId: 'session123',
          requestId: 'req123',
          maxRetries: 3,
          timeout: 300000,
        },
        progress: 100,
        maxRetries: 3,
        currentRetry: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
        timeout: 300000,
      }

      mockRedis.get.mockResolvedValue(JSON.stringify({
        ...existingTask,
        createdAt: existingTask.createdAt.toISOString(),
        updatedAt: existingTask.updatedAt.toISOString(),
        completedAt: existingTask.completedAt!.toISOString(),
      }))

      const cancelled = await taskQueue.cancelTask('task123')

      expect(cancelled).toBe(false)
    })
  })

  describe('getQueueStats', () => {
    it('should return correct queue statistics', async () => {
      const now = new Date()
      const tasks = [
        {
          status: TaskStatus.PENDING,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
        {
          status: TaskStatus.PROCESSING,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
        {
          status: TaskStatus.COMPLETED,
          startedAt: new Date(now.getTime() - 5000).toISOString(),
          completedAt: now.toISOString(),
          createdAt: new Date(now.getTime() - 6000).toISOString(),
          updatedAt: now.toISOString(),
        },
        {
          status: TaskStatus.FAILED,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      ]

      mockRedis.keys.mockResolvedValue(['key1', 'key2', 'key3', 'key4'])
      mockRedis.mget.mockResolvedValue(tasks.map(task => JSON.stringify(task)))

      const stats = await taskQueue.getQueueStats()

      expect(stats.pending).toBe(1)
      expect(stats.processing).toBe(1)
      expect(stats.completed).toBe(1)
      expect(stats.failed).toBe(1)
      expect(stats.totalProcessingTime).toBe(5000)
      expect(stats.averageProcessingTime).toBe(5000)
    })

    it('should return empty stats when no tasks exist', async () => {
      mockRedis.keys.mockResolvedValue([])

      const stats = await taskQueue.getQueueStats()

      expect(stats.pending).toBe(0)
      expect(stats.processing).toBe(0)
      expect(stats.completed).toBe(0)
      expect(stats.failed).toBe(0)
      expect(stats.totalProcessingTime).toBe(0)
      expect(stats.averageProcessingTime).toBe(0)
      expect(stats.throughput).toBe(0)
    })
  })
})