#!/usr/bin/env tsx

/**
 * Task Worker Startup Script
 * 
 * This script starts a task worker that processes jobs from the Redis queue.
 * It can be run as a standalone process or in a Docker container.
 * 
 * Usage:
 *   npm run worker
 *   tsx scripts/start-worker.ts
 *   tsx scripts/start-worker.ts --worker-id=worker-1 --concurrency=2
 */

import { program } from 'commander'
import { createTaskWorker } from '../lib/queue/task-worker'
import { checkRedisHealth } from '../lib/queue/redis.client'

async function startWorker(workerId?: string, concurrency: number = 1) {
  console.log('Starting VTON Task Worker...')
  console.log(`Worker ID: ${workerId || 'auto-generated'}`)
  console.log(`Concurrency: ${concurrency}`)
  
  // Check Redis connection
  const redisHealthy = await checkRedisHealth()
  if (!redisHealthy) {
    console.error('Redis is not healthy. Exiting...')
    process.exit(1)
  }
  
  console.log('Redis connection: OK')
  
  // Start multiple workers for concurrency
  const workers = []
  
  for (let i = 0; i < concurrency; i++) {
    const id = workerId ? `${workerId}-${i}` : undefined
    const worker = createTaskWorker(id)
    workers.push(worker)
    
    // Start worker (non-blocking)
    worker.start().catch(error => {
      console.error(`Worker ${id || 'unknown'} crashed:`, error)
      process.exit(1)
    })
  }
  
  console.log(`Started ${workers.length} worker(s)`)
  
  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`)
    
    // Stop all workers
    const stopPromises = workers.map(worker => worker.stop())
    await Promise.all(stopPromises)
    
    console.log('All workers stopped. Goodbye!')
    process.exit(0)
  }
  
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
  
  // Keep the process running
  console.log('Workers are running. Press Ctrl+C to stop.')
}

// CLI configuration
program
  .name('start-worker')
  .description('Start VTON task workers')
  .option('-w, --worker-id <id>', 'Worker ID prefix')
  .option('-c, --concurrency <number>', 'Number of concurrent workers', '1')
  .action(async (options) => {
    const concurrency = parseInt(options.concurrency, 10)
    if (isNaN(concurrency) || concurrency < 1 || concurrency > 10) {
      console.error('Concurrency must be a number between 1 and 10')
      process.exit(1)
    }
    
    await startWorker(options.workerId, concurrency)
  })

program.parse()