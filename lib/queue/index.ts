// Task queue system exports
export * from './types'
export * from './redis.client'
export * from './task-queue.service'
export * from './task-worker'

// Re-export commonly used items
export {
  TaskQueueService,
  getTaskQueueService
} from './task-queue.service'

export {
  TaskWorker,
  TaskHandler,
  createTaskWorker,
  UploadProcessingHandler,
  ContentModerationHandler,
  CleanupHandler,
} from './task-worker'

export {
  getRedisClient,
  closeRedisConnection,
  checkRedisHealth,
} from './redis.client'