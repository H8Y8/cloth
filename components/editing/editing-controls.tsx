'use client'

import React, { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { 
  SwatchIcon, 
  SunIcon, 
  PhotoIcon,
  AdjustmentsHorizontalIcon,
  EyeDropperIcon,
} from '@heroicons/react/24/outline'

interface EditingControlsProps {
  onParameterChange: (parameter: string, value: any) => void
  initialValues?: Record<string, any>
  className?: string
}

interface ColorPalette {
  name: string
  colors: string[]
  description: string
}

const COLOR_PALETTES: ColorPalette[] = [
  {
    name: '暖色調',
    colors: ['#FF6B6B', '#FF8E53', '#FF6B9D', '#FFB74D', '#FF7043'],
    description: '溫暖親切的色調'
  },
  {
    name: '冷色調',
    colors: ['#4ECDC4', '#45B7D1', '#96CEB4', '#6C7CE0', '#9B59B6'],
    description: '清涼專業的色調'
  },
  {
    name: '中性色',
    colors: ['#2C3E50', '#34495E', '#7F8C8D', '#95A5A6', '#BDC3C7'],
    description: '經典耐看的色調'
  },
  {
    name: '鮮豔色',
    colors: ['#E74C3C', '#F1C40F', '#2ECC71', '#3498DB', '#9B59B6'],
    description: '活力四射的色調'
  }
]

const LIGHTING_PRESETS = [
  { name: '自然光', value: 'natural', icon: '☀️', description: '柔和自然的戶外光線' },
  { name: '攝影棚', value: 'studio', icon: '💡', description: '專業均勻的攝影棚燈光' },
  { name: '戶外', value: 'outdoor', icon: '🌅', description: '明亮的戶外環境光' },
  { name: '戲劇性', value: 'dramatic', icon: '🎭', description: '強烈對比的戲劇化光線' },
  { name: '柔和', value: 'soft', icon: '🕯️', description: '溫馨柔和的室內光線' }
]

const BACKGROUND_PRESETS = [
  { name: '保持原樣', value: 'keep', color: 'transparent', description: '維持原始背景' },
  { name: '純白', value: 'white', color: '#FFFFFF', description: '乾淨的白色背景' },
  { name: '淺灰', value: 'light-gray', color: '#F5F5F5', description: '中性的淺灰背景' },
  { name: '深灰', value: 'dark-gray', color: '#2D3748', description: '專業的深灰背景' },
  { name: '漸層', value: 'gradient', color: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)', description: '優雅的漸層背景' },
  { name: '模糊', value: 'blur', color: '#E2E8F0', description: '模糊化原始背景' }
]

export const EditingControls: React.FC<EditingControlsProps> = ({
  onParameterChange,
  initialValues = {},
  className = ''
}) => {
  const [activeTab, setActiveTab] = useState<'color' | 'lighting' | 'background' | 'advanced'>('color')
  const [colorMode, setColorMode] = useState<'palette' | 'custom'>('palette')
  const [customColor, setCustomColor] = useState('#FF6B6B')

  // Color Controls
  const handleColorPaletteSelect = useCallback((palette: ColorPalette) => {
    onParameterChange('colorPalette', palette.colors)
    onParameterChange('colorTone', palette.name)
  }, [onParameterChange])

  const handleCustomColorChange = useCallback((color: string) => {
    setCustomColor(color)
    onParameterChange('customColor', color)
  }, [onParameterChange])

  // Lighting Controls
  const handleLightingPresetSelect = useCallback((preset: any) => {
    onParameterChange('lightingStyle', preset.value)
  }, [onParameterChange])

  // Background Controls
  const handleBackgroundSelect = useCallback((preset: any) => {
    onParameterChange('backgroundStyle', preset.value)
    onParameterChange('backgroundColor', preset.color)
  }, [onParameterChange])

  const TabButton: React.FC<{
    id: typeof activeTab
    icon: React.ComponentType<{ className?: string }>
    label: string
  }> = ({ id, icon: Icon, label }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        activeTab === id
          ? 'bg-blue-100 text-blue-700'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3 mb-4">
          <AdjustmentsHorizontalIcon className="h-6 w-6 text-purple-500" />
          <h2 className="text-xl font-semibold text-gray-900">進階調整</h2>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2">
          <TabButton id="color" icon={SwatchIcon} label="色彩調整" />
          <TabButton id="lighting" icon={SunIcon} label="光線調整" />
          <TabButton id="background" icon={PhotoIcon} label="背景調整" />
          <TabButton id="advanced" icon={AdjustmentsHorizontalIcon} label="高級設定" />
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {/* Color Controls */}
        {activeTab === 'color' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Color Mode Toggle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                色彩調整方式
              </label>
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setColorMode('palette')}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    colorMode === 'palette'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <SwatchIcon className="h-4 w-4 inline mr-2" />
                  色彩調板
                </button>
                <button
                  onClick={() => setColorMode('custom')}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    colorMode === 'custom'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <EyeDropperIcon className="h-4 w-4 inline mr-2" />
                  自訂色彩
                </button>
              </div>
            </div>

            {colorMode === 'palette' ? (
              /* Color Palettes */
              <div className="space-y-4">
                {COLOR_PALETTES.map((palette, index) => (
                  <motion.div
                    key={palette.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 cursor-pointer transition-colors"
                    onClick={() => handleColorPaletteSelect(palette)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{palette.name}</h4>
                      <div className="flex space-x-1">
                        {palette.colors.map((color, i) => (
                          <div
                            key={i}
                            className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{palette.description}</p>
                  </motion.div>
                ))}
              </div>
            ) : (
              /* Custom Color Picker */
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    選擇顏色
                  </label>
                  <div className="flex items-center space-x-4">
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => handleCustomColorChange(e.target.value)}
                      className="w-16 h-16 rounded-lg border border-gray-300 cursor-pointer"
                    />
                    <div>
                      <div className="font-medium text-gray-900">{customColor.toUpperCase()}</div>
                      <div className="text-sm text-gray-500">點擊左側色塊選擇顏色</div>
                    </div>
                  </div>
                </div>

                {/* Color Intensity */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    色彩強度 (50%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.colorIntensity || 50}
                    onChange={(e) => onParameterChange('colorIntensity', parseInt(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>淡</span>
                    <span>濃</span>
                  </div>
                </div>
              </div>
            )}

            {/* Color Temperature */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                色溫調整
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['warm', 'neutral', 'cool'].map((temp) => (
                  <button
                    key={temp}
                    onClick={() => onParameterChange('colorTemperature', temp)}
                    className="p-3 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                  >
                    {{
                      warm: '🔥 暖色調',
                      neutral: '⚖️ 中性',
                      cool: '❄️ 冷色調'
                    }[temp]}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Lighting Controls */}
        {activeTab === 'lighting' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                光線預設
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LIGHTING_PRESETS.map((preset, index) => (
                  <motion.button
                    key={preset.value}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => handleLightingPresetSelect(preset)}
                    className="p-4 border border-gray-200 rounded-lg text-left hover:border-blue-300 hover:bg-blue-50 transition-colors"
                  >
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="text-2xl">{preset.icon}</span>
                      <span className="font-medium text-gray-900">{preset.name}</span>
                    </div>
                    <p className="text-sm text-gray-600">{preset.description}</p>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Lighting Adjustments */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  亮度 (50%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue={initialValues.brightness || 50}
                  onChange={(e) => onParameterChange('brightness', parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>暗</span>
                  <span>亮</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  對比度 (50%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue={initialValues.contrast || 50}
                  onChange={(e) => onParameterChange('contrast', parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>低</span>
                  <span>高</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  陰影強度 (30%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue={initialValues.shadowIntensity || 30}
                  onChange={(e) => onParameterChange('shadowIntensity', parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>柔和</span>
                  <span>強烈</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  高光強度 (70%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue={initialValues.highlightIntensity || 70}
                  onChange={(e) => onParameterChange('highlightIntensity', parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>柔和</span>
                  <span>強烈</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Background Controls */}
        {activeTab === 'background' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                背景樣式
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {BACKGROUND_PRESETS.map((preset, index) => (
                  <motion.button
                    key={preset.value}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => handleBackgroundSelect(preset)}
                    className="p-4 border border-gray-200 rounded-lg text-center hover:border-blue-300 transition-colors group"
                  >
                    <div
                      className="w-full h-16 rounded-md mb-2 border border-gray-200"
                      style={{
                        background: preset.color === 'transparent' 
                          ? 'repeating-conic-gradient(#f3f4f6 0% 25%, transparent 0% 50%) 50% / 8px 8px'
                          : preset.color
                      }}
                    />
                    <div className="font-medium text-gray-900 text-sm mb-1">
                      {preset.name}
                    </div>
                    <p className="text-xs text-gray-600">{preset.description}</p>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Background Blur */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                背景模糊程度 (0%)
              </label>
              <input
                type="range"
                min="0"
                max="100"
                defaultValue={initialValues.backgroundBlur || 0}
                onChange={(e) => onParameterChange('backgroundBlur', parseInt(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>清晰</span>
                <span>模糊</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Advanced Controls */}
        {activeTab === 'advanced' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Fabric Enhancement */}
            <div className="p-4 border border-gray-200 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">材質強化</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    材質清晰度 (70%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.fabricSharpness || 70}
                    onChange={(e) => onParameterChange('fabricSharpness', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    紋理強化 (60%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.textureEnhancement || 60}
                    onChange={(e) => onParameterChange('textureEnhancement', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Skin Enhancement */}
            <div className="p-4 border border-gray-200 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">膚質優化</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    膚色一致性 (85%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.skinConsistency || 85}
                    onChange={(e) => onParameterChange('skinConsistency', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    自然度 (90%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.naturalness || 90}
                    onChange={(e) => onParameterChange('naturalness', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Edge Blending */}
            <div className="p-4 border border-gray-200 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">邊緣融合</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    邊緣柔化 (75%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.edgeSoftening || 75}
                    onChange={(e) => onParameterChange('edgeSoftening', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    融合強度 (80%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={initialValues.blendStrength || 80}
                    onChange={(e) => onParameterChange('blendStrength', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Quality vs Speed */}
            <div className="p-4 border border-gray-200 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">品質與速度平衡</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">處理模式</span>
                  <select
                    defaultValue={initialValues.processingMode || 'balanced'}
                    onChange={(e) => onParameterChange('processingMode', e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="fast">快速 (2-3秒)</option>
                    <option value="balanced">平衡 (3-4秒)</option>
                    <option value="quality">高品質 (4-6秒)</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}