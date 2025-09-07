import { NextRequest } from 'next/server'
import {
  withAuth,
  withCors,
  withErrorHandler,
  compose,
  createErrorResponse,
  AuthenticatedRequest,
} from '../../../../../lib/api/middleware'
import { repositories } from '../../../../../lib/repositories'

interface RouteContext {
  params: { jobId: string }
}

// GET /api/jobs/[jobId]/status - Server-Sent Events for real-time job status
const getJobStatusStream = compose(
  withErrorHandler(),
  withCors(),
  withAuth()
)(async (req: AuthenticatedRequest, { params }: RouteContext) => {
  const { jobId } = params

  try {
    // Find job and verify ownership
    const job = await repositories.jobs.findById(jobId)
    
    if (!job) {
      return createErrorResponse(
        'JOB_NOT_FOUND',
        'Job not found',
        404
      )
    }

    if (job.userId !== req.user!.id) {
      return createErrorResponse(
        'FORBIDDEN',
        'Access denied',
        403
      )
    }

    // Create SSE response
    const encoder = new TextEncoder()
    
    let intervalId: NodeJS.Timeout
    let timeoutId: NodeJS.Timeout
    
    const customReadable = new ReadableStream({
      start(controller) {
        // Send initial job status
        const sendJobStatus = async () => {
          try {
            const currentJob = await repositories.jobs.findWithDetails(jobId)
            
            if (!currentJob) {
              controller.close()
              return
            }

            // Calculate progress
            const stepOrder = [
              'UPLOAD', 'VALIDATION', 'CONTENT_MODERATION', 'PREPROCESSING',
              'PERSON_SEGMENTATION', 'PRODUCT_SEGMENTATION', 'POSE_DETECTION',
              'VTON_PROCESSING', 'POSTPROCESSING', 'BEAUTIFYING', 'WATERMARKING', 'FINALIZATION'
            ]
            
            const latestLog = currentJob.processingLogs?.[currentJob.processingLogs.length - 1]
            const currentStep = latestLog?.step || 'QUEUED'
            const currentStepIndex = stepOrder.indexOf(currentStep)
            const progress = currentStepIndex >= 0 
              ? Math.round((currentStepIndex / (stepOrder.length - 1)) * 100)
              : 0

            // Calculate estimated time remaining
            let estimatedTimeRemaining: number | undefined
            if (currentJob.status === 'QUEUED') {
              const queueStats = await repositories.jobs.getQueueStats()
              estimatedTimeRemaining = queueStats.avgWaitTime + 8000
            } else if (currentJob.processingStartedAt && !currentJob.processingCompletedAt) {
              const elapsed = Date.now() - currentJob.processingStartedAt.getTime()
              estimatedTimeRemaining = Math.max(0, 8000 - elapsed)
            }

            const statusData = {
              jobId: currentJob.id,
              status: currentJob.status,
              progress,
              currentStep,
              estimatedTimeRemaining,
              errorMessage: currentJob.errorMessage,
              errorCode: currentJob.errorCode,
              finalResultUrls: currentJob.finalResultUrls,
              intermediateResultUrl: currentJob.intermediateResultUrl,
              updatedAt: currentJob.updatedAt.toISOString(),
            }

            const data = `data: ${JSON.stringify(statusData)}\n\n`
            controller.enqueue(encoder.encode(data))

            // Close connection if job is completed or failed
            if (currentJob.status === 'COMPLETED' || currentJob.status === 'FAILED') {
              setTimeout(() => {
                controller.close()
              }, 1000) // Give client time to process final update
              return
            }
          } catch (error) {
            console.error('Error sending job status:', error)
            const errorData = {
              error: 'Failed to get job status',
              timestamp: new Date().toISOString(),
            }
            const data = `data: ${JSON.stringify(errorData)}\n\n`
            controller.enqueue(encoder.encode(data))
          }
        }

        // Send initial status
        sendJobStatus()

        // Set up polling for status updates
        intervalId = setInterval(sendJobStatus, 2000) // Poll every 2 seconds

        // Cleanup function
        const cleanup = () => {
          clearInterval(intervalId)
          controller.close()
        }

        // Set timeout to prevent long-running connections
        timeoutId = setTimeout(cleanup, 5 * 60 * 1000) // 5 minutes max

        // Cleanup will be handled by cancel() method
      },

      cancel() {
        // Called when client disconnects
        if (timeoutId) clearTimeout(timeoutId)
        if (intervalId) clearInterval(intervalId)
      }
    })

    return new Response(customReadable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control',
      },
    })
  } catch (error) {
    console.error('SSE setup failed:', error)
    return createErrorResponse(
      'SSE_SETUP_FAILED',
      'Failed to establish status stream',
      500
    )
  }
})

export { getJobStatusStream as GET }