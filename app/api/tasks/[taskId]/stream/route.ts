import { NextRequest } from 'next/server'
import { getTaskQueueService } from '../../../../../lib/queue/task-queue.service'
import { TaskProgress, TaskResult } from '../../../../../lib/queue/types'

// GET /api/tasks/[taskId]/stream - Server-Sent Events for real-time task updates
export async function GET(
  request: NextRequest,
  { params }: { params: { taskId: string } }
): Promise<Response> {
  const { taskId } = params

  if (!taskId) {
    return new Response('Task ID is required', { status: 400 })
  }

  // Create a ReadableStream for SSE
  const stream = new ReadableStream({
    start(controller) {
      // Set up SSE headers
      const encoder = new TextEncoder()
      
      const sendEvent = (event: string, data: any) => {
        const formatted = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
        controller.enqueue(encoder.encode(formatted))
      }
      
      // Send initial connection event
      sendEvent('connected', { taskId, timestamp: new Date().toISOString() })
      
      const taskQueue = getTaskQueueService()
      
      // Subscribe to progress updates
      const unsubscribeProgress = taskQueue.subscribeToProgress(taskId, (progress: TaskProgress) => {
        sendEvent('progress', progress)
      })
      
      // Subscribe to result updates
      const unsubscribeResults = taskQueue.subscribeToResults(taskId, (result: TaskResult) => {
        sendEvent('result', result)
        
        // Close connection after final result
        if (result.status === 'completed' || result.status === 'failed' || result.status === 'cancelled') {
          sendEvent('close', { reason: 'task_finished' })
          controller.close()
        }
      })
      
      // Send initial task status
      taskQueue.getTask(taskId).then(task => {
        if (task) {
          sendEvent('status', {
            taskId: task.id,
            status: task.status,
            progress: task.progress,
            type: task.type,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt,
          })
          
          // If task is already completed, close the connection
          if (task.status === 'completed' || task.status === 'failed' || task.status === 'cancelled') {
            setTimeout(() => {
              sendEvent('close', { reason: 'task_already_finished' })
              controller.close()
            }, 1000)
          }
        } else {
          sendEvent('error', { error: 'Task not found' })
          controller.close()
        }
      }).catch(error => {
        sendEvent('error', { error: error.message })
        controller.close()
      })
      
      // Handle client disconnect
      request.signal.addEventListener('abort', () => {
        unsubscribeProgress()
        unsubscribeResults()
        controller.close()
      })
      
      // Keep-alive ping every 30 seconds
      const keepAlive = setInterval(() => {
        sendEvent('ping', { timestamp: new Date().toISOString() })
      }, 30000)
      
      // Clean up on close
      const cleanup = () => {
        clearInterval(keepAlive)
        unsubscribeProgress()
        unsubscribeResults()
      }
      
      // Set up cleanup for when the stream is cancelled
      return cleanup
    },
    
    cancel() {
      // Stream was cancelled by client
      console.log(`SSE stream cancelled for task ${taskId}`)
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    },
  })
}