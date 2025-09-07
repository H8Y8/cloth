'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import {
  TouchPoint,
  GestureState,
  SwipeDirection,
  getTouchPoints,
  getDistance,
  getAngle,
  getCenter,
  detectSwipe,
  throttle,
  isIOSSafari,
} from '../lib/touch-utils'

export interface UseTouchOptions {
  onTouchStart?: (points: TouchPoint[]) => void
  onTouchMove?: (points: TouchPoint[], gesture: GestureState) => void
  onTouchEnd?: (points: TouchPoint[], gesture: GestureState) => void
  onSwipe?: (swipe: SwipeDirection) => void
  onPinch?: (scale: number, center: { x: number; y: number }) => void
  onRotate?: (rotation: number, center: { x: number; y: number }) => void
  onPan?: (deltaX: number, deltaY: number) => void
  onLongPress?: (point: TouchPoint) => void
  
  // Options
  enableSwipe?: boolean
  enablePinch?: boolean
  enableRotate?: boolean
  enablePan?: boolean
  enableLongPress?: boolean
  
  longPressDuration?: number
  swipeThreshold?: number
  pinchThreshold?: number
  rotateThreshold?: number
  
  preventDefault?: boolean
  passive?: boolean
}

export const useTouch = (options: UseTouchOptions = {}) => {
  const {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onSwipe,
    onPinch,
    onRotate,
    onPan,
    onLongPress,
    
    enableSwipe = true,
    enablePinch = true,
    enableRotate = false,
    enablePan = true,
    enableLongPress = false,
    
    longPressDuration = 500,
    swipeThreshold = 50,
    pinchThreshold = 0.1,
    rotateThreshold = 10,
    
    preventDefault = false,
    passive = true,
  } = options

  const elementRef = useRef<HTMLElement | null>(null)
  const gestureStateRef = useRef<GestureState>({
    scale: 1,
    rotation: 0,
    translateX: 0,
    translateY: 0,
    velocity: { x: 0, y: 0 },
    isGesturing: false,
    gestureType: 'none',
  })

  const touchHistoryRef = useRef<TouchPoint[]>([])
  const initialTouchRef = useRef<TouchPoint[]>([])
  const lastTouchRef = useRef<TouchPoint[]>([])
  const longPressTimerRef = useRef<NodeJS.Timeout>()
  
  const [gestureState, setGestureState] = useState<GestureState>(gestureStateRef.current)

  // Throttled gesture update
  const updateGestureState = useCallback(
    throttle((newState: Partial<GestureState>) => {
      gestureStateRef.current = { ...gestureStateRef.current, ...newState }
      setGestureState({ ...gestureStateRef.current })
    }, 16), // ~60fps
    []
  )

  const handleTouchStart = useCallback((event: TouchEvent) => {
    if (preventDefault) event.preventDefault()
    
    const points = getTouchPoints(event)
    initialTouchRef.current = points
    lastTouchRef.current = points
    touchHistoryRef.current = points

    // Long press detection
    if (enableLongPress && points.length === 1) {
      longPressTimerRef.current = setTimeout(() => {
        onLongPress?.(points[0])
      }, longPressDuration)
    }

    const newState: Partial<GestureState> = {
      isGesturing: true,
      gestureType: points.length === 1 ? 'pan' : points.length === 2 ? 'pinch' : 'none',
    }

    updateGestureState(newState)
    onTouchStart?.(points)
  }, [onTouchStart, onLongPress, enableLongPress, longPressDuration, preventDefault])

  const handleTouchMove = useCallback((event: TouchEvent) => {
    if (preventDefault) event.preventDefault()
    
    const points = getTouchPoints(event)
    const lastPoints = lastTouchRef.current
    
    if (points.length === 0 || lastPoints.length === 0) return

    // Clear long press timer on move
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = undefined
    }

    let gestureType = gestureStateRef.current.gestureType
    const newState: Partial<GestureState> = {}

    // Single finger - Pan gesture
    if (points.length === 1 && enablePan) {
      const current = points[0]
      const last = lastPoints[0]
      
      if (last) {
        const deltaX = current.x - last.x
        const deltaY = current.y - last.y
        
        newState.translateX = (gestureStateRef.current.translateX || 0) + deltaX
        newState.translateY = (gestureStateRef.current.translateY || 0) + deltaY
        newState.velocity = {
          x: deltaX / (current.timestamp - last.timestamp || 1),
          y: deltaY / (current.timestamp - last.timestamp || 1),
        }
        
        gestureType = 'pan'
        onPan?.(deltaX, deltaY)
      }
    }

    // Two fingers - Pinch and rotate
    if (points.length === 2 && lastPoints.length === 2) {
      const [p1, p2] = points
      const [lp1, lp2] = lastPoints
      
      // Pinch detection
      if (enablePinch) {
        const currentDistance = getDistance(p1, p2)
        const lastDistance = getDistance(lp1, lp2)
        
        if (lastDistance > 0) {
          const scaleChange = currentDistance / lastDistance
          const newScale = (gestureStateRef.current.scale || 1) * scaleChange
          
          if (Math.abs(scaleChange - 1) > pinchThreshold) {
            newState.scale = newScale
            gestureType = 'pinch'
            
            const center = getCenter(p1, p2)
            onPinch?.(newScale, center)
          }
        }
      }

      // Rotation detection
      if (enableRotate) {
        const currentAngle = getAngle(p1, p2)
        const lastAngle = getAngle(lp1, lp2)
        
        let rotationChange = currentAngle - lastAngle
        
        // Handle angle wrapping
        if (rotationChange > 180) rotationChange -= 360
        if (rotationChange < -180) rotationChange += 360
        
        if (Math.abs(rotationChange) > rotateThreshold) {
          newState.rotation = (gestureStateRef.current.rotation || 0) + rotationChange
          gestureType = 'rotate'
          
          const center = getCenter(p1, p2)
          onRotate?.(newState.rotation, center)
        }
      }
    }

    newState.gestureType = gestureType
    updateGestureState(newState)
    
    lastTouchRef.current = points
    touchHistoryRef.current = [...touchHistoryRef.current, ...points].slice(-10) // Keep last 10 points
    
    onTouchMove?.(points, { ...gestureStateRef.current, ...newState })
  }, [onTouchMove, onPan, onPinch, onRotate, enablePan, enablePinch, enableRotate, pinchThreshold, rotateThreshold, preventDefault])

  const handleTouchEnd = useCallback((event: TouchEvent) => {
    if (preventDefault) event.preventDefault()
    
    const points = getTouchPoints(event)
    const initialPoints = initialTouchRef.current
    
    // Clear long press timer
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = undefined
    }

    // Swipe detection on touch end
    if (enableSwipe && initialPoints.length === 1 && touchHistoryRef.current.length > 0) {
      const firstTouch = initialPoints[0]
      const lastTouch = touchHistoryRef.current[touchHistoryRef.current.length - 1]
      
      const swipe = detectSwipe(firstTouch, lastTouch, swipeThreshold)
      
      if (swipe.direction) {
        onSwipe?.(swipe)
      }
    }

    const newState: Partial<GestureState> = {
      isGesturing: false,
      gestureType: 'none',
      velocity: { x: 0, y: 0 },
    }

    updateGestureState(newState)
    
    // Reset touch history
    touchHistoryRef.current = []
    initialTouchRef.current = []
    lastTouchRef.current = []
    
    onTouchEnd?.(points, { ...gestureStateRef.current, ...newState })
  }, [onTouchEnd, onSwipe, enableSwipe, swipeThreshold, preventDefault])

  // Setup touch event listeners
  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const options: AddEventListenerOptions = { passive, capture: false }

    element.addEventListener('touchstart', handleTouchStart, options)
    element.addEventListener('touchmove', handleTouchMove, options)
    element.addEventListener('touchend', handleTouchEnd, options)
    element.addEventListener('touchcancel', handleTouchEnd, options)

    return () => {
      element.removeEventListener('touchstart', handleTouchStart, options)
      element.removeEventListener('touchmove', handleTouchMove, options)
      element.removeEventListener('touchend', handleTouchEnd, options)
      element.removeEventListener('touchcancel', handleTouchEnd, options)
    }
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, passive])

  // Reset gesture state
  const resetGesture = useCallback(() => {
    const initialState: GestureState = {
      scale: 1,
      rotation: 0,
      translateX: 0,
      translateY: 0,
      velocity: { x: 0, y: 0 },
      isGesturing: false,
      gestureType: 'none',
    }
    
    gestureStateRef.current = initialState
    setGestureState(initialState)
    
    touchHistoryRef.current = []
    initialTouchRef.current = []
    lastTouchRef.current = []
    
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = undefined
    }
  }, [])

  return {
    ref: elementRef,
    gestureState,
    resetGesture,
    isIOSSafari: isIOSSafari(),
  }
}