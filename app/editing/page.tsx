'use client'

import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { EditingPanel } from '../../components/editing/editing-panel'
import { EditingPreview } from '../../components/editing/editing-preview'
import { EditingHistory } from '../../components/editing/editing-history'
import { EditingControls } from '../../components/editing/editing-controls'
import { EditingHistoryProvider } from '../../hooks/use-editing-history'
import { useNanoBananaProcessing } from '../../hooks/use-editing-templates'
import { 
  Bars3Icon, 
  XMarkIcon, 
  ChevronLeftIcon,
  ChevronRightIcon 
} from '@heroicons/react/24/outline'

interface EditingPageProps {
  searchParams?: {
    vtonResultId?: string
    vtonTaskId?: string
    sessionId?: string
    originalImage?: string
  }
}

export default function EditingPage({ searchParams }: EditingPageProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activePanel, setActivePanel] = useState<'editing' | 'controls' | 'history'>('editing')
  const [currentImage, setCurrentImage] = useState<string | undefined>(searchParams?.originalImage)
  const [editedImage, setEditedImage] = useState<string>()
  const [advancedParameters, setAdvancedParameters] = useState<Record<string, any>>({})

  // Get parameters from URL or use defaults
  const vtonResultId = searchParams?.vtonResultId || 'demo-result-1'
  const vtonTaskId = searchParams?.vtonTaskId || 'demo-task-1'
  const sessionId = searchParams?.sessionId || 'demo-session-1'
  const originalImage = searchParams?.originalImage || '/demo-images/original.jpg'

  const {
    startProcessing,
    estimateCost,
    processing,
    error
  } = useNanoBananaProcessing({
    vtonResultId,
    vtonTaskId,
    sessionId,
    priority: 'normal',
    maxCost: 2.0
  })

  const handleStartEditing = useCallback(async (config: any) => {
    try {
      // Merge with advanced parameters
      const finalConfig = {
        ...config,
        ...advancedParameters
      }

      const result = await startProcessing(finalConfig)
      
      // Simulate processing with actual API
      // In production, you'd poll for task status or use WebSocket
      setTimeout(() => {
        setEditedImage('/demo-images/edited-result.jpg')
      }, 3000)

      console.log('Started editing with task ID:', result.taskId)
    } catch (err) {
      console.error('Failed to start editing:', err)
    }
  }, [startProcessing, advancedParameters])

  const handleParameterChange = useCallback((parameter: string, value: any) => {
    setAdvancedParameters(prev => ({
      ...prev,
      [parameter]: value
    }))
  }, [])

  const handleHistoryItemSelect = useCallback((imageUrl: string, config: any) => {
    setEditedImage(imageUrl)
    setCurrentImage(imageUrl)
  }, [])

  const handleDownload = useCallback((imageUrl: string) => {
    // Create download link
    const link = document.createElement('a')
    link.href = imageUrl
    link.download = `edited-result-${Date.now()}.jpg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [])

  const handleShare = useCallback(async (imageUrl: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: '虛擬試穿編修結果',
          text: '看看我的虛擬試穿編修效果！',
          url: imageUrl
        })
      } catch (err) {
        console.error('Failed to share:', err)
      }
    } else {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(imageUrl)
        alert('圖片連結已複製到剪貼簿')
      } catch (err) {
        console.error('Failed to copy to clipboard:', err)
      }
    }
  }, [])

  const SidebarButton: React.FC<{
    panel: typeof activePanel
    icon: React.ComponentType<{ className?: string }>
    label: string
    count?: number
  }> = ({ panel, icon: Icon, label, count }) => (
    <button
      onClick={() => setActivePanel(panel)}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
        activePanel === panel
          ? 'bg-blue-100 text-blue-700'
          : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      <Icon className="h-5 w-5 flex-shrink-0" />
      <span className="font-medium">{label}</span>
      {count !== undefined && (
        <span className="ml-auto px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded-full">
          {count}
        </span>
      )}
    </button>
  )

  return (
    <EditingHistoryProvider options={{ maxHistorySize: 20, autoSave: true }}>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                >
                  {sidebarOpen ? (
                    <XMarkIcon className="h-6 w-6" />
                  ) : (
                    <Bars3Icon className="h-6 w-6" />
                  )}
                </button>
                
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">
                    語意編修工作室
                  </h1>
                  <p className="text-sm text-gray-500">
                    使用 AI 優化您的虛擬試穿結果
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                {error && (
                  <div className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                
                <div className="text-sm text-gray-500">
                  {processing ? '處理中...' : '就緒'}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="flex h-[calc(100vh-4rem)]">
          {/* Sidebar */}
          <AnimatePresence>
            {(sidebarOpen || window.innerWidth >= 1024) && (
              <motion.aside
                initial={{ x: -320, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -320, opacity: 0 }}
                className="w-80 bg-white border-r border-gray-200 flex flex-col"
              >
                {/* Sidebar Navigation */}
                <div className="p-4 border-b border-gray-200">
                  <div className="space-y-2">
                    <SidebarButton
                      panel="editing"
                      icon={({ className }) => (
                        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      )}
                      label="編修設定"
                    />
                    <SidebarButton
                      panel="controls"
                      icon={({ className }) => (
                        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                        </svg>
                      )}
                      label="進階控制"
                    />
                    <SidebarButton
                      panel="history"
                      icon={({ className }) => (
                        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      )}
                      label="編修歷史"
                    />
                  </div>
                </div>

                {/* Sidebar Content */}
                <div className="flex-1 overflow-hidden">
                  <AnimatePresence mode="wait">
                    {activePanel === 'editing' && (
                      <motion.div
                        key="editing"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="h-full"
                      >
                        <EditingPanel
                          vtonResultId={vtonResultId}
                          vtonTaskId={vtonTaskId}
                          sessionId={sessionId}
                          onStartEditing={handleStartEditing}
                          isProcessing={processing}
                          className="h-full border-none shadow-none"
                        />
                      </motion.div>
                    )}

                    {activePanel === 'controls' && (
                      <motion.div
                        key="controls"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="h-full overflow-y-auto"
                      >
                        <EditingControls
                          onParameterChange={handleParameterChange}
                          initialValues={advancedParameters}
                          className="h-full border-none shadow-none"
                        />
                      </motion.div>
                    )}

                    {activePanel === 'history' && (
                      <motion.div
                        key="history"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="h-full"
                      >
                        <EditingHistory
                          onHistoryItemSelect={handleHistoryItemSelect}
                          className="h-full border-none shadow-none"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Main Content */}
          <main className="flex-1 flex flex-col overflow-hidden">
            {/* Preview Area */}
            <div className="flex-1 p-6">
              <EditingPreview
                originalImage={originalImage}
                editedImage={editedImage}
                isProcessing={processing}
                onDownload={handleDownload}
                onShare={handleShare}
                className="h-full"
              />
            </div>

            {/* Bottom Controls Bar (Mobile) */}
            <div className="lg:hidden bg-white border-t border-gray-200 p-4">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setActivePanel('editing')}
                  className={`flex flex-col items-center space-y-1 px-4 py-2 rounded-lg ${
                    activePanel === 'editing' ? 'text-blue-600' : 'text-gray-500'
                  }`}
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span className="text-xs">編修</span>
                </button>

                <button
                  onClick={() => setActivePanel('controls')}
                  className={`flex flex-col items-center space-y-1 px-4 py-2 rounded-lg ${
                    activePanel === 'controls' ? 'text-blue-600' : 'text-gray-500'
                  }`}
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                  </svg>
                  <span className="text-xs">控制</span>
                </button>

                <button
                  onClick={() => setActivePanel('history')}
                  className={`flex flex-col items-center space-y-1 px-4 py-2 rounded-lg ${
                    activePanel === 'history' ? 'text-blue-600' : 'text-gray-500'
                  }`}
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-xs">歷史</span>
                </button>

                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="flex flex-col items-center space-y-1 px-4 py-2 rounded-lg text-gray-500"
                >
                  {sidebarOpen ? (
                    <ChevronLeftIcon className="h-6 w-6" />
                  ) : (
                    <ChevronRightIcon className="h-6 w-6" />
                  )}
                  <span className="text-xs">面板</span>
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    </EditingHistoryProvider>
  )
}