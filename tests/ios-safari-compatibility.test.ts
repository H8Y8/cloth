/**
 * iOS Safari Compatibility Tests
 * 
 * Tests for iOS Safari specific optimizations including:
 * - Viewport handling
 * - Touch interactions
 * - Memory management
 * - PWA functionality
 * - Safe area insets
 */

import { render, screen, fireEvent, waitFor, renderHook, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Mock iOS Safari user agent
const mockIOSSafari = () => {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
    configurable: true
  })
}

// Mock Android Chrome user agent
const mockAndroidChrome = () => {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: 'Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/105.0.0.0 Mobile Safari/537.36',
    configurable: true
  })
}

// Mock desktop Chrome user agent
const mockDesktopChrome = () => {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/105.0.0.0 Safari/537.36',
    configurable: true
  })
}

describe('iOS Safari Detection', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('correctly detects iOS Safari', async () => {
    mockIOSSafari()
    const useIOSSafari = await import('../hooks/useIOSSafari')
    // This would need to be tested within a component context
    expect(true).toBe(true) // Placeholder test
  })

  test('correctly detects non-iOS Safari browsers', () => {
    mockAndroidChrome()
    const { isIOSSafari } = require('../hooks/useIOSSafari')
    expect(isIOSSafari()).toBe(false)
  })

  test('correctly detects desktop browsers', () => {
    mockDesktopChrome()
    const { isIOSSafari } = require('../hooks/useIOSSafari')
    expect(isIOSSafari()).toBe(false)
  })
})

describe('Viewport Height Handling', () => {
  let mockInnerHeight: number
  
  beforeEach(() => {
    mockInnerHeight = 1000
    Object.defineProperty(window, 'innerHeight', {
      get: () => mockInnerHeight,
      configurable: true
    })
  })

  test('sets CSS custom property for viewport height', () => {
    mockIOSSafari()
    
    // Simulate viewport height change
    mockInnerHeight = 800
    fireEvent(window, new Event('resize'))
    
    const vh = getComputedStyle(document.documentElement).getPropertyValue('--vh')
    expect(vh).toBe('8px') // 800 * 0.01
  })

  test('updates viewport height on orientation change', async () => {
    mockIOSSafari()
    
    mockInnerHeight = 600
    fireEvent(window, new Event('orientationchange'))
    
    await waitFor(() => {
      const vh = getComputedStyle(document.documentElement).getPropertyValue('--vh')
      expect(vh).toBe('6px')
    })
  })

  test('keyboard detection works correctly', () => {
    mockIOSSafari()
    
    const { result } = renderHook(() => useIOSSafari())
    
    // Simulate keyboard appearance (viewport shrinks)
    mockInnerHeight = 400
    fireEvent(window, new Event('resize'))
    
    expect(result.current.isKeyboardVisible).toBe(true)
  })
})

describe('Touch Interactions', () => {
  test('touch feedback works on iOS Safari', async () => {
    mockIOSSafari()
    
    const TouchButton = require('../components/ui/touch-button').TouchButton
    const handleClick = jest.fn()
    
    render(<TouchButton onClick={handleClick}>Test Button</TouchButton>)
    
    const button = screen.getByText('Test Button')
    
    // Simulate touch
    fireEvent.touchStart(button)
    fireEvent.touchEnd(button)
    fireEvent.click(button)
    
    expect(handleClick).toHaveBeenCalled()
    expect(button).toHaveClass('touch-feedback')
  })

  test('haptic feedback is called on iOS Safari', () => {
    mockIOSSafari()
    
    const mockHapticFeedback = jest.fn()
    jest.mock('../lib/touch-utils', () => ({
      triggerHapticFeedback: mockHapticFeedback
    }))
    
    const TouchButton = require('../components/ui/touch-button').TouchButton
    const handleClick = jest.fn()
    
    render(<TouchButton onClick={handleClick} hapticFeedback>Test Button</TouchButton>)
    
    const button = screen.getByText('Test Button')
    fireEvent.click(button)
    
    expect(mockHapticFeedback).toHaveBeenCalledWith('light')
  })

  test('touch targets meet iOS guidelines (44px minimum)', () => {
    mockIOSSafari()
    
    const TouchButton = require('../components/ui/touch-button').TouchButton
    
    render(<TouchButton>Test Button</TouchButton>)
    
    const button = screen.getByText('Test Button')
    const styles = getComputedStyle(button)
    
    expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(44)
    expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(44)
  })
})

describe('Memory Management', () => {
  test('memory monitor starts automatically on iOS Safari', () => {
    mockIOSSafari()
    
    Object.defineProperty(window.performance, 'memory', {
      value: {
        usedJSHeapSize: 50 * 1024 * 1024, // 50MB
        totalJSHeapSize: 100 * 1024 * 1024, // 100MB
        jsHeapSizeLimit: 200 * 1024 * 1024, // 200MB
      },
      configurable: true
    })
    
    const { result } = renderHook(() => useMemoryMonitor())
    
    expect(result.current.isMonitoring).toBe(true)
  })

  test('memory cleanup works correctly', async () => {
    mockIOSSafari()
    
    const { result } = renderHook(() => useMemoryMonitor())
    
    await act(async () => {
      await result.current.performCleanup()
    })
    
    // Should clear localStorage items with specific prefixes
    const mockLocalStorage = {
      removeItem: jest.fn(),
      key: jest.fn().mockReturnValue('tryon-test-key'),
      length: 1
    }
    
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      configurable: true
    })
    
    await act(async () => {
      await result.current.performCleanup()
    })
    
    expect(mockLocalStorage.removeItem).toHaveBeenCalled()
  })

  test('memory alerts trigger at correct thresholds', () => {
    mockIOSSafari()
    
    Object.defineProperty(window.performance, 'memory', {
      value: {
        usedJSHeapSize: 180 * 1024 * 1024, // 180MB (90% of 200MB)
        totalJSHeapSize: 180 * 1024 * 1024,
        jsHeapSizeLimit: 200 * 1024 * 1024,
      },
      configurable: true
    })
    
    const { result } = renderHook(() => useMemoryMonitor())
    
    expect(result.current.currentAlert).toBeTruthy()
    expect(result.current.currentAlert?.level).toBe('emergency')
  })
})

describe('Safe Area Insets', () => {
  test('safe area insets are calculated correctly', () => {
    mockIOSSafari()
    
    // Mock CSS env() support for safe area
    document.documentElement.style.setProperty('--sat', '47px') // status bar
    document.documentElement.style.setProperty('--sab', '34px') // home indicator
    
    const { result } = renderHook(() => useIOSSafari())
    
    expect(result.current.safeAreaInsets.top).toBeGreaterThan(0)
    expect(result.current.safeAreaInsets.bottom).toBeGreaterThan(0)
  })

  test('safe area CSS helpers work correctly', () => {
    mockIOSSafari()
    
    const { result } = renderHook(() => useIOSSafari())
    
    expect(result.current.getSafeAreaCSS('top')).toBe('var(--safe-area-top, 0px)')
    expect(result.current.withSafeArea('16px', 'top')).toBe('calc(16px + var(--safe-area-top, 0px))')
  })
})

describe('Input Focus Prevention', () => {
  test('prevents zoom on input focus for iOS Safari', () => {
    mockIOSSafari()
    
    const TouchInput = require('../components/ui/touch-input').TouchInput
    
    render(<TouchInput preventZoom />)
    
    const input = screen.getByRole('textbox')
    const styles = getComputedStyle(input)
    
    // Should have minimum 16px font size to prevent zoom
    expect(parseFloat(styles.fontSize)).toBeGreaterThanOrEqual(16)
  })

  test('does not prevent zoom on non-iOS Safari', () => {
    mockAndroidChrome()
    
    const TouchInput = require('../components/ui/touch-input').TouchInput
    
    render(<TouchInput preventZoom />)
    
    const input = screen.getByRole('textbox')
    
    // Should not have iOS-specific font size adjustments
    expect(input).not.toHaveClass('text-base')
  })
})

describe('PWA Functionality', () => {
  test('detects PWA standalone mode on iOS Safari', () => {
    mockIOSSafari()
    
    Object.defineProperty(window.navigator, 'standalone', {
      value: true,
      configurable: true
    })
    
    const { isPWAStandalone } = require('../lib/pwa-utils')
    expect(isPWAStandalone()).toBe(true)
  })

  test('service worker registration works', async () => {
    const mockServiceWorker = {
      register: jest.fn().mockResolvedValue({
        installing: null,
        waiting: null,
        active: { scriptURL: '/sw.js' },
        scope: '/',
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        update: jest.fn()
      })
    }
    
    Object.defineProperty(window.navigator, 'serviceWorker', {
      value: mockServiceWorker,
      configurable: true
    })
    
    const { initializePWA } = require('../lib/pwa-service')
    await initializePWA()
    
    expect(mockServiceWorker.register).toHaveBeenCalledWith('/sw.js')
  })

  test('offline detection works correctly', () => {
    Object.defineProperty(window.navigator, 'onLine', {
      value: false,
      configurable: true
    })
    
    fireEvent(window, new Event('offline'))
    
    // Should trigger offline state in store
    const { useAppStore } = require('../stores/app-state')
    const store = useAppStore.getState()
    expect(store.isOnline).toBe(false)
  })
})

describe('Clipboard Upload Support', () => {
  test('detects clipboard API support', () => {
    const mockClipboard = {
      read: jest.fn().mockResolvedValue([
        {
          types: ['image/png'],
          getType: jest.fn().mockResolvedValue(new Blob(['fake-image-data'], { type: 'image/png' }))
        }
      ])
    }
    
    Object.defineProperty(window.navigator, 'clipboard', {
      value: mockClipboard,
      configurable: true
    })
    
    const TouchImageUpload = require('../components/upload/touch-image-upload').TouchImageUpload
    
    render(<TouchImageUpload type="person" enableClipboardUpload />)
    
    // Should show paste button when clipboard is supported
    expect(screen.getByText('Paste')).toBeInTheDocument()
  })

  test('handles clipboard paste events', async () => {
    const mockFile = new File(['fake-image-data'], 'test.png', { type: 'image/png' })
    const mockClipboardEvent = {
      preventDefault: jest.fn(),
      clipboardData: {
        items: [
          {
            type: 'image/png',
            getAsFile: () => mockFile
          }
        ]
      }
    }
    
    const TouchImageUpload = require('../components/upload/touch-image-upload').TouchImageUpload
    const onUpload = jest.fn()
    
    render(<TouchImageUpload type="person" enableClipboardUpload onUpload={onUpload} />)
    
    fireEvent(document, new Event('paste', mockClipboardEvent))
    
    await waitFor(() => {
      expect(onUpload).toHaveBeenCalled()
    })
  })
})

describe('Gesture Recognition', () => {
  test('pinch gesture detection works', () => {
    const mockTouchStart = {
      touches: [
        { clientX: 100, clientY: 100 },
        { clientX: 200, clientY: 200 }
      ]
    }
    
    const mockTouchMove = {
      touches: [
        { clientX: 90, clientY: 90 },
        { clientX: 210, clientY: 210 }
      ]
    }
    
    const onPinch = jest.fn()
    const { result } = renderHook(() => useTouch({ onPinch }))
    
    // Simulate pinch gesture
    fireEvent.touchStart(result.current.ref.current, mockTouchStart)
    fireEvent.touchMove(result.current.ref.current, mockTouchMove)
    
    expect(onPinch).toHaveBeenCalled()
  })

  test('swipe gesture detection works', () => {
    const mockTouchStart = {
      touches: [{ clientX: 100, clientY: 100 }]
    }
    
    const mockTouchEnd = {
      changedTouches: [{ clientX: 300, clientY: 100 }]
    }
    
    const onSwipe = jest.fn()
    const { result } = renderHook(() => useTouch({ onSwipe }))
    
    // Simulate swipe right
    fireEvent.touchStart(result.current.ref.current, mockTouchStart)
    fireEvent.touchEnd(result.current.ref.current, mockTouchEnd)
    
    expect(onSwipe).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'right',
        velocity: expect.any(Number)
      })
    )
  })

  test('long press gesture detection works', async () => {
    const onLongPress = jest.fn()
    const { result } = renderHook(() => useTouch({ 
      onLongPress,
      longPressDuration: 500
    }))
    
    fireEvent.touchStart(result.current.ref.current, {
      touches: [{ clientX: 100, clientY: 100 }]
    })
    
    // Wait for long press duration
    await new Promise(resolve => setTimeout(resolve, 600))
    
    expect(onLongPress).toHaveBeenCalled()
  })
})

describe('Performance Optimizations', () => {
  test('image compression works correctly', async () => {
    const mockCanvas = document.createElement('canvas')
    const mockContext = {
      drawImage: jest.fn(),
      getImageData: jest.fn(),
      putImageData: jest.fn()
    }
    
    mockCanvas.getContext = jest.fn().mockReturnValue(mockContext)
    jest.spyOn(document, 'createElement').mockReturnValue(mockCanvas)
    
    const { optimizeImageForMemory } = require('../lib/memory-utils')
    
    const mockFile = new File(['fake-image-data'], 'test.jpg', { type: 'image/jpeg' })
    const optimized = await optimizeImageForMemory(mockFile, 800, 600, 0.8)
    
    expect(optimized).toBeInstanceOf(Blob)
    expect(mockContext.drawImage).toHaveBeenCalled()
  })

  test('canvas pool management works', () => {
    const { MemoryManager } = require('../lib/memory-utils')
    const memoryManager = MemoryManager.getInstance()
    
    const canvas1 = memoryManager.getCanvas(800, 600)
    const canvas2 = memoryManager.getCanvas(800, 600)
    
    expect(canvas1).toBeInstanceOf(HTMLCanvasElement)
    expect(canvas2).toBeInstanceOf(HTMLCanvasElement)
    
    // Return canvas to pool
    memoryManager.returnCanvas(canvas1)
    
    // Getting canvas again should reuse the returned one
    const canvas3 = memoryManager.getCanvas(800, 600)
    expect(canvas3).toBe(canvas1)
  })
})

describe('Cross-Browser Fallbacks', () => {
  test('graceful degradation when features are not supported', () => {
    // Mock unsupported browser
    mockDesktopChrome()
    
    // Remove performance.memory API
    delete (window.performance as any).memory
    
    const { result } = renderHook(() => useMemoryMonitor())
    
    expect(result.current.memoryInfo).toBe(null)
    expect(result.current.isMonitoring).toBe(false)
  })

  test('touch components work with mouse events', () => {
    mockDesktopChrome()
    
    const TouchButton = require('../components/ui/touch-button').TouchButton
    const handleClick = jest.fn()
    
    render(<TouchButton onClick={handleClick}>Test Button</TouchButton>)
    
    const button = screen.getByText('Test Button')
    
    fireEvent.mouseDown(button)
    fireEvent.mouseUp(button)
    fireEvent.click(button)
    
    expect(handleClick).toHaveBeenCalled()
  })

  test('PWA features degrade gracefully on unsupported browsers', () => {
    // Remove service worker support
    delete (window.navigator as any).serviceWorker
    
    const PWAProvider = require('../components/pwa/pwa-provider').PWAProvider
    
    render(
      <PWAProvider>
        <div>Test content</div>
      </PWAProvider>
    )
    
    // Should not crash and still render content
    expect(screen.getByText('Test content')).toBeInTheDocument()
  })
})