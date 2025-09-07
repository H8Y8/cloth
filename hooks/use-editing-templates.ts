'use client'

import { useState, useEffect } from 'react'
import { EditingCategory } from '../services/nano-banana-api/types'

interface EditingTemplate {
  id: string
  name: string
  category: EditingCategory
  description: string
  usageCount: number
  averageScore: number
  parameters: TemplateParameter[]
  previewImage?: string
}

interface TemplateParameter {
  name: string
  type: 'string' | 'number' | 'boolean' | 'select'
  required: boolean
  defaultValue?: any
  options?: string[]
  description: string
}

interface UseEditingTemplatesOptions {
  category?: EditingCategory | null
  popular?: boolean
  highRated?: boolean
  limit?: number
}

interface UseEditingTemplatesReturn {
  templates: EditingTemplate[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export const useEditingTemplates = (
  options: UseEditingTemplatesOptions = {}
): UseEditingTemplatesReturn => {
  const [templates, setTemplates] = useState<EditingTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    category = null,
    popular = true,
    highRated = false,
    limit = 20
  } = options

  const fetchTemplates = async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (category) params.append('category', category)
      if (popular) params.append('popular', 'true')
      if (highRated) params.append('high_rated', 'true')
      params.append('limit', limit.toString())

      const response = await fetch(`/api/nano-banana?${params}`)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      if (data.success) {
        setTemplates(data.data.templates)
      } else {
        throw new Error(data.error?.message || 'Failed to fetch templates')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
      setError(errorMessage)
      console.error('Failed to fetch editing templates:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [category, popular, highRated, limit])

  return {
    templates,
    loading,
    error,
    refetch: fetchTemplates
  }
}

interface EditingConfig {
  templateId?: string
  templateParameters?: Record<string, any>
  editingInstructions?: string
  customInstructions?: string[]
  enhancementLevel: 'subtle' | 'moderate' | 'aggressive'
  preserveFaceConsistency: boolean
  optimizeLighting: boolean
  enhanceFabricTexture: boolean
  colorCorrection: boolean
  temperature: number
  topP: number
  maxTokens: number
  seed?: number
}

interface CostEstimate {
  baseCost: number
  tokenCost: number
  totalCost: number
  currency: string
  estimatedTimeMs: number
  estimatedTokens: number
  complexityScore: number
}

interface UseNanoBananaProcessingOptions {
  vtonResultId: string
  vtonTaskId: string
  sessionId: string
  priority?: 'low' | 'normal' | 'high'
  maxCost?: number
  targetQualityScore?: number
  metadata?: Record<string, any>
}

interface UseNanoBananaProcessingReturn {
  startProcessing: (config: EditingConfig) => Promise<{ taskId: string; status: string }>
  estimateCost: (config: EditingConfig) => Promise<CostEstimate>
  processing: boolean
  error: string | null
}

export const useNanoBananaProcessing = (
  options: UseNanoBananaProcessingOptions
): UseNanoBananaProcessingReturn => {
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startProcessing = async (config: EditingConfig) => {
    setProcessing(true)
    setError(null)

    try {
      const requestData = {
        vtonResultId: options.vtonResultId,
        vtonTaskId: options.vtonTaskId,
        sessionId: options.sessionId,
        priority: options.priority || 'normal',
        editingConfig: config,
        maxCost: options.maxCost || 2.0,
        targetQualityScore: options.targetQualityScore,
        metadata: options.metadata
      }

      const response = await fetch('/api/nano-banana', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        return {
          taskId: data.data.taskId,
          status: data.data.status
        }
      } else {
        throw new Error(data.error?.message || 'Failed to start processing')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
      setError(errorMessage)
      throw err
    } finally {
      setProcessing(false)
    }
  }

  const estimateCost = async (config: EditingConfig): Promise<CostEstimate> => {
    try {
      const requestData = {
        vtonResultId: options.vtonResultId,
        vtonTaskId: options.vtonTaskId,
        sessionId: options.sessionId,
        editingConfig: config,
        maxCost: options.maxCost || 2.0,
        targetQualityScore: options.targetQualityScore,
        metadata: options.metadata
      }

      const response = await fetch('/api/nano-banana', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        return {
          baseCost: data.data.costEstimate.baseCost,
          tokenCost: data.data.costEstimate.tokenCost,
          totalCost: data.data.costEstimate.totalCost,
          currency: data.data.costEstimate.currency,
          estimatedTimeMs: data.data.processingEstimate.estimatedTimeMs,
          estimatedTokens: data.data.processingEstimate.estimatedTokens,
          complexityScore: data.data.processingEstimate.complexityScore
        }
      } else {
        throw new Error(data.error?.message || 'Failed to estimate cost')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
      setError(errorMessage)
      throw err
    }
  }

  return {
    startProcessing,
    estimateCost,
    processing,
    error
  }
}