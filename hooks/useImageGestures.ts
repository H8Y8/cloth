'use client'

import { useCallback, useRef, useState, useMemo } from 'react'
import { useTouch } from './useTouch'
import { clamp, lerp, easeOutCubic } from '../lib/touch-utils'

export interface ImageTransform {
  scale: number
  translateX: number
  translateY: number
  rotation: number
}

export interface ImageGestureOptions {
  minScale?: number
  maxScale?: number
  enableRotation?: boolean
  enablePan?: boolean
  friction?: number
  bounceBack?: boolean
  onTransformChange?: (transform: ImageTransform) => void
  onDoubleTap?: () => void
}

export interface ImageGestureState extends ImageTransform {
  isGesturing: boolean
  isAnimating: boolean
}

export const useImageGestures = (options: ImageGestureOptions = {}) => {
  const {
    minScale = 0.5,
    maxScale = 5.0,
    enableRotation = false,
    enablePan = true,
    friction = 0.95,
    bounceBack = true,
    onTransformChange,
    onDoubleTap,
  } = options

  const [transform, setTransform] = useState<ImageTransform>({
    scale: 1,
    translateX: 0,
    translateY: 0,
    rotation: 0,
  })

  const [isAnimating, setIsAnimating] = useState(false)
  const animationFrameRef = useRef<number>()
  const containerRef = useRef<HTMLElement>()
  const imageRef = useRef<HTMLElement>()
  const lastTapRef = useRef<number>(0)
  const momentumRef = useRef({ x: 0, y: 0 })

  // Get image and container bounds
  const getBounds = useCallback(() => {
    if (!containerRef.current || !imageRef.current) {
      return {
        container: { width: 0, height: 0 },
        image: { width: 0, height: 0 },
      }
    }

    const containerRect = containerRef.current.getBoundingClientRect()
    const imageRect = imageRef.current.getBoundingClientRect()

    return {
      container: {
        width: containerRect.width,
        height: containerRect.height,
      },
      image: {
        width: imageRect.width / transform.scale,
        height: imageRect.height / transform.scale,
      },
    }
  }, [transform.scale])

  // Calculate pan constraints based on current scale
  const getPanLimits = useCallback(() => {
    const bounds = getBounds()
    const scaledWidth = bounds.image.width * transform.scale
    const scaledHeight = bounds.image.height * transform.scale

    const maxX = Math.max(0, (scaledWidth - bounds.container.width) / 2)
    const maxY = Math.max(0, (scaledHeight - bounds.container.height) / 2)

    return {
      minX: -maxX,
      maxX: maxX,
      minY: -maxY,
      maxY: maxY,
    }
  }, [transform.scale, getBounds])

  // Apply transform with constraints
  const applyTransform = useCallback((newTransform: Partial<ImageTransform>, animate = false) => {
    const { minX, maxX, minY, maxY } = getPanLimits()
    
    const constrainedTransform: ImageTransform = {
      scale: clamp(newTransform.scale ?? transform.scale, minScale, maxScale),
      translateX: enablePan ? clamp(newTransform.translateX ?? transform.translateX, minX, maxY) : 0,
      translateY: enablePan ? clamp(newTransform.translateY ?? transform.translateY, minY, maxY) : 0,
      rotation: enableRotation ? (newTransform.rotation ?? transform.rotation) : 0,
    }

    if (animate) {
      animateToTransform(constrainedTransform)
    } else {
      setTransform(constrainedTransform)
      onTransformChange?.(constrainedTransform)
    }
  }, [transform, minScale, maxScale, enablePan, enableRotation, getPanLimits, onTransformChange])

  // Animate to target transform
  const animateToTransform = useCallback((targetTransform: ImageTransform, duration = 300) => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }

    setIsAnimating(true)
    
    const startTransform = { ...transform }
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      const easedProgress = easeOutCubic(progress)

      const currentTransform: ImageTransform = {
        scale: lerp(startTransform.scale, targetTransform.scale, easedProgress),
        translateX: lerp(startTransform.translateX, targetTransform.translateX, easedProgress),
        translateY: lerp(startTransform.translateY, targetTransform.translateY, easedProgress),
        rotation: lerp(startTransform.rotation, targetTransform.rotation, easedProgress),
      }

      setTransform(currentTransform)
      onTransformChange?.(currentTransform)

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate)
      } else {
        setIsAnimating(false)
      }
    }

    animationFrameRef.current = requestAnimationFrame(animate)
  }, [transform, onTransformChange])

  // Apply momentum after pan ends
  const applyMomentum = useCallback(() => {
    if (!enablePan || Math.abs(momentumRef.current.x) < 1 && Math.abs(momentumRef.current.y) < 1) {
      return
    }

    setIsAnimating(true)

    const step = () => {
      momentumRef.current.x *= friction
      momentumRef.current.y *= friction

      const newTransform = {
        ...transform,
        translateX: transform.translateX + momentumRef.current.x,
        translateY: transform.translateY + momentumRef.current.y,
      }

      applyTransform(newTransform)

      if (Math.abs(momentumRef.current.x) > 0.5 || Math.abs(momentumRef.current.y) > 0.5) {
        animationFrameRef.current = requestAnimationFrame(step)
      } else {
        setIsAnimating(false)
        momentumRef.current = { x: 0, y: 0 }
      }
    }

    step()
  }, [transform, enablePan, friction, applyTransform])

  // Reset transform to initial state
  const resetTransform = useCallback((animate = true) => {
    const initialTransform: ImageTransform = {
      scale: 1,
      translateX: 0,
      translateY: 0,
      rotation: 0,
    }

    if (animate) {
      animateToTransform(initialTransform)
    } else {
      setTransform(initialTransform)
      onTransformChange?.(initialTransform)
    }

    momentumRef.current = { x: 0, y: 0 }
  }, [animateToTransform, onTransformChange])

  // Zoom to specific scale and center point
  const zoomToPoint = useCallback((scale: number, centerX: number, centerY: number, animate = true) => {
    const bounds = getBounds()
    const containerCenterX = bounds.container.width / 2
    const containerCenterY = bounds.container.height / 2

    // Calculate new translation to keep the point centered
    const scaleRatio = scale / transform.scale
    const newTranslateX = containerCenterX - (centerX - transform.translateX) * scaleRatio
    const newTranslateY = containerCenterY - (centerY - transform.translateY) * scaleRatio

    const newTransform: ImageTransform = {
      scale: clamp(scale, minScale, maxScale),
      translateX: newTranslateX,
      translateY: newTranslateY,
      rotation: transform.rotation,
    }

    applyTransform(newTransform, animate)
  }, [transform, minScale, maxScale, getBounds, applyTransform])

  // Handle double tap to zoom
  const handleDoubleTap = useCallback((centerX: number, centerY: number) => {
    const now = Date.now()
    const isDoubleTap = now - lastTapRef.current < 300
    lastTapRef.current = now

    if (isDoubleTap) {
      onDoubleTap?.()
      
      if (transform.scale > 1.5) {
        resetTransform()
      } else {
        zoomToPoint(2.5, centerX, centerY)
      }
    }
  }, [transform.scale, resetTransform, zoomToPoint, onDoubleTap])

  // Touch gesture handlers
  const touchHandlers = useTouch({
    enablePinch: true,
    enablePan: enablePan,
    enableRotate: enableRotation,
    enableSwipe: false,

    onPinch: (scale, center) => {
      applyTransform({
        scale: transform.scale * (scale / (transform.scale || 1)),
      })
    },

    onPan: (deltaX, deltaY) => {
      if (!enablePan) return

      const newTransform = {
        translateX: transform.translateX + deltaX,
        translateY: transform.translateY + deltaY,
      }

      // Store momentum for later use
      momentumRef.current = { x: deltaX, y: deltaY }

      applyTransform(newTransform)
    },

    onRotate: enableRotation ? (rotation) => {
      applyTransform({ rotation })
    } : undefined,

    onTouchEnd: (points) => {
      // Apply momentum after pan
      if (enablePan) {
        setTimeout(() => applyMomentum(), 16)
      }

      // Handle single tap for double tap detection
      if (points.length === 1) {
        handleDoubleTap(points[0].x, points[0].y)
      }
    },

    preventDefault: true,
    passive: false,
  })

  // CSS transform string
  const transformStyle = useMemo(() => {
    return `translate(${transform.translateX}px, ${transform.translateY}px) scale(${transform.scale}) rotate(${transform.rotation}deg)`
  }, [transform])

  // Gesture state
  const gestureState: ImageGestureState = {
    ...transform,
    isGesturing: touchHandlers.gestureState.isGesturing,
    isAnimating,
  }

  return {
    transform,
    transformStyle,
    gestureState,
    touchHandlers,
    containerRef,
    imageRef,
    resetTransform,
    zoomToPoint,
    applyTransform,
    getBounds,
    setContainerRef: (ref: HTMLElement | null) => {
      containerRef.current = ref || undefined
      touchHandlers.ref.current = ref
    },
    setImageRef: (ref: HTMLElement | null) => {
      imageRef.current = ref || undefined
    },
  }
}