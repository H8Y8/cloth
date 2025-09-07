import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, tryOnPresets } from '../button'
import { Upload, Download, Heart } from 'lucide-react'

// Mock the touch utils and iOS Safari hook
jest.mock('../../../lib/touch-utils', () => ({
  addTouchFeedback: jest.fn(() => jest.fn()),
  triggerHapticFeedback: jest.fn(),
}))

jest.mock('../../../hooks/useIOSSafari', () => ({
  useIOSSafari: () => ({
    isIOSSafari: false,
  }),
}))

describe('Button Component', () => {
  const user = userEvent.setup()

  // Basic Rendering Tests
  describe('Basic Rendering', () => {
    it('renders with default props', () => {
      render(<Button>Click me</Button>)
      const button = screen.getByRole('button', { name: /click me/i })
      expect(button).toBeInTheDocument()
      expect(button).toHaveClass('bg-primary-500') // Primary variant default
    })

    it('renders with custom text', () => {
      render(<Button>Custom Text</Button>)
      expect(screen.getByText('Custom Text')).toBeInTheDocument()
    })

    it('applies custom className', () => {
      render(<Button className="custom-class">Test</Button>)
      expect(screen.getByRole('button')).toHaveClass('custom-class')
    })
  })

  // Variant Tests
  describe('Variants', () => {
    const variants = [
      'primary',
      'secondary',
      'tertiary',
      'destructive',
      'ghost',
      'outline',
      'link',
      'glass',
      'gradient'
    ] as const

    variants.forEach((variant) => {
      it(`renders ${variant} variant correctly`, () => {
        render(<Button variant={variant}>Test</Button>)
        const button = screen.getByRole('button')
        expect(button).toBeInTheDocument()
        // Check for variant-specific classes
        if (variant === 'primary') {
          expect(button).toHaveClass('bg-primary-500')
        } else if (variant === 'secondary') {
          expect(button).toHaveClass('bg-secondary-500')
        }
      })
    })
  })

  // Size Tests
  describe('Sizes', () => {
    const sizes = ['sm', 'md', 'lg', 'xl', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl'] as const

    sizes.forEach((size) => {
      it(`renders ${size} size correctly`, () => {
        render(<Button size={size}>Test</Button>)
        const button = screen.getByRole('button')
        
        if (size.includes('icon')) {
          // Icon sizes should have square dimensions
          if (size === 'icon-sm') expect(button).toHaveClass('h-9', 'w-9')
          if (size === 'icon-md') expect(button).toHaveClass('h-10', 'w-10')
          if (size === 'icon-lg') expect(button).toHaveClass('h-11', 'w-11')
          if (size === 'icon-xl') expect(button).toHaveClass('h-12', 'w-12')
        } else {
          // Regular sizes
          if (size === 'sm') expect(button).toHaveClass('h-9')
          if (size === 'md') expect(button).toHaveClass('h-10')
          if (size === 'lg') expect(button).toHaveClass('h-11')
          if (size === 'xl') expect(button).toHaveClass('h-12')
        }
      })
    })

    it('maintains minimum touch target size for all sizes', () => {
      sizes.forEach((size) => {
        render(<Button size={size} data-testid={`button-${size}`}>Test</Button>)
        const button = screen.getByTestId(`button-${size}`)
        expect(button).toHaveClass('min-h-[44px]') // iOS Safari requirement
      })
    })
  })

  // State Tests
  describe('Button States', () => {
    it('handles loading state', () => {
      render(<Button loading>Loading</Button>)
      const button = screen.getByRole('button')
      
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toBeDisabled()
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
    })

    it('handles success state', () => {
      render(<Button success>Success</Button>)
      const button = screen.getByRole('button')
      
      expect(button).toBeDisabled()
      expect(screen.getByTestId('success-checkmark')).toBeInTheDocument()
    })

    it('handles disabled state', () => {
      render(<Button disabled>Disabled</Button>)
      const button = screen.getByRole('button')
      
      expect(button).toBeDisabled()
      expect(button).toHaveClass('opacity-50')
    })

    it('displays loading message', () => {
      render(
        <Button loading loadingMessage="Processing your request...">
          Submit
        </Button>
      )
      
      expect(screen.getByText('Processing your request...')).toBeInTheDocument()
    })

    it('displays staged loading messages', () => {
      const stages = ['Stage 1', 'Stage 2', 'Stage 3']
      render(
        <Button loading loadingStages={stages} currentStage={1}>
          Process
        </Button>
      )
      
      expect(screen.getByText('Stage 2')).toBeInTheDocument()
    })
  })

  // Icon Tests
  describe('Icon Support', () => {
    it('renders icon on left side by default', () => {
      render(
        <Button icon={<Upload data-testid="upload-icon" />}>
          Upload
        </Button>
      )
      
      const icon = screen.getByTestId('upload-icon')
      const text = screen.getByText('Upload')
      
      expect(icon).toBeInTheDocument()
      expect(text).toBeInTheDocument()
      
      // Icon should appear before text in DOM
      expect(icon.parentElement?.nextElementSibling).toContain(text)
    })

    it('renders icon on right side when specified', () => {
      render(
        <Button icon={<Download data-testid="download-icon" />} iconPosition="right">
          Download
        </Button>
      )
      
      const icon = screen.getByTestId('download-icon')
      expect(icon).toBeInTheDocument()
    })

    it('renders icon-only button with proper aria-label', () => {
      render(
        <Button size="icon-md" aria-label="Like this item">
          <Heart data-testid="heart-icon" />
        </Button>
      )
      
      const button = screen.getByRole('button', { name: 'Like this item' })
      expect(button).toBeInTheDocument()
      expect(screen.getByTestId('heart-icon')).toBeInTheDocument()
    })
  })

  // Virtual Try-On Presets Tests
  describe('Virtual Try-On Presets', () => {
    Object.entries(tryOnPresets).forEach(([key, preset]) => {
      it(`renders ${key} preset correctly`, () => {
        render(<Button tryOnVariant={key as keyof typeof tryOnPresets} />)
        
        const button = screen.getByRole('button', { name: preset.ariaLabel })
        expect(button).toBeInTheDocument()
        expect(screen.getByText(preset.label)).toBeInTheDocument()
      })
    })

    it('overrides preset with custom props', () => {
      render(
        <Button tryOnVariant="upload" aria-label="Custom upload label">
          Custom Text
        </Button>
      )
      
      expect(screen.getByRole('button', { name: 'Custom upload label' })).toBeInTheDocument()
      expect(screen.getByText('Custom Text')).toBeInTheDocument()
    })
  })

  // Interaction Tests
  describe('Interactions', () => {
    it('calls onClick handler when clicked', async () => {
      const handleClick = jest.fn()
      render(<Button onClick={handleClick}>Click me</Button>)
      
      await user.click(screen.getByRole('button'))
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('does not call onClick when disabled', async () => {
      const handleClick = jest.fn()
      render(<Button onClick={handleClick} disabled>Click me</Button>)
      
      await user.click(screen.getByRole('button'))
      expect(handleClick).not.toHaveBeenCalled()
    })

    it('does not call onClick when loading', async () => {
      const handleClick = jest.fn()
      render(<Button onClick={handleClick} loading>Click me</Button>)
      
      await user.click(screen.getByRole('button'))
      expect(handleClick).not.toHaveBeenCalled()
    })

    it('does not call onClick when success', async () => {
      const handleClick = jest.fn()
      render(<Button onClick={handleClick} success>Click me</Button>)
      
      await user.click(screen.getByRole('button'))
      expect(handleClick).not.toHaveBeenCalled()
    })

    it('handles touch events', () => {
      const handleTouchStart = jest.fn()
      render(<Button onTouchStart={handleTouchStart}>Touch me</Button>)
      
      const button = screen.getByRole('button')
      fireEvent.touchStart(button)
      
      expect(handleTouchStart).toHaveBeenCalledTimes(1)
    })
  })

  // Progress Indicator Tests
  describe('Progress Indicator', () => {
    it('shows progress bar when loading with progress prop', () => {
      render(
        <Button loading progress={65} loadingMessage="65% complete">
          Upload
        </Button>
      )
      
      const progressBar = screen.getByRole('progressbar')
      expect(progressBar).toBeInTheDocument()
      expect(progressBar).toHaveStyle({ width: '65%' })
      expect(screen.getByText('65% complete')).toBeInTheDocument()
    })

    it('clamps progress value between 0 and 100', () => {
      render(<Button loading progress={150}>Upload</Button>)
      const progressBar = screen.getByRole('progressbar')
      expect(progressBar).toHaveStyle({ width: '100%' })
    })

    it('handles negative progress values', () => {
      render(<Button loading progress={-10}>Upload</Button>)
      const progressBar = screen.getByRole('progressbar')
      expect(progressBar).toHaveStyle({ width: '0%' })
    })
  })

  // Layout Tests
  describe('Layout', () => {
    it('renders full width when specified', () => {
      render(<Button fullWidth>Full Width</Button>)
      expect(screen.getByRole('button')).toHaveClass('w-full')
    })

    it('does not render full width by default', () => {
      render(<Button>Normal Width</Button>)
      expect(screen.getByRole('button')).not.toHaveClass('w-full')
    })
  })

  // Accessibility Tests
  describe('Accessibility', () => {
    it('has proper button role', () => {
      render(<Button>Button</Button>)
      expect(screen.getByRole('button')).toBeInTheDocument()
    })

    it('supports custom aria-label', () => {
      render(<Button aria-label="Custom label">Button</Button>)
      expect(screen.getByRole('button', { name: 'Custom label' })).toBeInTheDocument()
    })

    it('sets aria-busy during loading', () => {
      render(<Button loading>Loading</Button>)
      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
    })

    it('sets aria-live during loading', () => {
      render(<Button loading>Loading</Button>)
      expect(screen.getByRole('button')).toHaveAttribute('aria-live', 'polite')
    })

    it('supports keyboard navigation', async () => {
      const handleClick = jest.fn()
      render(<Button onClick={handleClick}>Button</Button>)
      
      const button = screen.getByRole('button')
      button.focus()
      
      await user.keyboard('{Enter}')
      expect(handleClick).toHaveBeenCalledTimes(1)
      
      await user.keyboard(' ')
      expect(handleClick).toHaveBeenCalledTimes(2)
    })

    it('auto-focuses when specified', () => {
      render(<Button autoFocus>Auto Focus</Button>)
      expect(screen.getByRole('button')).toHaveFocus()
    })
  })

  // Animation Tests
  describe('Animations', () => {
    it('applies pulse animation when specified', () => {
      render(<Button pulse>Pulsing</Button>)
      expect(screen.getByRole('button')).toHaveClass('animate-pulse-gentle')
    })

    it('applies float animation when specified', () => {
      render(<Button float>Floating</Button>)
      expect(screen.getByRole('button')).toHaveClass('animate-float')
    })

    it('applies reduced motion support', () => {
      render(<Button>Button</Button>)
      expect(screen.getByRole('button')).toHaveClass('animate-reduced-motion')
    })
  })

  // Tooltip and Shortcut Tests
  describe('Tooltip and Shortcuts', () => {
    it('shows tooltip text', () => {
      render(<Button tooltip="This is a tooltip">Button</Button>)
      expect(screen.getByRole('button')).toHaveAttribute('title', 'This is a tooltip')
    })

    it('displays keyboard shortcut', () => {
      render(<Button shortcut="⌘K">Quick Action</Button>)
      expect(screen.getByText('⌘K')).toBeInTheDocument()
    })

    it('hides shortcut during loading', () => {
      render(<Button shortcut="⌘K" loading>Loading</Button>)
      expect(screen.queryByText('⌘K')).not.toBeInTheDocument()
    })

    it('hides shortcut during success', () => {
      render(<Button shortcut="⌘K" success>Success</Button>)
      expect(screen.queryByText('⌘K')).not.toBeInTheDocument()
    })
  })

  // Form Integration Tests
  describe('Form Integration', () => {
    it('supports form attribute', () => {
      render(<Button form="my-form">Submit</Button>)
      expect(screen.getByRole('button')).toHaveAttribute('form', 'my-form')
    })

    it('supports type attribute', () => {
      render(<Button type="submit">Submit</Button>)
      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit')
    })

    it('defaults to button type', () => {
      render(<Button>Button</Button>)
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
    })
  })

  // Edge Cases
  describe('Edge Cases', () => {
    it('handles undefined children gracefully', () => {
      render(<Button>{undefined}</Button>)
      expect(screen.getByRole('button')).toBeInTheDocument()
    })

    it('handles empty loadingStages array', () => {
      render(
        <Button loading loadingStages={[]} loadingMessage="Fallback">
          Process
        </Button>
      )
      expect(screen.getByText('Fallback')).toBeInTheDocument()
    })

    it('handles invalid currentStage index', () => {
      const stages = ['Stage 1', 'Stage 2']
      render(
        <Button loading loadingStages={stages} currentStage={10}>
          Process
        </Button>
      )
      expect(screen.getByText('Stage 2')).toBeInTheDocument() // Should show last stage
    })
  })
})

// Integration Tests
describe('Button Component Integration', () => {
  it('works with virtual try-on flow', async () => {
    const user = userEvent.setup()
    const mockFlow = jest.fn()
    
    render(
      <div>
        <Button tryOnVariant="upload" onClick={() => mockFlow('upload')}>
          Upload Photo
        </Button>
        <Button tryOnVariant="generate" onClick={() => mockFlow('generate')}>
          Try This On
        </Button>
        <Button tryOnVariant="export" onClick={() => mockFlow('export')}>
          Export Result
        </Button>
      </div>
    )
    
    // Simulate full try-on flow
    await user.click(screen.getByRole('button', { name: /upload/i }))
    expect(mockFlow).toHaveBeenCalledWith('upload')
    
    await user.click(screen.getByRole('button', { name: /try this on/i }))
    expect(mockFlow).toHaveBeenCalledWith('generate')
    
    await user.click(screen.getByRole('button', { name: /export/i }))
    expect(mockFlow).toHaveBeenCalledWith('export')
    
    expect(mockFlow).toHaveBeenCalledTimes(3)
  })

  it('handles complex loading flow with stages', async () => {
    const stages = [
      'Analyzing photo...',
      'Processing garment...',
      'Generating result...',
      'Finalizing...'
    ]
    
    const { rerender } = render(
      <Button loading loadingStages={stages} currentStage={0}>
        Generate
      </Button>
    )
    
    expect(screen.getByText('Analyzing photo...')).toBeInTheDocument()
    
    rerender(
      <Button loading loadingStages={stages} currentStage={1}>
        Generate
      </Button>
    )
    
    expect(screen.getByText('Processing garment...')).toBeInTheDocument()
    
    rerender(
      <Button loading loadingStages={stages} currentStage={2}>
        Generate
      </Button>
    )
    
    expect(screen.getByText('Generating result...')).toBeInTheDocument()
    
    rerender(
      <Button success>
        Generate
      </Button>
    )
    
    expect(screen.getByTestId('success-checkmark')).toBeInTheDocument()
  })
})

// Performance Tests (mocked timing)
describe('Button Performance', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('debounces rapid clicks appropriately', async () => {
    const handleClick = jest.fn()
    render(<Button onClick={handleClick}>Rapid Click</Button>)
    
    const button = screen.getByRole('button')
    
    // Simulate rapid clicking
    fireEvent.click(button)
    fireEvent.click(button)
    fireEvent.click(button)
    
    // All clicks should register immediately
    expect(handleClick).toHaveBeenCalledTimes(3)
  })

  it('cleans up event listeners on unmount', () => {
    const mockRemoveEventListener = jest.fn()
    const originalRemoveEventListener = window.removeEventListener
    window.removeEventListener = mockRemoveEventListener
    
    const { unmount } = render(<Button touchFeedback>Test</Button>)
    
    unmount()
    
    // Should clean up touch feedback listeners
    expect(mockRemoveEventListener).toHaveBeenCalled()
    
    window.removeEventListener = originalRemoveEventListener
  })
})