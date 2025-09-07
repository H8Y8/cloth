/**
 * Touch Optimization Utilities for iOS Safari
 * Handles iOS Safari specific touch behaviors and optimizations
 */

export interface TouchPoint {
  x: number
  y: number
  identifier: number
  timestamp: number
}

export interface GestureState {
  scale: number
  rotation: number
  translateX: number
  translateY: number
  velocity: { x: number; y: number }
  isGesturing: boolean
  gestureType: 'none' | 'pan' | 'pinch' | 'rotate' | 'swipe'
}

export interface SwipeDirection {
  direction: 'left' | 'right' | 'up' | 'down' | null
  velocity: number
  distance: number
}

// iOS Safari detection
export const isIOSSafari = (): boolean => {
  if (typeof window === 'undefined') return false
  
  const userAgent = window.navigator.userAgent
  const isIOS = /iPad|iPhone|iPod/.test(userAgent)
  const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent)
  
  return isIOS && isSafari
}

// Check if device is standalone PWA
export const isPWAStandalone = (): boolean => {
  if (typeof window === 'undefined') return false
  
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone ||
    document.referrer.includes('android-app://')
  )
}

// Get safe area insets
export const getSafeAreaInsets = () => {
  if (typeof window === 'undefined') {
    return { top: 0, bottom: 0, left: 0, right: 0 }
  }
  
  const style = getComputedStyle(document.documentElement)
  return {
    top: parseInt(style.getPropertyValue('--safe-area-top') || '0', 10),
    bottom: parseInt(style.getPropertyValue('--safe-area-bottom') || '0', 10),
    left: parseInt(style.getPropertyValue('--safe-area-left') || '0', 10),
    right: parseInt(style.getPropertyValue('--safe-area-right') || '0', 10),
  }
}

// Update viewport height for iOS Safari
export const updateViewportHeight = () => {
  if (typeof window === 'undefined') return
  
  const vh = window.innerHeight * 0.01
  document.documentElement.style.setProperty('--vh', `${vh}px`)
}

// Prevent iOS Safari zoom on input focus
export const preventZoomOnFocus = (element: HTMLElement) => {
  if (!isIOSSafari()) return
  
  const fontSize = window.getComputedStyle(element).fontSize
  if (parseFloat(fontSize) < 16) {
    element.style.fontSize = '16px'
  }
}

// Calculate distance between two points
export const getDistance = (point1: TouchPoint, point2: TouchPoint): number => {
  const dx = point1.x - point2.x
  const dy = point1.y - point2.y
  return Math.sqrt(dx * dx + dy * dy)
}

// Calculate angle between two points
export const getAngle = (point1: TouchPoint, point2: TouchPoint): number => {
  return Math.atan2(point2.y - point1.y, point2.x - point1.x) * 180 / Math.PI
}

// Calculate center point between two touches
export const getCenter = (point1: TouchPoint, point2: TouchPoint): { x: number; y: number } => {
  return {
    x: (point1.x + point2.x) / 2,
    y: (point1.y + point2.y) / 2,
  }
}

// Get touch points from TouchEvent
export const getTouchPoints = (event: TouchEvent): TouchPoint[] => {
  return Array.from(event.touches).map(touch => ({
    x: touch.clientX,
    y: touch.clientY,
    identifier: touch.identifier,
    timestamp: Date.now(),
  }))
}

// Detect swipe gesture
export const detectSwipe = (
  startPoint: TouchPoint,
  endPoint: TouchPoint,
  minDistance = 50,
  maxTime = 300
): SwipeDirection => {
  const distance = getDistance(startPoint, endPoint)
  const time = endPoint.timestamp - startPoint.timestamp
  
  if (distance < minDistance || time > maxTime) {
    return { direction: null, velocity: 0, distance: 0 }
  }
  
  const deltaX = endPoint.x - startPoint.x
  const deltaY = endPoint.y - startPoint.y
  const velocity = distance / time
  
  let direction: SwipeDirection['direction'] = null
  
  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    direction = deltaX > 0 ? 'right' : 'left'
  } else {
    direction = deltaY > 0 ? 'down' : 'up'
  }
  
  return { direction, velocity, distance }
}

// Clamp value between min and max
export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value))
}

// Smooth interpolation
export const lerp = (start: number, end: number, factor: number): number => {
  return start + (end - start) * factor
}

// Easing functions
export const easeOutCubic = (t: number): number => {
  return 1 - Math.pow(1 - t, 3)
}

export const easeInOutCubic = (t: number): number => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

// Debounce function for touch events
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  immediate = false
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    const later = () => {
      timeout = null
      if (!immediate) func(...args)
    }
    
    const callNow = immediate && !timeout
    
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(later, wait)
    
    if (callNow) func(...args)
  }
}

// Throttle function for high-frequency events
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean
  let lastFunc: NodeJS.Timeout
  let lastRan: number
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      lastRan = Date.now()
      inThrottle = true
    } else {
      clearTimeout(lastFunc)
      lastFunc = setTimeout(() => {
        if (Date.now() - lastRan >= wait) {
          func(...args)
          lastRan = Date.now()
        }
      }, Math.max(wait - (Date.now() - lastRan), 0))
    }
  }
}

// Touch feedback utilities
export const addTouchFeedback = (element: HTMLElement) => {
  element.classList.add('touch-feedback')
  
  const handleTouchStart = () => {
    element.classList.add('touch-active')
  }
  
  const handleTouchEnd = () => {
    element.classList.remove('touch-active')
  }
  
  element.addEventListener('touchstart', handleTouchStart, { passive: true })
  element.addEventListener('touchend', handleTouchEnd, { passive: true })
  element.addEventListener('touchcancel', handleTouchEnd, { passive: true })
  
  return () => {
    element.removeEventListener('touchstart', handleTouchStart)
    element.removeEventListener('touchend', handleTouchEnd)
    element.removeEventListener('touchcancel', handleTouchEnd)
  }
}

// Haptic feedback (if supported)
export const triggerHapticFeedback = (type: 'light' | 'medium' | 'heavy' = 'light') => {
  if (typeof window === 'undefined') return
  
  const navigator = window.navigator as any
  
  if (navigator.vibrate) {
    const patterns = {
      light: [10],
      medium: [20],
      heavy: [30],
    }
    navigator.vibrate(patterns[type])
  }
}