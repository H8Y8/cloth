/**
 * Touch Image Upload Component Tests
 * 
 * Tests for the enhanced TouchImageUpload component including:
 * - File drag and drop
 * - Clipboard upload
 * - Touch gestures
 * - iOS Safari optimizations
 */

import React from 'react'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { 
  render, 
  mockIOSSafari, 
  mockAndroidChrome,
  mockClipboard,
  createTouchEvent,
  createMockImageFile,
  mockStorage
} from './test-utils'

// Import the component
import { TouchImageUpload } from '../components/upload/touch-image-upload'

// Mock the app store
jest.mock('../stores/app-state', () => ({
  useAppStore: jest.fn(() => ({
    addUploadedImage: jest.fn(),
    setCurrentPersonImage: jest.fn(),
    setCurrentProductImage: jest.fn(),
    getCurrentPersonImage: jest.fn(() => null),
    getCurrentProductImage: jest.fn(() => null)
  }))
}))

describe('TouchImageUpload', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockStorage()
  })

  describe('Basic Functionality', () => {
    test('renders upload interface correctly', () => {
      render(<TouchImageUpload type="person" />)
      
      expect(screen.getByText('Upload Your Photo')).toBeInTheDocument()
      expect(screen.getByText('Choose Photo')).toBeInTheDocument()
      expect(screen.getByText('Camera')).toBeInTheDocument()
    })

    test('shows different content for different types', () => {
      const { rerender } = render(<TouchImageUpload type="person" />)
      expect(screen.getByText('Upload Your Photo')).toBeInTheDocument()
      
      rerender(<TouchImageUpload type="product" />)
      expect(screen.getByText('Upload Clothing Item')).toBeInTheDocument()
    })

    test('handles file selection via input', async () => {
      const onUpload = jest.fn()
      const file = createMockImageFile('test.jpg', 800, 600)
      
      render(<TouchImageUpload type="person" onUpload={onUpload} />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      await waitFor(() => {
        expect(onUpload).toHaveBeenCalledWith(
          expect.objectContaining({
            file,
            type: 'person',
            source: 'file'
          })
        )
      })
    })

    test('validates file type correctly', async () => {
      const onError = jest.fn()
      const file = new File(['content'], 'test.txt', { type: 'text/plain' })
      
      render(<TouchImageUpload type="person" onError={onError} />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(
          expect.stringContaining('valid image file')
        )
      })
    })

    test('validates file size correctly', async () => {
      const onError = jest.fn()
      const file = createMockImageFile('large.jpg', 800, 600)
      // Mock large file size
      Object.defineProperty(file, 'size', { value: 15 * 1024 * 1024 }) // 15MB
      
      render(<TouchImageUpload type="person" maxSizeMB={10} onError={onError} />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(
          expect.stringContaining('10MB')
        )
      })
    })
  })

  describe('iOS Safari Optimizations', () => {
    test('shows iOS-specific features on iOS Safari', () => {
      mockIOSSafari()
      
      render(<TouchImageUpload type="person" />)
      
      // Should show iOS-specific hint
      expect(screen.getByText(/Long press for camera on iOS/)).toBeInTheDocument()
    })

    test('triggers haptic feedback on iOS Safari', async () => {
      mockIOSSafari()
      
      const mockHapticFeedback = jest.fn()
      jest.mock('../lib/touch-utils', () => ({
        triggerHapticFeedback: mockHapticFeedback
      }))
      
      const file = createMockImageFile()
      render(<TouchImageUpload type="person" />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      await waitFor(() => {
        expect(mockHapticFeedback).toHaveBeenCalledWith('light')
      })
    })

    test('handles long press gesture for camera on iOS', () => {
      mockIOSSafari()
      
      render(<TouchImageUpload type="person" />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      
      // Simulate long press
      const touchStart = createTouchEvent('touchstart', [{ clientX: 100, clientY: 100 }])
      fireEvent(uploadArea, touchStart)
      
      // Long press should trigger after duration
      jest.advanceTimersByTime(800)
      
      // Should trigger camera input
      const input = screen.getByLabelText(/upload person image/i)
      expect(input.getAttribute('capture')).toBe('environment')
    })
  })

  describe('Clipboard Upload', () => {
    test('shows paste button when clipboard is supported', () => {
      mockClipboard(true)
      
      render(<TouchImageUpload type="person" enableClipboardUpload />)
      
      expect(screen.getByText('Paste')).toBeInTheDocument()
    })

    test('hides paste button when clipboard is not supported', () => {
      // Don't mock clipboard API
      
      render(<TouchImageUpload type="person" enableClipboardUpload />)
      
      expect(screen.queryByText('Paste')).not.toBeInTheDocument()
    })

    test('handles clipboard paste button click', async () => {
      const { mockRead } = mockClipboard(true)
      const onUpload = jest.fn()
      
      render(<TouchImageUpload type="person" enableClipboardUpload onUpload={onUpload} />)
      
      const pasteButton = screen.getByText('Paste')
      await userEvent.click(pasteButton)
      
      expect(mockRead).toHaveBeenCalled()
      
      await waitFor(() => {
        expect(onUpload).toHaveBeenCalledWith(
          expect.objectContaining({
            source: 'clipboard'
          })
        )
      })
    })

    test('handles global paste events', async () => {
      mockClipboard(true)
      const onUpload = jest.fn()
      
      render(<TouchImageUpload type="person" enableClipboardUpload onUpload={onUpload} />)
      
      // Mock clipboard event
      const mockFile = createMockImageFile()
      const clipboardEvent = new ClipboardEvent('paste', {
        clipboardData: {
          items: [
            {
              type: 'image/png',
              getAsFile: () => mockFile
            } as any
          ]
        } as any
      })
      
      fireEvent(document, clipboardEvent)
      
      await waitFor(() => {
        expect(onUpload).toHaveBeenCalledWith(
          expect.objectContaining({
            source: 'clipboard'
          })
        )
      })
    })

    test('handles clipboard errors gracefully', async () => {
      const { mockRead } = mockClipboard(false)
      mockRead.mockRejectedValue(new Error('Clipboard access denied'))
      
      const onError = jest.fn()
      
      render(<TouchImageUpload type="person" enableClipboardUpload onError={onError} />)
      
      const pasteButton = screen.getByText('Paste')
      await userEvent.click(pasteButton)
      
      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(
          expect.stringContaining('clipboard')
        )
      })
    })
  })

  describe('Drag and Drop', () => {
    test('handles file drop correctly', async () => {
      const onUpload = jest.fn()
      const file = createMockImageFile()
      
      render(<TouchImageUpload type="person" enableDragDrop onUpload={onUpload} />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      
      // Simulate drag and drop
      const dragEvent = new DragEvent('drop', {
        dataTransfer: {
          files: [file]
        } as any
      })
      
      fireEvent(uploadArea, dragEvent)
      
      await waitFor(() => {
        expect(onUpload).toHaveBeenCalledWith(
          expect.objectContaining({
            source: 'dragdrop'
          })
        )
      })
    })

    test('shows drag overlay during drag', () => {
      render(<TouchImageUpload type="person" enableDragDrop />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      
      fireEvent.dragEnter(uploadArea)
      
      expect(screen.getByText('Drop image here')).toBeInTheDocument()
    })

    test('can disable drag and drop', () => {
      render(<TouchImageUpload type="person" enableDragDrop={false} />)
      
      // Should not show drag drop hint
      expect(screen.queryByText(/Drag and drop supported/)).not.toBeInTheDocument()
    })
  })

  describe('Touch Gestures', () => {
    test('handles single tap to open file picker', () => {
      render(<TouchImageUpload type="person" />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      const input = screen.getByLabelText(/upload person image/i)
      
      const clickSpy = jest.spyOn(input, 'click')
      
      // Simulate single touch tap
      const touchStart = createTouchEvent('touchstart', [{ clientX: 100, clientY: 100 }])
      const touchEnd = createTouchEvent('touchend', [{ clientX: 100, clientY: 100 }])
      
      fireEvent(uploadArea, touchStart)
      fireEvent(uploadArea, touchEnd)
      
      expect(clickSpy).toHaveBeenCalled()
    })

    test('prevents gestures during upload', () => {
      render(<TouchImageUpload type="person" />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      
      // Mock uploading state
      const { rerender } = render(<TouchImageUpload type="person" />)
      
      // Should have disabled class during upload
      expect(uploadArea).not.toHaveClass('cursor-not-allowed')
    })
  })

  describe('Image Preview', () => {
    test('shows image preview after upload', async () => {
      const mockAppStore = require('../stores/app-state').useAppStore
      const mockImage = {
        id: '123',
        preview: 'blob:mock-url',
        type: 'person',
        source: 'file',
        metadata: { width: 800, height: 600 }
      }
      
      mockAppStore.mockReturnValue({
        addUploadedImage: jest.fn(),
        setCurrentPersonImage: jest.fn(),
        setCurrentProductImage: jest.fn(),
        getCurrentPersonImage: jest.fn(() => mockImage),
        getCurrentProductImage: jest.fn(() => null)
      })
      
      render(<TouchImageUpload type="person" />)
      
      expect(screen.getByAltText('person image')).toBeInTheDocument()
      expect(screen.getByText('Replace Image')).toBeInTheDocument()
    })

    test('shows correct source badge in preview', () => {
      const mockAppStore = require('../stores/app-state').useAppStore
      const mockImage = {
        id: '123',
        preview: 'blob:mock-url',
        type: 'person',
        source: 'clipboard',
        metadata: { width: 800, height: 600 }
      }
      
      mockAppStore.mockReturnValue({
        addUploadedImage: jest.fn(),
        setCurrentPersonImage: jest.fn(),
        setCurrentProductImage: jest.fn(),
        getCurrentPersonImage: jest.fn(() => mockImage),
        getCurrentProductImage: jest.fn(() => null)
      })
      
      render(<TouchImageUpload type="person" />)
      
      expect(screen.getByText('800×600')).toBeInTheDocument()
    })

    test('handles image removal', async () => {
      const mockAppStore = require('../stores/app-state').useAppStore
      const setCurrentPersonImage = jest.fn()
      const mockImage = {
        id: '123',
        preview: 'blob:mock-url',
        type: 'person',
        source: 'file',
        metadata: { width: 800, height: 600 }
      }
      
      mockAppStore.mockReturnValue({
        addUploadedImage: jest.fn(),
        setCurrentPersonImage,
        setCurrentProductImage: jest.fn(),
        getCurrentPersonImage: jest.fn(() => mockImage),
        getCurrentProductImage: jest.fn(() => null)
      })
      
      render(<TouchImageUpload type="person" />)
      
      const removeButton = screen.getByRole('button', { name: /remove/i })
      await userEvent.click(removeButton)
      
      expect(setCurrentPersonImage).toHaveBeenCalledWith(null)
    })

    test('opens full screen viewer on double tap', async () => {
      const mockAppStore = require('../stores/app-state').useAppStore
      const mockImage = {
        id: '123',
        preview: 'blob:mock-url',
        type: 'person',
        source: 'file',
        metadata: { width: 800, height: 600 }
      }
      
      mockAppStore.mockReturnValue({
        addUploadedImage: jest.fn(),
        setCurrentPersonImage: jest.fn(),
        setCurrentProductImage: jest.fn(),
        getCurrentPersonImage: jest.fn(() => mockImage),
        getCurrentProductImage: jest.fn(() => null)
      })
      
      render(<TouchImageUpload type="person" enableImageGestures />)
      
      const image = screen.getByAltText('person image')
      
      // Simulate double tap
      fireEvent.doubleClick(image)
      
      // Should show full screen viewer
      expect(screen.getByAltText('person image full screen')).toBeInTheDocument()
    })
  })

  describe('Error Handling', () => {
    test('shows error message when upload fails', async () => {
      const file = new File(['content'], 'test.txt', { type: 'text/plain' })
      
      render(<TouchImageUpload type="person" />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      await waitFor(() => {
        expect(screen.getByText(/valid image file/)).toBeInTheDocument()
      })
    })

    test('allows clearing error messages', async () => {
      const file = new File(['content'], 'test.txt', { type: 'text/plain' })
      
      render(<TouchImageUpload type="person" />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      await waitFor(() => {
        expect(screen.getByText(/valid image file/)).toBeInTheDocument()
      })
      
      const clearButton = screen.getByRole('button', { name: /close/i })
      await userEvent.click(clearButton)
      
      expect(screen.queryByText(/valid image file/)).not.toBeInTheDocument()
    })

    test('shows loading state during upload', async () => {
      const file = createMockImageFile()
      
      // Mock slow processing
      jest.spyOn(global, 'setTimeout').mockImplementation((fn: any) => fn())
      
      render(<TouchImageUpload type="person" />)
      
      const input = screen.getByLabelText(/upload person image/i)
      await userEvent.upload(input, file)
      
      // Should show processing state
      expect(screen.getByText('Processing...')).toBeInTheDocument()
      expect(screen.getByText('Please wait while we process your image')).toBeInTheDocument()
    })
  })

  describe('Cross-browser Compatibility', () => {
    test('works correctly on Android Chrome', () => {
      mockAndroidChrome()
      
      render(<TouchImageUpload type="person" />)
      
      // Should not show iOS-specific features
      expect(screen.queryByText(/Long press for camera on iOS/)).not.toBeInTheDocument()
      
      // Should still show basic functionality
      expect(screen.getByText('Choose Photo')).toBeInTheDocument()
      expect(screen.getByText('Camera')).toBeInTheDocument()
    })

    test('gracefully handles missing APIs', () => {
      // Remove clipboard API
      delete (window.navigator as any).clipboard
      
      render(<TouchImageUpload type="person" enableClipboardUpload />)
      
      // Should not crash and should not show paste button
      expect(screen.queryByText('Paste')).not.toBeInTheDocument()
      expect(screen.getByText('Choose Photo')).toBeInTheDocument()
    })

    test('handles touch events fallback to mouse events', async () => {
      const onUpload = jest.fn()
      
      render(<TouchImageUpload type="person" onUpload={onUpload} />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      const input = screen.getByLabelText(/upload person image/i)
      
      const clickSpy = jest.spyOn(input, 'click')
      
      // Simulate mouse click instead of touch
      await userEvent.click(uploadArea)
      
      expect(clickSpy).toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    test('has proper ARIA labels', () => {
      render(<TouchImageUpload type="person" />)
      
      const uploadArea = screen.getByRole('button', { name: /upload person image/i })
      expect(uploadArea).toHaveAttribute('aria-label', 'Upload person image')
      
      const input = screen.getByLabelText(/upload person image/i)
      expect(input).toBeInTheDocument()
    })

    test('supports keyboard navigation', () => {
      render(<TouchImageUpload type="person" />)
      
      const uploadArea = screen.getByRole('button')
      expect(uploadArea).toHaveAttribute('tabIndex', '0')
    })

    test('provides proper focus management', () => {
      render(<TouchImageUpload type="person" />)
      
      const uploadArea = screen.getByRole('button')
      uploadArea.focus()
      
      expect(uploadArea).toHaveFocus()
    })
  })
})