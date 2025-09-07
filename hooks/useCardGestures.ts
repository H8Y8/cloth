'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { useIOSSafari } from './useIOSSafari'
import { triggerHapticFeedback } from '../lib/touch-utils'

export interface CardGestureOptions {
  /** Enable swipe gestures */
  enableSwipe?: boolean
  /** Enable pinch to zoom */
  enablePinchZoom?: boolean
  /** Enable double tap to zoom */
  enableDoubleTap?: boolean
  /** Enable long press */
  enableLongPress?: boolean
  /** Swipe threshold in pixels */
  swipeThreshold?: number
  /** Long press duration in milliseconds */
  longPressDuration?: number
  /** Enable haptic feedback */
  hapticFeedback?: boolean
  /** Swipe handlers */
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
  /** Zoom handlers */
  onZoomIn?: () => void
  onZoomOut?: () => void
  /** Double tap handler */
  onDoubleTap?: () => void
  /** Long press handler */
  onLongPress?: () => void
}

export interface CardGestureState {
  /** Current zoom level */
  zoom: number
  /** Is currently swiping */
  isSwiping: boolean
  /** Is currently long pressing */
  isLongPressing: boolean
  /** Current swipe direction */
  swipeDirection: 'left' | 'right' | 'up' | 'down' | null
  /** Touch position */
  touchPosition: { x: number; y: number } | null
}

/**
 * Hook for handling card gestures and interactions
 * Provides swipe, pinch-zoom, double-tap, and long-press functionality
 * Optimized for iOS Safari and touch interfaces
 */
export function useCardGestures(options: CardGestureOptions = {}) {
  const {
    enableSwipe = false,
    enablePinchZoom = false,
    enableDoubleTap = false,
    enableLongPress = false,
    swipeThreshold = 50,
    longPressDuration = 500,
    hapticFeedback = true,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    onZoomIn,
    onZoomOut,
    onDoubleTap,
    onLongPress
  } = options

  const elementRef = useRef<HTMLElement>(null)
  const { isIOSSafari } = useIOSSafari()
  
  // Gesture state
  const [state, setState] = useState<CardGestureState>({
    zoom: 1,
    isSwiping: false,
    isLongPressing: false,
    swipeDirection: null,
    touchPosition: null
  })

  // Touch tracking
  const touchStart = useRef<{ x: number; y: number; time: number } | null>(null)
  const touchCurrent = useRef<{ x: number; y: number } | null>(null)
  const longPressTimer = useRef<NodeJS.Timeout | null>(null)
  const lastTap = useRef<number>(0)
  const initialDistance = useRef<number>(0)
  const initialZoom = useRef<number>(1)

  // Helper functions
  const clearLongPressTimer = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  const getTouchDistance = (touches: TouchList) => {
    if (touches.length < 2) return 0
    const touch1 = touches[0]
    const touch2 = touches[1]
    return Math.sqrt(
      Math.pow(touch2.clientX - touch1.clientX, 2) +
      Math.pow(touch2.clientY - touch1.clientY, 2)
    )
  }

  const calculateSwipeDirection = (startX: number, startY: number, endX: number, endY: number) => {
    const deltaX = endX - startX
    const deltaY = endY - startY
    const absDeltaX = Math.abs(deltaX)
    const absDeltaY = Math.abs(deltaY)

    // Determine primary direction
    if (absDeltaX > absDeltaY) {
      return deltaX > 0 ? 'right' : 'left'
    } else {
      return deltaY > 0 ? 'down' : 'up'
    }
  }

  // Touch event handlers
  const handleTouchStart = useCallback((event: TouchEvent) => {
    const touch = event.touches[0]
    const now = Date.now()

    touchStart.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: now
    }

    touchCurrent.current = {
      x: touch.clientX,
      y: touch.clientY
    }

    setState(prev => ({
      ...prev,
      touchPosition: { x: touch.clientX, y: touch.clientY }
    }))

    // Handle pinch zoom start
    if (enablePinchZoom && event.touches.length === 2) {
      initialDistance.current = getTouchDistance(event.touches)
      initialZoom.current = state.zoom
      event.preventDefault()
    }

    // Handle double tap
    if (enableDoubleTap) {
      const timeSinceLastTap = now - lastTap.current
      if (timeSinceLastTap < 300 && timeSinceLastTap > 0) {
        event.preventDefault()
        onDoubleTap?.()
        if (hapticFeedback && isIOSSafari) {
          triggerHapticFeedback('medium')
        }
        return
      }
      lastTap.current = now
    }

    // Handle long press start
    if (enableLongPress) {
      longPressTimer.current = setTimeout(() => {
        setState(prev => ({ ...prev, isLongPressing: true }))
        onLongPress?.()
        if (hapticFeedback && isIOSSafari) {
          triggerHapticFeedback('heavy')
        }
      }, longPressDuration)
    }
  }, [
    enablePinchZoom,
    enableDoubleTap,
    enableLongPress,
    longPressDuration,
    hapticFeedback,
    isIOSSafari,
    onDoubleTap,
    onLongPress,
    state.zoom
  ])

  const handleTouchMove = useCallback((event: TouchEvent) => {
    if (!touchStart.current) return

    const touch = event.touches[0]
    touchCurrent.current = {
      x: touch.clientX,
      y: touch.clientY
    }

    // Clear long press if moving
    if (enableLongPress) {
      clearLongPressTimer()
      setState(prev => ({ ...prev, isLongPressing: false }))
    }

    // Handle pinch zoom
    if (enablePinchZoom && event.touches.length === 2) {
      event.preventDefault()
      const currentDistance = getTouchDistance(event.touches)
      const scale = currentDistance / initialDistance.current
      const newZoom = Math.max(0.5, Math.min(3, initialZoom.current * scale))
      
      setState(prev => ({ ...prev, zoom: newZoom }))
      return
    }

    // Handle swipe detection
    if (enableSwipe) {
      const deltaX = Math.abs(touch.clientX - touchStart.current.x)
      const deltaY = Math.abs(touch.clientY - touchStart.current.y)
      const totalDelta = Math.max(deltaX, deltaY)

      if (totalDelta > 10) {
        setState(prev => ({ ...prev, isSwiping: true }))
        
        if (totalDelta > swipeThreshold) {
          const direction = calculateSwipeDirection(
            touchStart.current.x,
            touchStart.current.y,
            touch.clientX,
            touch.clientY
          )
          setState(prev => ({ ...prev, swipeDirection: direction }))
        }
      }
    }

    setState(prev => ({
      ...prev,
      touchPosition: { x: touch.clientX, y: touch.clientY }
    }))
  }, [
    enableLongPress,
    enablePinchZoom,
    enableSwipe,
    swipeThreshold
  ])

  const handleTouchEnd = useCallback((event: TouchEvent) => {
    clearLongPressTimer()

    if (!touchStart.current || !touchCurrent.current) {
      setState(prev => ({
        ...prev,
        isSwiping: false,
        isLongPressing: false,
        swipeDirection: null,
        touchPosition: null
      }))
      return
    }

    // Handle swipe completion
    if (enableSwipe && state.isSwiping) {
      const deltaX = touchCurrent.current.x - touchStart.current.x
      const deltaY = touchCurrent.current.y - touchStart.current.y
      const absDeltaX = Math.abs(deltaX)
      const absDeltaY = Math.abs(deltaY)
      const totalDelta = Math.max(absDeltaX, absDeltaY)

      if (totalDelta > swipeThreshold) {
        const direction = calculateSwipeDirection(
          touchStart.current.x,
          touchStart.current.y,
          touchCurrent.current.x,
          touchCurrent.current.y
        )

        // Trigger haptic feedback
        if (hapticFeedback && isIOSSafari) {
          triggerHapticFeedback('light')
        }

        // Execute swipe handler
        switch (direction) {
          case 'left':
            onSwipeLeft?.()
            break
          case 'right':
            onSwipeRight?.()
            break
          case 'up':
            onSwipeUp?.()
            break
          case 'down':
            onSwipeDown?.()
            break
        }
      }
    }

    // Handle zoom completion
    if (enablePinchZoom && state.zoom !== 1) {
      // Snap to specific zoom levels
      const snapPoints = [0.5, 1, 1.5, 2, 3]
      const closestSnap = snapPoints.reduce((prev, curr) => 
        Math.abs(curr - state.zoom) < Math.abs(prev - state.zoom) ? curr : prev
      )
      
      setState(prev => ({ ...prev, zoom: closestSnap }))
      
      // Trigger zoom callbacks
      if (closestSnap > 1 && onZoomIn) {
        onZoomIn()
      } else if (closestSnap < 1 && onZoomOut) {
        onZoomOut()
      }
    }

    // Reset state
    touchStart.current = null
    touchCurrent.current = null
    setState(prev => ({
      ...prev,
      isSwiping: false,
      isLongPressing: false,
      swipeDirection: null,
      touchPosition: null
    }))
  }, [
    enableSwipe,
    enablePinchZoom,
    state.isSwiping,
    state.zoom,
    swipeThreshold,
    hapticFeedback,
    isIOSSafari,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    onZoomIn,
    onZoomOut
  ])

  // Attach event listeners
  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    // Add passive listeners for better performance
    const options = { passive: false }

    element.addEventListener('touchstart', handleTouchStart, options)
    element.addEventListener('touchmove', handleTouchMove, options)
    element.addEventListener('touchend', handleTouchEnd, options)
    element.addEventListener('touchcancel', handleTouchEnd, options)

    return () => {
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchmove', handleTouchMove)
      element.removeEventListener('touchend', handleTouchEnd)
      element.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [handleTouchStart, handleTouchMove, handleTouchEnd])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearLongPressTimer()
    }
  }, [])

  // Helper methods
  const resetZoom = useCallback(() => {
    setState(prev => ({ ...prev, zoom: 1 }))
  }, [])

  const setZoom = useCallback((zoom: number) => {
    setState(prev => ({ ...prev, zoom: Math.max(0.5, Math.min(3, zoom)) }))
  }, [])

  return {
    ref: elementRef,
    state,
    resetZoom,
    setZoom
  }
}

/**
 * Hook for card comparison slider functionality
 * Used in ResultCard for before/after image comparison
 */
export function useCardComparison() {
  const [sliderPosition, setSliderPosition] = useState(50)
  const [isDragging, setIsDragging] = useState(false)
  const sliderRef = useRef<HTMLDivElement>(null)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true)
    e.preventDefault()
  }, [])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !sliderRef.current) return

    const rect = sliderRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = (x / rect.width) * 100
    setSliderPosition(Math.max(0, Math.min(100, percentage)))
  }, [isDragging])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setIsDragging(true)
    e.preventDefault()
  }, [])

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging || !sliderRef.current) return

    const touch = e.touches[0]
    const rect = sliderRef.current.getBoundingClientRect()
    const x = touch.clientX - rect.left
    const percentage = (x / rect.width) * 100
    setSliderPosition(Math.max(0, Math.min(100, percentage)))
  }, [isDragging])

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false)
  }, [])

  // Attach global mouse events for dragging
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.addEventListener('touchmove', handleTouchMove)
      document.addEventListener('touchend', handleTouchEnd)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove, handleTouchEnd])

  return {
    sliderRef,
    sliderPosition,
    setSliderPosition,
    isDragging,
    handleMouseDown,
    handleTouchStart
  }
}

/**
 * Hook for card lazy loading and intersection observer
 * Optimizes performance by loading content when cards come into view
 */
export function useCardLazyLoading(threshold = 0.1) {
  const [isVisible, setIsVisible] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)
  const elementRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          if (!hasLoaded) {
            setHasLoaded(true)
          }
        } else {
          setIsVisible(false)
        }
      },
      { threshold }
    )

    observer.observe(element)

    return () => {
      observer.unobserve(element)
    }
  }, [threshold, hasLoaded])

  return {
    ref: elementRef,
    isVisible,
    hasLoaded,
    shouldLoad: hasLoaded || isVisible
  }
}