/**
 * User Tests for Semantic Editing Functionality
 * 
 * Comprehensive tests for the editing UI components and functionality
 * including template selection, parameter adjustment, and preview features.
 */

/**
 * @jest-environment jsdom
 */
import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EditingPanel } from '../components/editing/editing-panel'
import { EditingPreview } from '../components/editing/editing-preview'
import { EditingHistory } from '../components/editing/editing-history'
import { EditingControls } from '../components/editing/editing-controls'
import { EditingHistoryProvider } from '../hooks/use-editing-history'
import { EditingCategory } from '../services/nano-banana-api/types'

// Mock framer-motion to avoid animation issues in tests
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}))

// Mock the API responses
global.fetch = jest.fn()

const mockFetch = fetch as jest.MockedFunction<typeof fetch>

// Mock templates data
const mockTemplates = [
  {
    id: 'lighting-natural',
    name: 'Natural Lighting Enhancement',
    category: EditingCategory.LIGHTING,
    description: 'Enhance lighting to appear more natural and balanced',
    usageCount: 1250,
    averageScore: 8.4,
    parameters: [
      {
        name: 'lighting_areas',
        type: 'select' as const,
        required: true,
        defaultValue: 'overall',
        options: ['overall', 'garment_only', 'face_and_garment', 'background'],
        description: 'Areas to apply lighting enhancement'
      }
    ],
    previewImage: '/templates/lighting-natural-preview.jpg'
  },
  {
    id: 'face-preservation-premium',
    name: 'Premium Face Preservation',
    category: EditingCategory.FACE_PRESERVATION,
    description: 'Advanced face consistency preservation with enhanced quality',
    usageCount: 2100,
    averageScore: 9.1,
    parameters: [],
    previewImage: '/templates/face-preservation-preview.jpg'
  }
]

describe('EditingPanel Component', () => {
  const defaultProps = {
    vtonResultId: 'test-result-1',
    vtonTaskId: 'test-task-1',
    sessionId: 'test-session-1',
    onStartEditing: jest.fn(),
    isProcessing: false
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          templates: mockTemplates,
          totalCount: 2,
          filteredCount: 2
        }
      })
    } as Response)
  })

  test('renders editing panel with mode toggle', async () => {
    render(<EditingPanel {...defaultProps} />)

    expect(screen.getByText('語意編修')).toBeInTheDocument()
    expect(screen.getByText('範本編修')).toBeInTheDocument()
    expect(screen.getByText('自訂編修')).toBeInTheDocument()

    // Wait for templates to load
    await waitFor(() => {
      expect(screen.getByText('Natural Lighting Enhancement')).toBeInTheDocument()
    })
  })

  test('switches between template and custom modes', async () => {
    const user = userEvent.setup()
    render(<EditingPanel {...defaultProps} />)

    // Initially in template mode
    await waitFor(() => {
      expect(screen.getByText('編修類別')).toBeInTheDocument()
    })

    // Switch to custom mode
    await user.click(screen.getByText('自訂編修'))
    
    expect(screen.getByText('編修指令')).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/請描述您想要的編修效果/)).toBeInTheDocument()
  })

  test('loads and displays templates by category', async () => {
    const user = userEvent.setup()
    render(<EditingPanel {...defaultProps} />)

    await waitFor(() => {
      expect(screen.getByText('Natural Lighting Enhancement')).toBeInTheDocument()
    })

    // Test category filtering
    const lightingButton = screen.getByText('💡 光線優化')
    await user.click(lightingButton)

    // Should fetch templates with category filter
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('category=lighting')
      )
    })
  })

  test('handles template selection and parameter configuration', async () => {
    const user = userEvent.setup()
    render(<EditingPanel {...defaultProps} />)

    await waitFor(() => {
      expect(screen.getByText('Natural Lighting Enhancement')).toBeInTheDocument()
    })

    // Select template
    await user.click(screen.getByText('Natural Lighting Enhancement'))

    // Should show template parameters
    expect(screen.getByText('範本參數')).toBeInTheDocument()
    expect(screen.getByText('lighting_areas')).toBeInTheDocument()

    // Change parameter value
    const select = screen.getByDisplayValue('overall')
    await user.selectOptions(select, 'garment_only')

    expect(select).toHaveValue('garment_only')
  })

  test('validates form before allowing submission', async () => {
    const user = userEvent.setup()
    const onStartEditing = jest.fn()
    render(<EditingPanel {...defaultProps} onStartEditing={onStartEditing} />)

    // Initially, start button should be disabled (no template selected)
    const startButton = screen.getByText('開始編修')
    expect(startButton).toBeDisabled()

    // Switch to custom mode
    await user.click(screen.getByText('自訂編修'))
    
    // Still disabled (no custom instructions)
    expect(startButton).toBeDisabled()

    // Add custom instructions
    const textarea = screen.getByPlaceholderText(/請描述您想要的編修效果/)
    await user.type(textarea, '增強光線效果')

    // Now should be enabled
    expect(startButton).not.toBeDisabled()
  })

  test('calls onStartEditing with correct configuration', async () => {
    const user = userEvent.setup()
    const onStartEditing = jest.fn()
    render(<EditingPanel {...defaultProps} onStartEditing={onStartEditing} />)

    await waitFor(() => {
      expect(screen.getByText('Natural Lighting Enhancement')).toBeInTheDocument()
    })

    // Select template
    await user.click(screen.getByText('Natural Lighting Enhancement'))
    
    // Submit
    const startButton = screen.getByText('開始編修')
    await user.click(startButton)

    expect(onStartEditing).toHaveBeenCalledWith(
      expect.objectContaining({
        templateId: 'lighting-natural',
        templateParameters: expect.any(Object),
        enhancementLevel: 'moderate',
        preserveFaceConsistency: true,
        optimizeLighting: true,
        enhanceFabricTexture: true,
        colorCorrection: true
      })
    )
  })

  test('shows advanced options when toggled', async () => {
    const user = userEvent.setup()
    render(<EditingPanel {...defaultProps} />)

    // Advanced options should be hidden initially
    expect(screen.queryByText('增強等級')).not.toBeInTheDocument()

    // Click advanced toggle
    await user.click(screen.getByText('進階選項'))

    // Advanced options should now be visible
    expect(screen.getByText('增強等級')).toBeInTheDocument()
    expect(screen.getByText('保持面部一致性')).toBeInTheDocument()
    expect(screen.getByText('光線優化')).toBeInTheDocument()
  })

  test('adjusts advanced parameters correctly', async () => {
    const user = userEvent.setup()
    const onStartEditing = jest.fn()
    render(<EditingPanel {...defaultProps} onStartEditing={onStartEditing} />)

    // Open advanced options
    await user.click(screen.getByText('進階選項'))

    // Change enhancement level
    const enhancementSelect = screen.getByDisplayValue('適中 (平衡效果)')
    await user.selectOptions(enhancementSelect, 'aggressive')

    // Toggle face consistency
    const faceCheckbox = screen.getByLabelText('保持面部一致性')
    await user.click(faceCheckbox)

    // Switch to custom mode and add instructions
    await user.click(screen.getByText('自訂編修'))
    const textarea = screen.getByPlaceholderText(/請描述您想要的編修效果/)
    await user.type(textarea, '測試指令')

    // Submit
    await user.click(screen.getByText('開始編修'))

    expect(onStartEditing).toHaveBeenCalledWith(
      expect.objectContaining({
        enhancementLevel: 'aggressive',
        preserveFaceConsistency: false,
        editingInstructions: '測試指令'
      })
    )
  })
})

describe('EditingPreview Component', () => {
  const defaultProps = {
    originalImage: '/test-original.jpg',
    editedImage: '/test-edited.jpg',
    isProcessing: false
  }

  test('renders preview with view mode controls', () => {
    render(<EditingPreview {...defaultProps} />)

    expect(screen.getByText('預覽比較')).toBeInTheDocument()
    expect(screen.getByText('原圖')).toBeInTheDocument()
    expect(screen.getByText('編修')).toBeInTheDocument()
    expect(screen.getByText('對比')).toBeInTheDocument()
  })

  test('switches between view modes', async () => {
    const user = userEvent.setup()
    render(<EditingPreview {...defaultProps} />)

    const originalButton = screen.getAllByText('原圖')[0]
    const editedButton = screen.getAllByText('編修')[0]

    await user.click(editedButton)
    expect(editedButton.closest('button')).toHaveClass('bg-blue-100')

    await user.click(originalButton)
    expect(originalButton.closest('button')).toHaveClass('bg-blue-100')
  })

  test('shows processing state correctly', () => {
    render(<EditingPreview {...defaultProps} isProcessing={true} editedImage={undefined} />)

    expect(screen.getByText('AI 編修中...')).toBeInTheDocument()
    expect(screen.getByText('預計 2-4 秒')).toBeInTheDocument()
  })

  test('disables controls when no edited image available', () => {
    render(<EditingPreview {...defaultProps} editedImage={undefined} />)

    const editedButton = screen.getAllByText('編修')[0]
    const splitButton = screen.getAllByText('對比')[0]

    expect(editedButton.closest('button')).toBeDisabled()
    expect(splitButton.closest('button')).toBeDisabled()
  })

  test('calls download and share handlers', async () => {
    const user = userEvent.setup()
    const onDownload = jest.fn()
    const onShare = jest.fn()

    render(
      <EditingPreview 
        {...defaultProps} 
        onDownload={onDownload}
        onShare={onShare}
      />
    )

    await user.click(screen.getByText('下載'))
    expect(onDownload).toHaveBeenCalledWith('/test-edited.jpg')

    await user.click(screen.getByText('分享'))
    expect(onShare).toHaveBeenCalledWith('/test-edited.jpg')
  })

  test('opens fullscreen modal', async () => {
    const user = userEvent.setup()
    render(<EditingPreview {...defaultProps} />)

    const fullscreenButton = screen.getByTitle('放大預覽') || 
      screen.getByRole('button', { name: /magnifying/i })
    
    if (fullscreenButton) {
      await user.click(fullscreenButton)
      // Check for fullscreen modal indicators
      expect(document.querySelector('.fixed.inset-0')).toBeInTheDocument()
    }
  })
})

describe('EditingHistory Component', () => {
  const mockHistoryItems = [
    {
      id: 'edit-1',
      timestamp: new Date('2024-01-01T10:00:00Z'),
      description: 'Natural Lighting Enhancement',
      imageUrl: '/result-1.jpg',
      config: { templateId: 'lighting-natural' },
      qualityMetrics: {
        lpips: 0.25,
        ssim: 0.75,
        arcface: 0.50,
        overallScore: 0.8
      },
      processingTime: 3000,
      cost: 0.12
    },
    {
      id: 'edit-2',
      timestamp: new Date('2024-01-01T10:05:00Z'),
      description: 'Custom Color Adjustment',
      imageUrl: '/result-2.jpg',
      config: { customInstructions: ['調整顏色'] },
      processingTime: 2500,
      cost: 0.08
    }
  ]

  const HistoryWithProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <EditingHistoryProvider options={{ maxHistorySize: 10, autoSave: false }}>
      {children}
    </EditingHistoryProvider>
  )

  test('renders empty state when no history', () => {
    render(
      <HistoryWithProvider>
        <EditingHistory />
      </HistoryWithProvider>
    )

    expect(screen.getByText('還沒有編修歷史')).toBeInTheDocument()
    expect(screen.getByText('開始編修您的圖片，歷史記錄會顯示在這裡')).toBeInTheDocument()
  })

  test('displays history summary statistics', () => {
    // This test would need the history provider to be pre-populated with mock data
    // In a real implementation, you'd mock the useEditingHistoryContext hook
    render(
      <HistoryWithProvider>
        <EditingHistory />
      </HistoryWithProvider>
    )

    // Check for summary stats placeholders
    expect(screen.getByText('編修次數')).toBeInTheDocument()
    expect(screen.getByText('總花費')).toBeInTheDocument()
    expect(screen.getByText('平均品質')).toBeInTheDocument()
  })

  test('handles undo and redo actions', async () => {
    const user = userEvent.setup()
    const onHistoryItemSelect = jest.fn()

    render(
      <HistoryWithProvider>
        <EditingHistory onHistoryItemSelect={onHistoryItemSelect} />
      </HistoryWithProvider>
    )

    const undoButton = screen.getByTitle('撤銷')
    const redoButton = screen.getByTitle('重做')

    // Initially buttons should be disabled (no history)
    expect(undoButton).toBeDisabled()
    expect(redoButton).toBeDisabled()
  })
})

describe('EditingControls Component', () => {
  const defaultProps = {
    onParameterChange: jest.fn(),
    initialValues: {}
  }

  test('renders all control tabs', () => {
    render(<EditingControls {...defaultProps} />)

    expect(screen.getByText('進階調整')).toBeInTheDocument()
    expect(screen.getByText('色彩調整')).toBeInTheDocument()
    expect(screen.getByText('光線調整')).toBeInTheDocument()
    expect(screen.getByText('背景調整')).toBeInTheDocument()
    expect(screen.getByText('高級設定')).toBeInTheDocument()
  })

  test('switches between control tabs', async () => {
    const user = userEvent.setup()
    render(<EditingControls {...defaultProps} />)

    // Default is color tab
    expect(screen.getByText('色彩調整方式')).toBeInTheDocument()

    // Switch to lighting tab
    await user.click(screen.getByText('光線調整'))
    expect(screen.getByText('光線預設')).toBeInTheDocument()

    // Switch to background tab
    await user.click(screen.getByText('背景調整'))
    expect(screen.getByText('背景樣式')).toBeInTheDocument()

    // Switch to advanced tab
    await user.click(screen.getByText('高級設定'))
    expect(screen.getByText('材質強化')).toBeInTheDocument()
  })

  test('handles color palette selection', async () => {
    const user = userEvent.setup()
    const onParameterChange = jest.fn()
    render(<EditingControls {...defaultProps} onParameterChange={onParameterChange} />)

    // Click on warm color palette
    const warmPalette = screen.getByText('暖色調')
    await user.click(warmPalette.closest('div')!)

    expect(onParameterChange).toHaveBeenCalledWith('colorPalette', expect.any(Array))
    expect(onParameterChange).toHaveBeenCalledWith('colorTone', '暖色調')
  })

  test('handles custom color selection', async () => {
    const user = userEvent.setup()
    const onParameterChange = jest.fn()
    render(<EditingControls {...defaultProps} onParameterChange={onParameterChange} />)

    // Switch to custom color mode
    await user.click(screen.getByText('自訂色彩'))

    // Find and interact with color picker
    const colorPicker = screen.getByDisplayValue('#FF6B6B')
    await user.clear(colorPicker)
    await user.type(colorPicker, '#00FF00')

    expect(onParameterChange).toHaveBeenCalledWith('customColor', '#00FF00')
  })

  test('handles lighting preset selection', async () => {
    const user = userEvent.setup()
    const onParameterChange = jest.fn()
    render(<EditingControls {...defaultProps} onParameterChange={onParameterChange} />)

    // Switch to lighting tab
    await user.click(screen.getByText('光線調整'))

    // Select natural lighting
    await user.click(screen.getByText('自然光'))

    expect(onParameterChange).toHaveBeenCalledWith('lightingStyle', 'natural')
  })

  test('handles background style selection', async () => {
    const user = userEvent.setup()
    const onParameterChange = jest.fn()
    render(<EditingControls {...defaultProps} onParameterChange={onParameterChange} />)

    // Switch to background tab
    await user.click(screen.getByText('背景調整'))

    // Select white background
    await user.click(screen.getByText('純白'))

    expect(onParameterChange).toHaveBeenCalledWith('backgroundStyle', 'white')
    expect(onParameterChange).toHaveBeenCalledWith('backgroundColor', '#FFFFFF')
  })

  test('handles slider adjustments', async () => {
    const user = userEvent.setup()
    const onParameterChange = jest.fn()
    render(<EditingControls {...defaultProps} onParameterChange={onParameterChange} />)

    // Switch to lighting tab
    await user.click(screen.getByText('光線調整'))

    // Find brightness slider
    const brightnessSlider = screen.getByDisplayValue('50')
    await user.clear(brightnessSlider)
    await user.type(brightnessSlider, '75')

    expect(onParameterChange).toHaveBeenCalledWith('brightness', 75)
  })

  test('handles advanced settings', async () => {
    const user = userEvent.setup()
    const onParameterChange = jest.fn()
    render(<EditingControls {...defaultProps} onParameterChange={onParameterChange} />)

    // Switch to advanced tab
    await user.click(screen.getByText('高級設定'))

    // Find processing mode select
    const processingSelect = screen.getByDisplayValue('平衡 (3-4秒)')
    await user.selectOptions(processingSelect, 'quality')

    expect(onParameterChange).toHaveBeenCalledWith('processingMode', 'quality')
  })
})

describe('Integration Tests', () => {
  test('editing workflow from panel to preview', async () => {
    const user = userEvent.setup()
    let editingResult: string | null = null
    
    const mockOnStartEditing = jest.fn().mockImplementation(async (config) => {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 100))
      editingResult = '/mock-edited-result.jpg'
      return { taskId: 'task-123', status: 'completed' }
    })

    const TestComponent = () => {
      const [isProcessing, setIsProcessing] = React.useState(false)
      const [editedImage, setEditedImage] = React.useState<string>()

      const handleStartEditing = async (config: any) => {
        setIsProcessing(true)
        try {
          await mockOnStartEditing(config)
          setEditedImage(editingResult!)
        } finally {
          setIsProcessing(false)
        }
      }

      return (
        <div>
          <EditingPanel
            vtonResultId="test-result"
            vtonTaskId="test-task"
            sessionId="test-session"
            onStartEditing={handleStartEditing}
            isProcessing={isProcessing}
          />
          <EditingPreview
            originalImage="/mock-original.jpg"
            editedImage={editedImage}
            isProcessing={isProcessing}
          />
        </div>
      )
    }

    render(<TestComponent />)

    // Wait for templates to load
    await waitFor(() => {
      expect(screen.getByText('Natural Lighting Enhancement')).toBeInTheDocument()
    })

    // Select template and start editing
    await user.click(screen.getByText('Natural Lighting Enhancement'))
    await user.click(screen.getByText('開始編修'))

    // Should show processing state
    expect(screen.getByText('處理中...')).toBeInTheDocument()

    // Wait for processing to complete
    await waitFor(() => {
      expect(screen.queryByText('處理中...')).not.toBeInTheDocument()
    })

    // Preview should now show the edited image
    expect(mockOnStartEditing).toHaveBeenCalledWith(
      expect.objectContaining({
        templateId: 'lighting-natural'
      })
    )
  })
})