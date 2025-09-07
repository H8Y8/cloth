'use client'

import { useState } from 'react'
import { 
  ArrowDownTrayIcon, 
  ShareIcon, 
  ArrowPathIcon,
  StarIcon,
  SparklesIcon,
  WrenchScrewdriverIcon
} from '@heroicons/react/24/outline'
import { Button } from '../ui/button'
import { cn } from '../../lib/utils'

interface ResultDisplayProps {
  session: any
  onStartOver: () => void
  className?: string
}

export function ResultDisplay({ session, onStartOver, className }: ResultDisplayProps) {
  const [activeTab, setActiveTab] = useState<'result' | 'comparison'>('result')
  const [isDownloading, setIsDownloading] = useState(false)
  const [rating, setRating] = useState<number | null>(null)
  const [showRefinement, setShowRefinement] = useState(false)
  const [isRefining, setIsRefining] = useState(false)
  const [refinedResult, setRefinedResult] = useState<any>(null)
  
  // Common refinement prompts
  const refinementPrompts = [
    {
      id: 'zoom_out',
      label: '顯示全身',
      prompt: 'Zoom out to include the whole body; keep background unchanged.',
      icon: '👤'
    },
    {
      id: 'restore_face',
      label: '修復面部細節',
      prompt: 'Restore the original face exactly; fix finger/hem intersections.',
      icon: '😊'
    },
    {
      id: 'fix_pattern',
      label: '修復圖案細節',
      prompt: 'Preserve garment logo/pattern scale; add natural contact shadows along collar/sleeves.',
      icon: '👕'
    }
  ]

  // Get result data from session (with fallback to mock data)
  const result = session?.result || {
    description: 'Processing completed but no result available',
    processingTime: 3200,
    advice: 'Please try again with different images'
  }
  
  // Debug logging
  console.log('ResultDisplay - session:', session)
  console.log('ResultDisplay - result:', result)
  console.log('ResultDisplay - result.generatedImageUrl:', result.generatedImageUrl)
  
  const mockResult = {
    resultImageUrl: '/api/placeholder/result.jpg',
    processingTime: result.processingTime || 3200,
    qualityScore: 0.92,
    confidence: 0.88
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    
    try {
      if (result.generatedImageUrl) {
        // Download the actual generated image
        const link = document.createElement('a')
        
        if (result.generatedImageUrl.startsWith('data:')) {
          // If it's a data URL, download directly
          link.href = result.generatedImageUrl
          link.download = `vton-result-${Date.now()}.png`
        } else {
          // If it's a regular URL, fetch and download
          const response = await fetch(result.generatedImageUrl)
          const blob = await response.blob()
          const url = URL.createObjectURL(blob)
          link.href = url
          link.download = `vton-result-${Date.now()}.png`
        }
        
        link.click()
        
        // Clean up object URL if created
        if (!result.generatedImageUrl.startsWith('data:')) {
          setTimeout(() => URL.revokeObjectURL(link.href), 1000)
        }
      } else {
        // Fallback to mock result if no generated image
        const link = document.createElement('a')
        link.href = mockResult.resultImageUrl
        link.download = `vton-result-${Date.now()}.jpg`
        link.click()
      }
    } catch (error) {
      console.error('Download failed:', error)
    }
    
    setIsDownloading(false)
  }

  const handleShare = async () => {
    if (navigator.share && navigator.canShare) {
      try {
        await navigator.share({
          title: 'My Virtual Try-On Result',
          text: 'Check out my virtual try-on result from VTON AI!',
          url: window.location.href
        })
      } catch (error) {
        console.error('Share failed:', error)
      }
    } else {
      // Fallback to clipboard
      navigator.clipboard.writeText(window.location.href)
      // Could show toast notification here
    }
  }

  const handleRating = (stars: number) => {
    setRating(stars)
    // In production, send rating to analytics
  }

  const handleRefinement = async (refinementPrompt: string) => {
    if (!result.generatedImageUrl || !session?.personImage || !session?.productImage) {
      console.error('Missing required data for refinement')
      return
    }

    setIsRefining(true)

    try {
      const formData = new FormData()
      formData.append('originalResult', result.generatedImageUrl)
      formData.append('refinementPrompt', refinementPrompt)

      const response = await fetch('/api/refine-tryon', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        throw new Error(`Refinement failed: ${response.status}`)
      }

      const data = await response.json()
      setRefinedResult(data.result)

      // Update the main result with the refined version
      if (session && data.result.generatedImageUrl) {
        session.result = {
          ...session.result,
          generatedImageUrl: data.result.generatedImageUrl,
          description: data.result.description
        }
      }

    } catch (error) {
      console.error('Refinement failed:', error)
      // Could show error toast here
    } finally {
      setIsRefining(false)
    }
  }

  return (
    <div className={cn('max-w-4xl mx-auto', className)}>
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full mb-4">
          <SparklesIcon className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          您的虛擬試穿完成！
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('result')}
            className={cn(
              'px-6 py-2 rounded-md text-sm font-medium transition-all',
              activeTab === 'result'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
結果
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={cn(
              'px-6 py-2 rounded-md text-sm font-medium transition-all',
              activeTab === 'comparison'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
對比
          </button>
        </div>
      </div>

      {/* Content */}
      {activeTab === 'result' && (
        <div className="space-y-8">
          {/* Main Result */}
          <div className="relative mx-auto max-w-md">
            <div className="aspect-[3/4] bg-gray-100 rounded-2xl overflow-hidden shadow-2xl">
              {/* Show generated image if available, otherwise show analysis */}
              {result.generatedImageUrl ? (
                <img
                  src={result.generatedImageUrl}
                  alt="虛擬試穿結果"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    console.error('Image failed to load:', result.generatedImageUrl)
                    e.currentTarget.style.display = 'none'
                  }}
                  onLoad={() => {
                    console.log('Image loaded successfully:', result.generatedImageUrl)
                  }}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-100 via-white to-purple-100 flex items-center justify-center">
                  <div className="text-center p-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-4 mx-auto flex items-center justify-center">
                      <SparklesIcon className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">AI 時尚分析</h3>
                    <div className="text-sm text-gray-700 leading-relaxed max-h-40 overflow-y-auto">
                      {result.description || result.advice || 'AI 分析成功完成'}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={handleDownload}
              loading={isDownloading}
              className="flex items-center gap-2"
            >
              <div className="flex items-center gap-2">
                <ArrowDownTrayIcon className="w-5 h-5" />
                下載結果
              </div>
            </Button>
            
            <Button
              size="lg"
              variant="tertiary"
              onClick={handleShare}
              className="flex items-center gap-2"
            >
              <div className="flex items-center gap-2">
                <ShareIcon className="w-5 h-5" />
                分享
              </div>
            </Button>
            
            <Button
              size="lg"
              variant="secondary"
              onClick={onStartOver}
              className="flex items-center gap-2"
            >
              <div className="flex items-center gap-2">
                <ArrowPathIcon className="w-5 h-5" />
                再試一次
              </div>
            </Button>
          </div>
          
        </div>
      )}

      {activeTab === 'comparison' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Original Photo */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900 text-center">原始照片</h3>
              <div className="aspect-[3/4] bg-gray-100 rounded-xl overflow-hidden">
                {session?.personImage?.preview ? (
                  <img
                    src={session.personImage.preview}
                    alt="Original photo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
原始照片
                  </div>
                )}
              </div>
            </div>

            {/* Clothing Item */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900 text-center">服裝</h3>
              <div className="aspect-[3/4] bg-gray-100 rounded-xl overflow-hidden">
                {session?.productImage?.preview ? (
                  <img
                    src={session.productImage.preview}
                    alt="Clothing item"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
服裝單品
                  </div>
                )}
              </div>
            </div>

            {/* Result */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900 text-center">虛擬試穿</h3>
              <div className="aspect-[3/4] bg-gray-100 rounded-xl overflow-hidden">
                {result.generatedImageUrl ? (
                  <img
                    src={result.generatedImageUrl}
                    alt="Virtual try-on result"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
                    <div className="text-center">
                      <SparklesIcon className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                      <div className="text-xs text-gray-700 leading-relaxed max-h-32 overflow-y-auto">
                        {result.description || result.advice || 'AI 時尚分析可用'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}


    </div>
  )
}