'use client'

import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  EyeIcon, 
  ArrowsRightLeftIcon, 
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  ShareIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'

interface EditingPreviewProps {
  originalImage: string
  editedImage?: string
  isProcessing: boolean
  className?: string
  onDownload?: (imageUrl: string) => void
  onShare?: (imageUrl: string) => void
}

export const EditingPreview: React.FC<EditingPreviewProps> = ({
  originalImage,
  editedImage,
  isProcessing,
  className = '',
  onDownload,
  onShare
}) => {
  const [viewMode, setViewMode] = useState<'original' | 'edited' | 'split' | 'overlay'>('original')
  const [splitPosition, setSplitPosition] = useState(50)
  const [isDragging, setIsDragging] = useState(false)
  const [showFullscreen, setShowFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const overlayOpacity = useRef(50)

  const handleSplitDrag = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const newPosition = ((e.clientX - rect.left) / rect.width) * 100
    setSplitPosition(Math.max(0, Math.min(100, newPosition)))
  }

  const handleSplitStart = () => {
    setIsDragging(true)
  }

  const handleSplitEnd = () => {
    setIsDragging(false)
  }

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleSplitDrag as any)
      document.addEventListener('mouseup', handleSplitEnd)
      return () => {
        document.removeEventListener('mousemove', handleSplitDrag as any)
        document.removeEventListener('mouseup', handleSplitEnd)
      }
    }
  }, [isDragging])

  const ViewModeButton: React.FC<{
    mode: typeof viewMode
    icon: React.ComponentType<{ className?: string }>
    label: string
    disabled?: boolean
  }> = ({ mode, icon: Icon, label, disabled }) => (
    <button
      onClick={() => !disabled && setViewMode(mode)}
      disabled={disabled}
      className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        viewMode === mode
          ? 'bg-blue-100 text-blue-700'
          : disabled
          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
          : 'bg-white text-gray-700 hover:bg-gray-50'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )

  return (
    <>
      <div className={`bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden ${className}`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <EyeIcon className="h-5 w-5 text-gray-500" />
              <h3 className="font-medium text-gray-900">預覽比較</h3>
            </div>
            <div className="flex items-center space-x-2">
              <ViewModeButton
                mode="original"
                icon={EyeIcon}
                label="原圖"
              />
              <ViewModeButton
                mode="edited"
                icon={EyeIcon}
                label="編修"
                disabled={!editedImage && !isProcessing}
              />
              <ViewModeButton
                mode="split"
                icon={ArrowsRightLeftIcon}
                label="對比"
                disabled={!editedImage && !isProcessing}
              />
              <button
                onClick={() => setShowFullscreen(true)}
                className="p-2 rounded-lg bg-white text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <MagnifyingGlassIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Preview Area */}
        <div 
          ref={containerRef}
          className="relative aspect-square bg-gray-100 overflow-hidden select-none"
          onMouseMove={viewMode === 'split' ? handleSplitDrag : undefined}
        >
          {/* Original Image */}
          <img
            src={originalImage}
            alt="Original"
            className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
              viewMode === 'original' ? 'opacity-100' : 
              viewMode === 'edited' ? 'opacity-0' :
              viewMode === 'split' ? 'opacity-100' : 'opacity-100'
            }`}
            style={{
              clipPath: viewMode === 'split' ? `inset(0 ${100 - splitPosition}% 0 0)` : undefined
            }}
          />

          {/* Edited Image or Processing Placeholder */}
          {(editedImage || isProcessing) && (
            <div 
              className={`absolute inset-0 transition-opacity duration-300 ${
                viewMode === 'original' ? 'opacity-0' : 
                viewMode === 'edited' ? 'opacity-100' :
                viewMode === 'split' ? 'opacity-100' : 'opacity-50'
              }`}
              style={{
                clipPath: viewMode === 'split' ? `inset(0 0 0 ${splitPosition}%)` : undefined
              }}
            >
              {isProcessing ? (
                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
                    <p className="text-gray-600 text-sm">AI 編修中...</p>
                    <p className="text-gray-500 text-xs mt-1">預計 2-4 秒</p>
                  </div>
                </div>
              ) : editedImage ? (
                <img
                  src={editedImage}
                  alt="Edited"
                  className="w-full h-full object-contain"
                />
              ) : null}
            </div>
          )}

          {/* Split Divider */}
          {viewMode === 'split' && (editedImage || isProcessing) && (
            <div 
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg cursor-col-resize z-10"
              style={{ left: `${splitPosition}%` }}
              onMouseDown={handleSplitStart}
            >
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
                <ArrowsRightLeftIcon className="h-4 w-4 text-gray-600" />
              </div>
            </div>
          )}

          {/* Mode Labels */}
          {viewMode === 'split' && (editedImage || isProcessing) && (
            <>
              <div className="absolute top-4 left-4 px-2 py-1 bg-black bg-opacity-50 text-white text-xs rounded">
                原圖
              </div>
              <div className="absolute top-4 right-4 px-2 py-1 bg-black bg-opacity-50 text-white text-xs rounded">
                {isProcessing ? '編修中' : '編修後'}
              </div>
            </>
          )}
        </div>

        {/* Controls */}
        {editedImage && (
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-600">品質提升</span>
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className={`h-2 w-6 rounded-full ${
                        i < 4 ? 'bg-green-400' : 'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-green-600">85%</span>
              </div>
              
              <div className="flex items-center space-x-2">
                {onDownload && (
                  <button
                    onClick={() => onDownload(editedImage)}
                    className="flex items-center space-x-1 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                  >
                    <ArrowDownTrayIcon className="h-4 w-4" />
                    <span>下載</span>
                  </button>
                )}
                {onShare && (
                  <button
                    onClick={() => onShare(editedImage)}
                    className="flex items-center space-x-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                  >
                    <ShareIcon className="h-4 w-4" />
                    <span>分享</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Modal */}
      <AnimatePresence>
        {showFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
            onClick={() => setShowFullscreen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-4xl max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowFullscreen(false)}
                className="absolute top-4 right-4 z-10 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-colors"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>

              <div className="relative aspect-square bg-gray-900 rounded-lg overflow-hidden">
                <img
                  src={originalImage}
                  alt="Original"
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                    viewMode === 'original' ? 'opacity-100' : 
                    viewMode === 'edited' ? 'opacity-0' :
                    'opacity-100'
                  }`}
                  style={{
                    clipPath: viewMode === 'split' ? `inset(0 ${100 - splitPosition}% 0 0)` : undefined
                  }}
                />

                {editedImage && (
                  <img
                    src={editedImage}
                    alt="Edited"
                    className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                      viewMode === 'original' ? 'opacity-0' : 
                      viewMode === 'edited' ? 'opacity-100' : 'opacity-100'
                    }`}
                    style={{
                      clipPath: viewMode === 'split' ? `inset(0 0 0 ${splitPosition}%)` : undefined
                    }}
                  />
                )}

                {viewMode === 'split' && editedImage && (
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 bg-white cursor-col-resize z-10"
                    style={{ left: `${splitPosition}%` }}
                    onMouseDown={handleSplitStart}
                  >
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
                      <ArrowsRightLeftIcon className="h-5 w-5 text-gray-600" />
                    </div>
                  </div>
                )}
              </div>

              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center space-x-2 bg-black bg-opacity-50 rounded-lg p-2">
                <ViewModeButton
                  mode="original"
                  icon={EyeIcon}
                  label="原圖"
                />
                <ViewModeButton
                  mode="edited"
                  icon={EyeIcon}
                  label="編修"
                  disabled={!editedImage}
                />
                <ViewModeButton
                  mode="split"
                  icon={ArrowsRightLeftIcon}
                  label="對比"
                  disabled={!editedImage}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}