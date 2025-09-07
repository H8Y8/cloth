'use client'

import { forwardRef, useRef, useState, useCallback, useEffect } from 'react'
import { cn } from '../../lib/utils'
import { useTouch } from '../../hooks/useTouch'
import { useIOSSafari } from '../../hooks/useIOSSafari'
import { SwipeDirection } from '../../lib/touch-utils'

export interface SwipeCardProps extends React.HTMLAttributes<HTMLDivElement> {
  // Swipe behavior
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
  
  // Visual feedback
  showSwipeIndicators?: boolean
  swipeThreshold?: number
  snapBackThreshold?: number
  
  // Styling
  swipeLeftIndicator?: React.ReactNode
  swipeRightIndicator?: React.ReactNode
  swipeUpIndicator?: React.ReactNode
  swipeDownIndicator?: React.ReactNode
  
  // Constraints
  allowedDirections?: ('left' | 'right' | 'up' | 'down')[]
  disabled?: boolean
}

export const SwipeCard = forwardRef<HTMLDivElement, SwipeCardProps>(
  ({
    children,
    className,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    showSwipeIndicators = true,
    swipeThreshold = 100,
    snapBackThreshold = 50,
    swipeLeftIndicator,
    swipeRightIndicator,
    swipeUpIndicator,
    swipeDownIndicator,
    allowedDirections = ['left', 'right'],
    disabled = false,
    ...props
  }, ref) => {
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
    const [isDragging, setIsDragging] = useState(false)
    const [dragDirection, setDragDirection] = useState<'left' | 'right' | 'up' | 'down' | null>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const animationRef = useRef<number>()

    const { isIOSSafari } = useIOSSafari()

    // Handle swipe completion
    const handleSwipeComplete = useCallback((direction: SwipeDirection['direction']) => {
      if (disabled || !direction) return

      switch (direction) {
        case 'left':
          if (allowedDirections.includes('left')) onSwipeLeft?.()
          break
        case 'right':
          if (allowedDirections.includes('right')) onSwipeRight?.()
          break
        case 'up':
          if (allowedDirections.includes('up')) onSwipeUp?.()
          break
        case 'down':
          if (allowedDirections.includes('down')) onSwipeDown?.()
          break
      }
    }, [disabled, allowedDirections, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown])

    // Animate card back to center
    const snapBack = useCallback(() => {
      if (!cardRef.current) return

      const startOffset = { ...dragOffset }
      const startTime = Date.now()
      const duration = 300

      const animate = () => {
        const elapsed = Date.now() - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        
        const currentOffset = {
          x: startOffset.x * (1 - eased),
          y: startOffset.y * (1 - eased),
        }

        setDragOffset(currentOffset)

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate)
        } else {
          setDragOffset({ x: 0, y: 0 })
          setIsDragging(false)
          setDragDirection(null)
        }
      }

      animationRef.current = requestAnimationFrame(animate)
    }, [dragOffset])

    // Animate card off screen
    const animateSwipeOut = useCallback((direction: 'left' | 'right' | 'up' | 'down') => {
      if (!cardRef.current) return

      const containerRect = cardRef.current.getBoundingClientRect()
      const startOffset = { ...dragOffset }
      const startTime = Date.now()
      const duration = 300

      let targetOffset = { x: 0, y: 0 }
      
      switch (direction) {
        case 'left':
          targetOffset.x = -(containerRect.width + containerRect.left)
          break
        case 'right':
          targetOffset.x = window.innerWidth - containerRect.left
          break
        case 'up':
          targetOffset.y = -(containerRect.height + containerRect.top)
          break
        case 'down':
          targetOffset.y = window.innerHeight - containerRect.top
          break
      }

      const animate = () => {
        const elapsed = Date.now() - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        
        const currentOffset = {
          x: startOffset.x + (targetOffset.x - startOffset.x) * eased,
          y: startOffset.y + (targetOffset.y - startOffset.y) * eased,
        }

        setDragOffset(currentOffset)

        if (progress >= 1) {
          setDragOffset({ x: 0, y: 0 })
          setIsDragging(false)
          setDragDirection(null)
        } else {
          animationRef.current = requestAnimationFrame(animate)
        }
      }

      animationRef.current = requestAnimationFrame(animate)
    }, [dragOffset])

    // Touch handlers
    const touchHandlers = useTouch({
      enablePan: true,
      enableSwipe: true,
      enablePinch: false,
      enableRotate: false,
      swipeThreshold,
      preventDefault: false,

      onTouchStart: () => {
        if (disabled) return
        
        setIsDragging(true)
        
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current)
        }
      },

      onPan: (deltaX, deltaY) => {
        if (disabled) return

        const newOffset = {
          x: allowedDirections.includes('left') || allowedDirections.includes('right') 
            ? dragOffset.x + deltaX 
            : 0,
          y: allowedDirections.includes('up') || allowedDirections.includes('down') 
            ? dragOffset.y + deltaY 
            : 0,
        }

        // Determine drag direction
        let direction: typeof dragDirection = null
        if (Math.abs(newOffset.x) > Math.abs(newOffset.y)) {
          direction = newOffset.x > 0 ? 'right' : 'left'
        } else {
          direction = newOffset.y > 0 ? 'down' : 'up'
        }

        setDragOffset(newOffset)
        setDragDirection(direction)
      },

      onSwipe: (swipe) => {
        if (disabled || !swipe.direction) return

        const distance = Math.abs(
          swipe.direction === 'left' || swipe.direction === 'right' 
            ? dragOffset.x 
            : dragOffset.y
        )

        if (distance >= snapBackThreshold && allowedDirections.includes(swipe.direction)) {
          animateSwipeOut(swipe.direction)
          setTimeout(() => handleSwipeComplete(swipe.direction), 150)
        } else {
          snapBack()
        }
      },

      onTouchEnd: () => {
        if (disabled) return

        const distance = Math.max(Math.abs(dragOffset.x), Math.abs(dragOffset.y))
        
        if (distance >= snapBackThreshold && dragDirection && allowedDirections.includes(dragDirection)) {
          animateSwipeOut(dragDirection)
          setTimeout(() => handleSwipeComplete(dragDirection), 150)
        } else {
          snapBack()
        }
      },
    })

    // Cleanup animation on unmount
    useEffect(() => {
      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current)
        }
      }
    }, [])

    // Calculate visual feedback
    const dragDistance = Math.sqrt(dragOffset.x ** 2 + dragOffset.y ** 2)
    const dragOpacity = isDragging ? Math.max(0.5, 1 - dragDistance / 200) : 1
    const dragRotation = isDragging && allowedDirections.includes('left') && allowedDirections.includes('right')
      ? Math.max(-15, Math.min(15, dragOffset.x * 0.1))
      : 0

    const shouldShowIndicator = isDragging && dragDistance > 20
    const indicatorOpacity = Math.min(1, dragDistance / swipeThreshold)

    const renderIndicator = () => {
      if (!showSwipeIndicators || !shouldShowIndicator || !dragDirection) return null

      let indicator = null
      let position = ''

      switch (dragDirection) {
        case 'left':
          indicator = swipeLeftIndicator || (
            <div className="flex items-center text-red-500">
              <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" clipRule="evenodd" />
              </svg>
              Swipe Left
            </div>
          )
          position = 'left-4'
          break
        case 'right':
          indicator = swipeRightIndicator || (
            <div className="flex items-center text-green-500">
              <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Swipe Right
            </div>
          )
          position = 'right-4'
          break
        case 'up':
          indicator = swipeUpIndicator || (
            <div className="flex flex-col items-center text-blue-500">
              <svg className="w-6 h-6 mb-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              Swipe Up
            </div>
          )
          position = 'top-4'
          break
        case 'down':
          indicator = swipeDownIndicator || (
            <div className="flex flex-col items-center text-orange-500">
              <svg className="w-6 h-6 mb-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              Swipe Down
            </div>
          )
          position = 'bottom-4'
          break
      }

      return (
        <div 
          className={cn(
            'absolute z-10 pointer-events-none transition-opacity',
            'flex items-center justify-center',
            'text-sm font-medium',
            position,
            dragDirection === 'left' || dragDirection === 'right' ? 'top-1/2 -translate-y-1/2' : 'left-1/2 -translate-x-1/2'
          )}
          style={{ opacity: indicatorOpacity }}
        >
          {indicator}
        </div>
      )
    }

    return (
      <div
        ref={(node) => {
          cardRef.current = node
          touchHandlers.ref.current = node
          if (typeof ref === 'function') {
            ref(node)
          } else if (ref) {
            ref.current = node
          }
        }}
        className={cn(
          'relative touch-manipulation select-none',
          'transition-transform duration-200',
          disabled && 'pointer-events-none',
          className
        )}
        style={{
          transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${dragRotation}deg)`,
          opacity: dragOpacity,
          touchAction: 'none',
        }}
        {...props}
      >
        {renderIndicator()}
        {children}
      </div>
    )
  }
)

SwipeCard.displayName = 'SwipeCard'