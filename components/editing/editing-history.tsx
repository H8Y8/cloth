'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ClockIcon, 
  ArrowUturnLeftIcon, 
  ArrowUturnRightIcon,
  TrashIcon,
  StarIcon,
  BanknotesIcon
} from '@heroicons/react/24/outline'
import { useEditingHistoryContext } from '../../hooks/use-editing-history'

interface EditingHistoryProps {
  className?: string
  onHistoryItemSelect?: (imageUrl: string, config: any) => void
}

export const EditingHistory: React.FC<EditingHistoryProps> = ({
  className = '',
  onHistoryItemSelect
}) => {
  const {
    history,
    currentIndex,
    canUndo,
    canRedo,
    undo,
    redo,
    goToHistoryItem,
    clearHistory,
    removeHistoryItem,
    getTotalCost,
    getAverageQuality
  } = useEditingHistoryContext()

  const [showConfirmClear, setShowConfirmClear] = useState(false)

  const handleUndo = () => {
    const prevItem = undo()
    if (prevItem && onHistoryItemSelect) {
      onHistoryItemSelect(prevItem.imageUrl, prevItem.config)
    }
  }

  const handleRedo = () => {
    const nextItem = redo()
    if (nextItem && onHistoryItemSelect) {
      onHistoryItemSelect(nextItem.imageUrl, nextItem.config)
    }
  }

  const handleHistoryItemClick = (index: number) => {
    const item = goToHistoryItem(index)
    if (item && onHistoryItemSelect) {
      onHistoryItemSelect(item.imageUrl, item.config)
    }
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffMins < 1) return '剛才'
    if (diffMins < 60) return `${diffMins}分鐘前`
    if (diffHours < 24) return `${diffHours}小時前`
    if (diffDays < 7) return `${diffDays}天前`
    return date.toLocaleDateString('zh-TW')
  }

  const formatCost = (cost: number) => {
    return `$${cost.toFixed(3)}`
  }

  const formatQualityScore = (score: number) => {
    return (score * 10).toFixed(1)
  }

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <ClockIcon className="h-6 w-6 text-blue-500" />
            <h2 className="text-xl font-semibold text-gray-900">編修歷史</h2>
            <span className="text-sm text-gray-500">({history.length})</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              className={`p-2 rounded-lg transition-colors ${
                canUndo 
                  ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' 
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
              title="撤銷"
            >
              <ArrowUturnLeftIcon className="h-5 w-5" />
            </button>
            
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              className={`p-2 rounded-lg transition-colors ${
                canRedo 
                  ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' 
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
              title="重做"
            >
              <ArrowUturnRightIcon className="h-5 w-5" />
            </button>

            <button
              onClick={() => setShowConfirmClear(true)}
              disabled={history.length === 0}
              className={`p-2 rounded-lg transition-colors ${
                history.length > 0
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
              title="清空歷史"
            >
              <TrashIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        {history.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
            <div className="text-center">
              <div className="font-medium text-gray-900">{history.length}</div>
              <div className="text-gray-500">編修次數</div>
            </div>
            <div className="text-center">
              <div className="font-medium text-gray-900">{formatCost(getTotalCost())}</div>
              <div className="text-gray-500">總花費</div>
            </div>
            <div className="text-center">
              <div className="font-medium text-gray-900">
                {getAverageQuality() ? formatQualityScore(getAverageQuality()!) : '--'}
              </div>
              <div className="text-gray-500">平均品質</div>
            </div>
          </div>
        )}
      </div>

      {/* History List */}
      <div className="max-h-96 overflow-y-auto">
        {history.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <ClockIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium mb-2">還沒有編修歷史</p>
            <p className="text-sm">開始編修您的圖片，歷史記錄會顯示在這裡</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {history.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                  index === currentIndex
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
                onClick={() => handleHistoryItemClick(index)}
              >
                <div className="flex items-start space-x-3">
                  {/* Thumbnail */}
                  <div className="flex-shrink-0">
                    <img
                      src={item.imageUrl}
                      alt="編修結果"
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900 truncate">
                          {item.description}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {formatTime(item.timestamp)}
                        </p>
                      </div>
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          removeHistoryItem(item.id)
                        }}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Metrics */}
                    <div className="flex items-center space-x-4 mt-3 text-xs text-gray-500">
                      <div className="flex items-center space-x-1">
                        <BanknotesIcon className="h-3 w-3" />
                        <span>{formatCost(item.cost)}</span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <ClockIcon className="h-3 w-3" />
                        <span>{(item.processingTime / 1000).toFixed(1)}s</span>
                      </div>

                      {item.qualityMetrics && (
                        <div className="flex items-center space-x-1">
                          <StarIcon className="h-3 w-3" />
                          <span>{formatQualityScore(item.qualityMetrics.overallScore)}</span>
                        </div>
                      )}
                    </div>

                    {/* Current indicator */}
                    {index === currentIndex && (
                      <div className="mt-2">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          目前版本
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Clear Confirmation Modal */}
      <AnimatePresence>
        {showConfirmClear && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowConfirmClear(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-lg p-6 max-w-sm w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <TrashIcon className="h-12 w-12 mx-auto mb-4 text-red-500" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  清空編修歷史
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  這將永久刪除所有編修歷史記錄。此操作無法撤銷。
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowConfirmClear(false)}
                    className="flex-1 py-2 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={() => {
                      clearHistory()
                      setShowConfirmClear(false)
                    }}
                    className="flex-1 py-2 px-4 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    確定刪除
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}