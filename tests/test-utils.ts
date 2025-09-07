/**
 * Test Utilities for iOS Safari Compatibility Testing
 */

import { render, RenderOptions } from '@testing-library/react'
import { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryProvider } from '../hooks/useMemoryContext'

// Create a custom render function that includes providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <MemoryProvider enableAutoCleanup={false} enableAlerts={false}>
        {children}
      </MemoryProvider>
    </QueryClientProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options })

export * from '@testing-library/react'
export { customRender as render }

// Browser mocking utilities
export const mockIOSSafari = (version = '16.0') => {
  const userAgent = `Mozilla/5.0 (iPhone; CPU iPhone OS ${version.replace('.', '_')} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version} Mobile/15E148 Safari/604.1`
  
  Object.defineProperty(window.navigator, 'userAgent', {
    value: userAgent,
    configurable: true
  })

  // Mock iOS Safari specific properties
  Object.defineProperty(window.navigator, 'standalone', {
    value: false,
    configurable: true,
    writable: true
  })

  // Mock visual viewport API
  Object.defineProperty(window, 'visualViewport', {
    value: {
      width: 375,
      height: 812,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn()
    },
    configurable: true
  })

  // Mock performance.memory API (iOS Safari has limited support)
  Object.defineProperty(window.performance, 'memory', {
    value: {
      usedJSHeapSize: 50 * 1024 * 1024,
      totalJSHeapSize: 100 * 1024 * 1024,
      jsHeapSizeLimit: 200 * 1024 * 1024
    },
    configurable: true
  })
}

export const mockAndroidChrome = (version = '105.0.0.0') => {
  const userAgent = `Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Mobile Safari/537.36`
  
  Object.defineProperty(window.navigator, 'userAgent', {
    value: userAgent,
    configurable: true
  })

  // Mock device memory API (available in Chrome)
  Object.defineProperty(window.navigator, 'deviceMemory', {
    value: 4, // 4GB
    configurable: true
  })
}

export const mockDesktopChrome = (version = '105.0.0.0') => {
  const userAgent = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`
  
  Object.defineProperty(window.navigator, 'userAgent', {
    value: userAgent,
    configurable: true
  })

  Object.defineProperty(window.navigator, 'deviceMemory', {
    value: 8, // 8GB
    configurable: true
  })
}

// Viewport mocking utilities
export const mockViewportSize = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', {
    value: width,
    configurable: true,
    writable: true
  })
  
  Object.defineProperty(window, 'innerHeight', {
    value: height,
    configurable: true,
    writable: true
  })

  // Update visual viewport if it exists
  if (window.visualViewport) {
    Object.defineProperty(window.visualViewport, 'width', {
      value: width,
      configurable: true
    })
    Object.defineProperty(window.visualViewport, 'height', {
      value: height,
      configurable: true
    })
  }
}

// Touch event simulation utilities
export const createTouchEvent = (
  type: string,
  touches: Array<{ clientX: number; clientY: number; identifier?: number }>
) => {
  const touchList = touches.map((touch, index) => ({
    clientX: touch.clientX,
    clientY: touch.clientY,
    identifier: touch.identifier ?? index,
    target: document.body,
    pageX: touch.clientX,
    pageY: touch.clientY,
    screenX: touch.clientX,
    screenY: touch.clientY,
    radiusX: 10,
    radiusY: 10,
    rotationAngle: 0,
    force: 1
  }))

  return new TouchEvent(type, {
    touches: touchList as any,
    changedTouches: touchList as any,
    targetTouches: touchList as any,
    bubbles: true,
    cancelable: true
  })
}

// Clipboard API mocking
export const mockClipboard = (hasImageSupport = true) => {
  const mockRead = jest.fn().mockResolvedValue([
    {
      types: hasImageSupport ? ['image/png'] : ['text/plain'],
      getType: jest.fn().mockResolvedValue(
        hasImageSupport 
          ? new Blob(['fake-image-data'], { type: 'image/png' })
          : new Blob(['fake-text-data'], { type: 'text/plain' })
      )
    }
  ])

  const mockWrite = jest.fn().mockResolvedValue(undefined)

  Object.defineProperty(window.navigator, 'clipboard', {
    value: {
      read: mockRead,
      write: mockWrite,
      readText: jest.fn().mockResolvedValue('fake text'),
      writeText: jest.fn().mockResolvedValue(undefined)
    },
    configurable: true
  })

  return { mockRead, mockWrite }
}

// Service worker mocking
export const mockServiceWorker = () => {
  const mockRegister = jest.fn().mockResolvedValue({
    installing: null,
    waiting: null,
    active: {
      scriptURL: '/sw.js',
      state: 'activated'
    },
    scope: '/',
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    update: jest.fn().mockResolvedValue(undefined)
  })

  Object.defineProperty(window.navigator, 'serviceWorker', {
    value: {
      register: mockRegister,
      ready: Promise.resolve({
        installing: null,
        waiting: null,
        active: { scriptURL: '/sw.js' },
        scope: '/'
      }),
      controller: null,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn()
    },
    configurable: true
  })

  return { mockRegister }
}

// Local storage mocking with prefix support
export const mockStorage = () => {
  const storage: Record<string, string> = {}
  
  const mockLocalStorage = {
    getItem: jest.fn((key: string) => storage[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      storage[key] = value
    }),
    removeItem: jest.fn((key: string) => {
      delete storage[key]
    }),
    clear: jest.fn(() => {
      for (const key in storage) {
        delete storage[key]
      }
    }),
    key: jest.fn((index: number) => Object.keys(storage)[index] || null),
    get length() {
      return Object.keys(storage).length
    }
  }

  Object.defineProperty(window, 'localStorage', {
    value: mockLocalStorage,
    configurable: true
  })

  Object.defineProperty(window, 'sessionStorage', {
    value: { ...mockLocalStorage },
    configurable: true
  })

  return { storage, mockLocalStorage }
}

// Safe area insets mocking
export const mockSafeAreaInsets = (
  top = 47,
  bottom = 34,
  left = 0,
  right = 0
) => {
  const style = document.documentElement.style
  style.setProperty('--sat', `${top}px`)
  style.setProperty('--sab', `${bottom}px`)
  style.setProperty('--sal', `${left}px`)
  style.setProperty('--sar', `${right}px`)
  
  // Also set the processed safe area variables
  style.setProperty('--safe-area-top', `${top}px`)
  style.setProperty('--safe-area-bottom', `${bottom}px`)
  style.setProperty('--safe-area-left', `${left}px`)
  style.setProperty('--safe-area-right', `${right}px`)
}

// Network status mocking
export const mockNetworkStatus = (isOnline = true) => {
  Object.defineProperty(window.navigator, 'onLine', {
    value: isOnline,
    configurable: true,
    writable: true
  })
}

// Canvas mocking for image processing tests
export const mockCanvas = () => {
  const mockContext = {
    drawImage: jest.fn(),
    getImageData: jest.fn().mockReturnValue({
      data: new Uint8ClampedArray(4),
      width: 1,
      height: 1
    }),
    putImageData: jest.fn(),
    clearRect: jest.fn(),
    fillRect: jest.fn(),
    strokeRect: jest.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '10px Arial',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    direction: 'ltr',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over'
  }

  const mockToBlob = jest.fn((callback: (blob: Blob | null) => void) => {
    callback(new Blob(['fake-image-data'], { type: 'image/jpeg' }))
  })

  const mockCanvas = {
    getContext: jest.fn().mockReturnValue(mockContext),
    toBlob: mockToBlob,
    toDataURL: jest.fn().mockReturnValue('data:image/jpeg;base64,fake-data'),
    width: 800,
    height: 600
  }

  const originalCreateElement = document.createElement
  jest.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
    if (tagName === 'canvas') {
      return mockCanvas as any
    }
    return originalCreateElement.call(document, tagName)
  })

  return { mockContext, mockCanvas, mockToBlob }
}

// File mocking utilities
export const createMockFile = (
  name: string,
  type: string,
  size = 1024 * 1024, // 1MB default
  lastModified = Date.now()
) => {
  const content = 'fake-file-content'.repeat(Math.ceil(size / 17))
  return new File([content.slice(0, size)], name, {
    type,
    lastModified
  })
}

export const createMockImageFile = (
  name = 'test-image.jpg',
  width = 800,
  height = 600
) => {
  const file = createMockFile(name, 'image/jpeg')
  
  // Mock image dimensions reading
  const mockImage = {
    width,
    height,
    onload: null as (() => void) | null,
    onerror: null as (() => void) | null,
    src: ''
  }

  jest.spyOn(Image.prototype, 'constructor' as any).mockImplementation(() => {
    Object.assign(Image.prototype, mockImage)
    
    // Simulate image loading
    setTimeout(() => {
      if (mockImage.onload) {
        mockImage.onload()
      }
    }, 0)
    
    return mockImage as any
  })

  return file
}