'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDownIcon, SparklesIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline'
import { EditingCategory } from '../../services/nano-banana-api/types'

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

interface EditingPanelProps {
  vtonResultId: string
  vtonTaskId: string
  sessionId: string
  onStartEditing: (config: EditingConfig) => Promise<void>
  isProcessing: boolean
  className?: string
}

const categoryLabels: Record<EditingCategory, string> = {
  [EditingCategory.LIGHTING]: '光線優化',
  [EditingCategory.COLOR_CORRECTION]: '色彩校正',
  [EditingCategory.FABRIC_ENHANCEMENT]: '材質強化',
  [EditingCategory.FACE_PRESERVATION]: '面部保真',
  [EditingCategory.BACKGROUND_ADJUSTMENT]: '背景調整',
  [EditingCategory.OVERALL_ENHANCEMENT]: '整體優化',
  [EditingCategory.CUSTOM]: '自訂編修'
}

const categoryIcons: Record<EditingCategory, string> = {
  [EditingCategory.LIGHTING]: '💡',
  [EditingCategory.COLOR_CORRECTION]: '🎨',
  [EditingCategory.FABRIC_ENHANCEMENT]: '🧶',
  [EditingCategory.FACE_PRESERVATION]: '👤',
  [EditingCategory.BACKGROUND_ADJUSTMENT]: '🖼️',
  [EditingCategory.OVERALL_ENHANCEMENT]: '✨',
  [EditingCategory.CUSTOM]: '🛠️'
}

export const EditingPanel: React.FC<EditingPanelProps> = ({
  vtonResultId,
  vtonTaskId,
  sessionId,
  onStartEditing,
  isProcessing,
  className = ''
}) => {
  const [templates, setTemplates] = useState<EditingTemplate[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<EditingTemplate | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<EditingCategory | null>(null)
  const [templateParameters, setTemplateParameters] = useState<Record<string, any>>({})
  const [customInstructions, setCustomInstructions] = useState<string>('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [isTemplateMode, setIsTemplateMode] = useState(true)
  const [loading, setLoading] = useState(false)

  const [editingConfig, setEditingConfig] = useState<EditingConfig>({
    enhancementLevel: 'moderate',
    preserveFaceConsistency: true,
    optimizeLighting: true,
    enhanceFabricTexture: true,
    colorCorrection: true,
    temperature: 0.3,
    topP: 0.9,
    maxTokens: 2000
  })

  useEffect(() => {
    loadTemplates()
  }, [selectedCategory])

  const loadTemplates = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedCategory) params.append('category', selectedCategory)
      params.append('popular', 'true')
      params.append('limit', '20')

      const response = await fetch(`/api/nano-banana?${params}`)
      const data = await response.json()
      
      if (data.success) {
        setTemplates(data.data.templates)
      }
    } catch (error) {
      console.error('Failed to load templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTemplateSelect = (template: EditingTemplate) => {
    setSelectedTemplate(template)
    setSelectedCategory(template.category)
    
    const defaultParams: Record<string, any> = {}
    template.parameters.forEach(param => {
      defaultParams[param.name] = param.defaultValue
    })
    setTemplateParameters(defaultParams)
  }

  const handleParameterChange = (paramName: string, value: any) => {
    setTemplateParameters(prev => ({
      ...prev,
      [paramName]: value
    }))
  }

  const handleStartEditing = async () => {
    const config: EditingConfig = {
      ...editingConfig,
      ...(isTemplateMode && selectedTemplate ? {
        templateId: selectedTemplate.id,
        templateParameters
      } : {
        editingInstructions: customInstructions,
        customInstructions: customInstructions.split('\n').filter(line => line.trim())
      })
    }

    await onStartEditing(config)
  }

  const renderParameterInput = (param: TemplateParameter) => {
    const value = templateParameters[param.name] || param.defaultValue

    switch (param.type) {
      case 'select':
        return (
          <select
            value={value || ''}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {param.options?.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        )

      case 'boolean':
        return (
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={value || false}
              onChange={(e) => handleParameterChange(param.name, e.target.checked)}
              className="rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">啟用</span>
          </label>
        )

      case 'number':
        return (
          <input
            type="number"
            value={value || ''}
            onChange={(e) => handleParameterChange(param.name, parseFloat(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            step="0.1"
          />
        )

      default:
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        )
    }
  }

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <SparklesIcon className="h-6 w-6 text-purple-500" />
          <h2 className="text-xl font-semibold text-gray-900">語意編修</h2>
        </div>
        <p className="text-gray-600 mt-2">使用 AI 優化您的虛擬試穿結果</p>
      </div>

      {/* Mode Toggle */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setIsTemplateMode(true)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              isTemplateMode
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            範本編修
          </button>
          <button
            onClick={() => setIsTemplateMode(false)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              !isTemplateMode
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            自訂編修
          </button>
        </div>
      </div>

      {/* Template Mode */}
      <AnimatePresence>
        {isTemplateMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            {/* Category Filter */}
            <div className="p-6 border-b border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                編修類別
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                    selectedCategory === null
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  🎯 全部範本
                </button>
                {Object.values(EditingCategory).map(category => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                      selectedCategory === category
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {categoryIcons[category]} {categoryLabels[category]}
                  </button>
                ))}
              </div>
            </div>

            {/* Template Selection */}
            <div className="p-6 border-b border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                選擇範本
              </label>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-16 bg-gray-200 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateSelect(template)}
                      className={`w-full p-4 rounded-lg border text-left transition-colors ${
                        selectedTemplate?.id === template.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">
                            {categoryIcons[template.category]} {template.name}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">
                            {template.description}
                          </p>
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>評分: {template.averageScore.toFixed(1)}</span>
                            <span>使用: {template.usageCount.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                  {templates.length === 0 && !loading && (
                    <div className="text-center py-8 text-gray-500">
                      沒有找到範本
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Template Parameters */}
            {selectedTemplate && selectedTemplate.parameters.length > 0 && (
              <div className="p-6 border-b border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  範本參數
                </label>
                <div className="space-y-4">
                  {selectedTemplate.parameters.map(param => (
                    <div key={param.name}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {param.name}
                        {param.required && <span className="text-red-500 ml-1">*</span>}
                      </label>
                      <p className="text-xs text-gray-600 mb-2">{param.description}</p>
                      {renderParameterInput(param)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Mode */}
      <AnimatePresence>
        {!isTemplateMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-6 border-b border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                編修指令
              </label>
              <textarea
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="請描述您想要的編修效果，例如：&#10;- 增強光線讓皮膚看起來更自然&#10;- 調整服裝顏色以更好地搭配膚色&#10;- 改善背景讓整體效果更協調"
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
              <p className="text-xs text-gray-500 mt-2">
                每行一個指令，最多 10 個指令
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Advanced Options */}
      <div className="p-6 border-b border-gray-200">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          <AdjustmentsHorizontalIcon className="h-4 w-4" />
          <span>進階選項</span>
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 space-y-4 overflow-hidden"
            >
              {/* Enhancement Level */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  增強等級
                </label>
                <select
                  value={editingConfig.enhancementLevel}
                  onChange={(e) => setEditingConfig(prev => ({
                    ...prev,
                    enhancementLevel: e.target.value as any
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="subtle">輕微 (更快，更便宜)</option>
                  <option value="moderate">適中 (平衡效果)</option>
                  <option value="aggressive">強化 (最佳效果)</option>
                </select>
              </div>

              {/* Feature Toggles */}
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={editingConfig.preserveFaceConsistency}
                    onChange={(e) => setEditingConfig(prev => ({
                      ...prev,
                      preserveFaceConsistency: e.target.checked
                    }))}
                    className="rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">保持面部一致性</span>
                </label>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={editingConfig.optimizeLighting}
                    onChange={(e) => setEditingConfig(prev => ({
                      ...prev,
                      optimizeLighting: e.target.checked
                    }))}
                    className="rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">光線優化</span>
                </label>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={editingConfig.enhanceFabricTexture}
                    onChange={(e) => setEditingConfig(prev => ({
                      ...prev,
                      enhanceFabricTexture: e.target.checked
                    }))}
                    className="rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">材質強化</span>
                </label>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={editingConfig.colorCorrection}
                    onChange={(e) => setEditingConfig(prev => ({
                      ...prev,
                      colorCorrection: e.target.checked
                    }))}
                    className="rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">色彩校正</span>
                </label>
              </div>

              {/* Generation Parameters */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    創造性 ({editingConfig.temperature})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={editingConfig.temperature}
                    onChange={(e) => setEditingConfig(prev => ({
                      ...prev,
                      temperature: parseFloat(e.target.value)
                    }))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>保守</span>
                    <span>創新</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    精確度 ({editingConfig.topP})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={editingConfig.topP}
                    onChange={(e) => setEditingConfig(prev => ({
                      ...prev,
                      topP: parseFloat(e.target.value)
                    }))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>專注</span>
                    <span>多樣</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action Buttons */}
      <div className="p-6">
        <button
          onClick={handleStartEditing}
          disabled={isProcessing || (isTemplateMode && !selectedTemplate) || (!isTemplateMode && !customInstructions.trim())}
          className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
            isProcessing || (isTemplateMode && !selectedTemplate) || (!isTemplateMode && !customInstructions.trim())
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600'
          }`}
        >
          {isProcessing ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              <span>處理中...</span>
            </div>
          ) : (
            '開始編修'
          )}
        </button>

        <p className="text-xs text-gray-500 text-center mt-3">
          預估處理時間: 2-4 秒 | 預估費用: $0.05-0.15
        </p>
      </div>
    </div>
  )
}