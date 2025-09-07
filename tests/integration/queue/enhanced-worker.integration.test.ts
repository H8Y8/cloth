import { beforeAll, describe, expect, it, afterAll, beforeEach } from '@jest/globals'
import { getTaskQueueService } from '../../../lib/queue/task-queue.service'
import { EnhancedTaskWorker } from '../../../lib/queue/enhanced-task-worker'
import { BatchProcessor, VTONBatchHandler, WatermarkBatchHandler } from '../../../lib/queue/batch-processor'
import { checkRedisHealth } from '../../../lib/queue/redis.client'
import { TaskType, TaskPriority, TaskStatus, Task } from '../../../lib/queue/types'

// Enhanced Worker Integration tests - requires Redis to be running
describe('Enhanced Task Worker Integration', () => {
  const taskQueue = getTaskQueueService()
  let redisHealthy = false
  let worker: EnhancedTaskWorker
  let batchProcessor: BatchProcessor

  beforeAll(async () => {
    // Check if Redis is available for integration tests
    redisHealthy = await checkRedisHealth()
    
    if (!redisHealthy) {
      console.warn('Redis not available - skipping enhanced worker integration tests')
      return
    }

    // Clean up any existing data
    await taskQueue.cleanup(0)
  })

  afterAll(async () => {
    if (redisHealthy) {
      if (worker) {
        await worker.stop()
      }
      if (batchProcessor) {
        await batchProcessor.stop()
      }
      // Clean up test tasks
      await taskQueue.cleanup(0)
    }
  })

  beforeEach(() => {
    if (redisHealthy) {
      // Create fresh instances for each test
      worker = new EnhancedTaskWorker('test-worker', {
        maxConcurrentTasks: 3,
        enableCircuitBreaker: true,
        circuitBreakerThreshold: 2,
        circuitBreakerTimeout: 1000,
        retryStrategy: {
          maxRetries: 2,
          initialDelay: 100,
          maxDelay: 1000,
          exponentialBase: 2,
          jitterEnabled: false
        },
        healthCheckInterval: 0, // Disable for tests
        metricsEnabled: true,
        gracefulShutdownTimeout: 5000
      })

      batchProcessor = new BatchProcessor({
        maxBatchSize: 3,
        maxWaitTimeMs: 1000,
        batchTimeoutMs: 5000,
        enableDynamicSizing: false,
        priorityBatching: true
      })
    }
  })

  describe('Enhanced Worker Features', () => {
    it.skipIf(!redisHealthy)('should process tasks concurrently', async () => {
      // Create test handler that tracks execution
      const executionLog: string[] = []
      const testHandler = {
        async handle(task: Task) {
          executionLog.push(`start-${task.id}`)
          await new Promise(resolve => setTimeout(resolve, 200))
          executionLog.push(`end-${task.id}`)
          return { taskId: task.id, processed: true }
        }
      }

      worker.registerHandler(TaskType.CONTENT_MODERATION, testHandler)

      // Add multiple tasks
      const taskIds = await Promise.all([
        taskQueue.addTask(TaskType.CONTENT_MODERATION, {
          userId: 'user1',
          sessionId: 'session1',
          requestId: 'req1',
          priority: TaskPriority.NORMAL,
          maxRetries: 1,
          timeout: 5000,
          fileId: 'file1',
          fileType: 'person_photo',
          skipCache: false
        }),
        taskQueue.addTask(TaskType.CONTENT_MODERATION, {
          userId: 'user1',
          sessionId: 'session1',
          requestId: 'req2',
          priority: TaskPriority.NORMAL,
          maxRetries: 1,
          timeout: 5000,
          fileId: 'file2',
          fileType: 'person_photo',
          skipCache: false
        }),
        taskQueue.addTask(TaskType.CONTENT_MODERATION, {
          userId: 'user1',
          sessionId: 'session1',
          requestId: 'req3',
          priority: TaskPriority.NORMAL,
          maxRetries: 1,
          timeout: 5000,
          fileId: 'file3',
          fileType: 'person_photo',
          skipCache: false
        })
      ])

      // Start worker and wait for processing
      const workerPromise = worker.start()
      
      // Wait for tasks to complete
      await new Promise(resolve => setTimeout(resolve, 1000))
      await worker.stop()

      // Check that tasks were processed
      const completedTasks = await Promise.all(
        taskIds.map(id => taskQueue.getTask(id))
      )

      completedTasks.forEach(task => {
        expect(task?.status).toBe(TaskStatus.COMPLETED)
      })

      // Check metrics
      const metrics = worker.getMetrics()
      expect(metrics.tasksProcessed).toBe(3)
      expect(metrics.tasksSuccessful).toBe(3)
      expect(metrics.tasksFailed).toBe(0)
    }, 10000)

    it.skipIf(!redisHealthy)('should handle circuit breaker correctly', async () => {
      let failureCount = 0
      const failingHandler = {
        async handle(task: Task) {
          failureCount++
          if (failureCount <= 2) {
            throw new Error(`Simulated failure ${failureCount}`)
          }
          return { taskId: task.id, processed: true }
        }
      }

      worker.registerHandler(TaskType.CONTENT_MODERATION, failingHandler)

      // Add tasks that will trigger circuit breaker
      const taskIds = await Promise.all([
        taskQueue.addTask(TaskType.CONTENT_MODERATION, {
          userId: 'user1',
          sessionId: 'session1',
          requestId: 'req1',
          priority: TaskPriority.NORMAL,
          maxRetries: 0, // No retries to trigger circuit breaker quickly
          timeout: 5000,
          fileId: 'file1',
          fileType: 'person_photo',
          skipCache: false
        }),
        taskQueue.addTask(TaskType.CONTENT_MODERATION, {
          userId: 'user1',
          sessionId: 'session1',
          requestId: 'req2',
          priority: TaskPriority.NORMAL,
          maxRetries: 0,
          timeout: 5000,
          fileId: 'file2',
          fileType: 'person_photo',
          skipCache: false
        }),
        taskQueue.addTask(TaskType.CONTENT_MODERATION, {
          userId: 'user1',
          sessionId: 'session1',
          requestId: 'req3',
          priority: TaskPriority.NORMAL,
          maxRetries: 0,
          timeout: 5000,
          fileId: 'file3',
          fileType: 'person_photo',
          skipCache: false
        })
      ])

      // Start worker
      const workerPromise = worker.start()
      
      // Wait for processing
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Check circuit breaker metrics
      const metrics = worker.getMetrics()
      expect(metrics.circuitBreakerTrips).toBeGreaterThan(0)
      
      // Third task should be skipped due to circuit breaker
      const thirdTask = await taskQueue.getTask(taskIds[2])
      expect(thirdTask?.status).toBe(TaskStatus.FAILED)
      expect(thirdTask?.error).toContain('Circuit breaker is open')

      await worker.stop()
    }, 10000)

    it.skipIf(!redisHealthy)('should retry failed tasks with exponential backoff', async () => {
      let attemptCount = 0
      const retryHandler = {
        async handle(task: Task) {
          attemptCount++
          if (attemptCount < 3) {
            throw new Error(`Attempt ${attemptCount} failed`)
          }
          return { taskId: task.id, processed: true, attempts: attemptCount }
        }
      }

      worker.registerHandler(TaskType.CONTENT_MODERATION, retryHandler)

      const taskId = await taskQueue.addTask(TaskType.CONTENT_MODERATION, {
        userId: 'user1',
        sessionId: 'session1',
        requestId: 'req1',
        priority: TaskPriority.NORMAL,
        maxRetries: 2,
        timeout: 10000,
        fileId: 'file1',
        fileType: 'person_photo',
        skipCache: false
      })

      // Start worker
      const workerPromise = worker.start()
      
      // Wait for processing with retries
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      const completedTask = await taskQueue.getTask(taskId)
      expect(completedTask?.status).toBe(TaskStatus.COMPLETED)
      expect(completedTask?.result?.attempts).toBe(3)
      
      // Check retry metrics
      const metrics = worker.getMetrics()
      expect(metrics.retryAttempts).toBe(2)

      await worker.stop()
    }, 10000)
  })

  describe('Batch Processing', () => {
    it.skipIf(!redisHealthy)('should process VTON tasks in batches', async () => {
      const vtonHandler = new VTONBatchHandler()
      batchProcessor.registerBatchHandler(TaskType.VTON_PROCESSING, vtonHandler)

      await batchProcessor.start()

      // Add multiple VTON tasks
      const taskIds = []
      for (let i = 0; i < 5; i++) {
        const taskId = await taskQueue.addTask(TaskType.VTON_PROCESSING, {
          userId: `user${i}`,
          sessionId: 'batch-session',
          requestId: `req${i}`,
          priority: TaskPriority.NORMAL,
          maxRetries: 1,
          timeout: 30000,
          personPhotoId: `person${i}`,
          productImageId: `product${i}`,
          preprocessedDataId: `preprocessed${i}`,
          model: 'OutfitAnyone',
          parameters: { style: 'casual' }
        })
        taskIds.push(taskId)

        const task = await taskQueue.getTask(taskId)
        if (task) {
          const batched = await batchProcessor.addTaskToBatch(task)
          expect(batched).toBe(true)
        }
      }

      // Wait for batch processing
      await new Promise(resolve => setTimeout(resolve, 3000))

      // Check that tasks were processed in batches
      const completedTasks = await Promise.all(
        taskIds.map(id => taskQueue.getTask(id))
      )

      completedTasks.forEach(task => {
        expect(task?.status).toBe(TaskStatus.COMPLETED)
        expect(task?.result?.batchProcessed).toBe(true)
      })

      const metrics = batchProcessor.getMetrics()
      expect(metrics.batchesProcessed).toBeGreaterThan(0)
      expect(metrics.tasksProcessedInBatches).toBe(5)

      await batchProcessor.stop()
    }, 10000)

    it.skipIf(!redisHealthy)('should process watermark tasks in batches', async () => {
      const watermarkHandler = new WatermarkBatchHandler()
      batchProcessor.registerBatchHandler(TaskType.WATERMARK_PROCESSING, watermarkHandler)

      await batchProcessor.start()

      // Add watermark tasks
      const taskIds = []
      for (let i = 0; i < 4; i++) {
        const taskId = await taskQueue.addTask(TaskType.WATERMARK_PROCESSING, {
          userId: `user${i}`,
          sessionId: 'watermark-session',
          requestId: `req${i}`,
          priority: TaskPriority.NORMAL,
          maxRetries: 1,
          timeout: 10000,
          imageId: `image${i}`,
          watermarkType: 'visible',
          parameters: { text: `Watermark ${i}` }
        })
        taskIds.push(taskId)

        const task = await taskQueue.getTask(taskId)
        if (task) {
          const batched = await batchProcessor.addTaskToBatch(task)
          expect(batched).toBe(true)
        }
      }

      // Wait for batch processing
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Check results
      const completedTasks = await Promise.all(
        taskIds.map(id => taskQueue.getTask(id))
      )

      completedTasks.forEach((task, index) => {
        expect(task?.status).toBe(TaskStatus.COMPLETED)
        expect(task?.result?.batchProcessed).toBe(true)
        expect(task?.result?.watermarkType).toBe('visible')
      })

      await batchProcessor.stop()
    }, 10000)

    it.skipIf(!redisHealthy)('should handle batch timeouts correctly', async () => {
      const slowHandler = new VTONBatchHandler()
      batchProcessor = new BatchProcessor({
        maxBatchSize: 5,
        maxWaitTimeMs: 500, // Short wait time
        batchTimeoutMs: 1000,
        enableDynamicSizing: false,
        priorityBatching: false
      })
      
      batchProcessor.registerBatchHandler(TaskType.VTON_PROCESSING, slowHandler)
      await batchProcessor.start()

      // Add only 2 tasks (less than maxBatchSize)
      const taskIds = []
      for (let i = 0; i < 2; i++) {
        const taskId = await taskQueue.addTask(TaskType.VTON_PROCESSING, {
          userId: `user${i}`,
          sessionId: 'timeout-session',
          requestId: `req${i}`,
          priority: TaskPriority.NORMAL,
          maxRetries: 1,
          timeout: 5000,
          personPhotoId: `person${i}`,
          productImageId: `product${i}`,
          preprocessedDataId: `preprocessed${i}`,
          model: 'OutfitAnyone',
          parameters: {}
        })
        taskIds.push(taskId)

        const task = await taskQueue.getTask(taskId)
        if (task) {
          await batchProcessor.addTaskToBatch(task)
        }
      }

      // Wait for timeout processing
      await new Promise(resolve => setTimeout(resolve, 1500))

      // Tasks should be processed despite not reaching maxBatchSize
      const completedTasks = await Promise.all(
        taskIds.map(id => taskQueue.getTask(id))
      )

      completedTasks.forEach(task => {
        expect(task?.status).toBe(TaskStatus.COMPLETED)
      })

      await batchProcessor.stop()
    }, 10000)
  })

  describe('Worker and Batch Integration', () => {
    it.skipIf(!redisHealthy)('should coordinate between worker and batch processor', async () => {
      // Setup handlers
      const vtonHandler = new VTONBatchHandler()
      batchProcessor.registerBatchHandler(TaskType.VTON_PROCESSING, vtonHandler)

      const regularHandler = {
        async handle(task: Task) {
          return { taskId: task.id, processedBy: 'regular-worker' }
        }
      }
      worker.registerHandler(TaskType.CONTENT_MODERATION, regularHandler)

      // Start both systems
      await batchProcessor.start()
      const workerPromise = worker.start()

      // Add mixed task types
      const vtonTaskId = await taskQueue.addTask(TaskType.VTON_PROCESSING, {
        userId: 'user1',
        sessionId: 'mixed-session',
        requestId: 'vton-req',
        priority: TaskPriority.NORMAL,
        maxRetries: 1,
        timeout: 10000,
        personPhotoId: 'person1',
        productImageId: 'product1',
        preprocessedDataId: 'preprocessed1',
        model: 'OutfitAnyone',
        parameters: {}
      })

      const moderationTaskId = await taskQueue.addTask(TaskType.CONTENT_MODERATION, {
        userId: 'user1',
        sessionId: 'mixed-session',
        requestId: 'mod-req',
        priority: TaskPriority.NORMAL,
        maxRetries: 1,
        timeout: 5000,
        fileId: 'file1',
        fileType: 'person_photo',
        skipCache: false
      })

      // Add VTON task to batch
      const vtonTask = await taskQueue.getTask(vtonTaskId)
      if (vtonTask) {
        await batchProcessor.addTaskToBatch(vtonTask)
      }

      // Wait for processing
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Check results
      const vtonResult = await taskQueue.getTask(vtonTaskId)
      const moderationResult = await taskQueue.getTask(moderationTaskId)

      expect(vtonResult?.status).toBe(TaskStatus.COMPLETED)
      expect(vtonResult?.result?.batchProcessed).toBe(true)

      expect(moderationResult?.status).toBe(TaskStatus.COMPLETED)
      expect(moderationResult?.result?.processedBy).toBe('regular-worker')

      await worker.stop()
      await batchProcessor.stop()
    }, 10000)
  })
})