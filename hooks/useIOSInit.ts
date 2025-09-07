'use client'

import { useEffect, useCallback } from 'react'
import { useIOSSafari } from './useIOSSafari'
import { updateViewportHeight, preventZoomOnFocus, isIOSSafari } from '../lib/touch-utils'

/**
 * Initialize iOS Safari optimizations and handle platform-specific behaviors
 */
export const useIOSInit = () => {
  const iosState = useIOSSafari()

  // Handle viewport height updates
  const handleViewportChange = useCallback(() => {
    updateViewportHeight()
    
    // Force repaint to ensure correct rendering
    if (isIOSSafari()) {
      document.body.style.transform = 'translateZ(0)'
      requestAnimationFrame(() => {
        document.body.style.transform = ''
      })
    }
  }, [])

  // Prevent double-tap zoom on iOS
  const preventDoubleZoom = useCallback((event: TouchEvent) => {
    if (event.touches.length > 1) {
      event.preventDefault()
    }
  }, [])

  // Handle iOS Safari address bar show/hide
  const handleAddressBarChange = useCallback(() => {
    if (!isIOSSafari()) return

    const viewportHeight = window.visualViewport?.height || window.innerHeight
    const windowHeight = window.screen.height

    // Detect address bar state
    const addressBarVisible = viewportHeight < windowHeight * 0.95

    // Update CSS custom property for dynamic height calculations
    document.documentElement.style.setProperty(
      '--dynamic-vh', 
      `${viewportHeight * 0.01}px`
    )

    // Emit custom event for components that need to react
    window.dispatchEvent(new CustomEvent('addressBarChange', {
      detail: { visible: addressBarVisible, height: viewportHeight }
    }))
  }, [])

  // Setup iOS-specific event listeners
  useEffect(() => {
    if (!isIOSSafari()) return

    // Viewport change listeners
    window.addEventListener('resize', handleViewportChange, { passive: true })
    window.addEventListener('orientationchange', handleViewportChange, { passive: true })

    // Visual viewport API support (better than resize for iOS)
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleAddressBarChange, { passive: true })
      window.visualViewport.addEventListener('scroll', handleAddressBarChange, { passive: true })
    }

    // Prevent double-tap zoom
    document.addEventListener('touchstart', preventDoubleZoom, { passive: false })

    // Initial setup
    handleViewportChange()
    handleAddressBarChange()

    // Focus event delegation for zoom prevention
    const handleFocusCapture = (event: Event) => {
      const target = event.target as HTMLElement
      if (target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      )) {
        preventZoomOnFocus(target)
      }
    }

    document.addEventListener('focusin', handleFocusCapture, { passive: true, capture: true })

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('orientationchange', handleViewportChange)
      document.removeEventListener('touchstart', preventDoubleZoom)
      document.removeEventListener('focusin', handleFocusCapture, { capture: true } as any)

      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleAddressBarChange)
        window.visualViewport.removeEventListener('scroll', handleAddressBarChange)
      }
    }
  }, [handleViewportChange, handleAddressBarChange, preventDoubleZoom])

  // Setup CSS classes on body
  useEffect(() => {
    const body = document.body

    if (iosState.isIOSSafari) {
      body.classList.add('ios-safari')
      
      if (iosState.isPWAStandalone) {
        body.classList.add('pwa-standalone')
      }

      if (iosState.isKeyboardVisible) {
        body.classList.add('keyboard-visible')
      } else {
        body.classList.remove('keyboard-visible')
      }

      // Add orientation class
      body.classList.remove('portrait', 'landscape')
      body.classList.add(iosState.orientation)
    }

    return () => {
      body.classList.remove('ios-safari', 'pwa-standalone', 'keyboard-visible', 'portrait', 'landscape')
    }
  }, [iosState])

  // Disable pull-to-refresh and bounce scrolling
  useEffect(() => {
    if (!iosState.isIOSSafari) return

    const preventBounce = (e: TouchEvent) => {
      // Allow scrolling on elements with data-scrollable attribute
      const target = e.target as Element
      const scrollableParent = target.closest('[data-scrollable="true"]')
      
      if (!scrollableParent) {
        // Prevent default for root level touches to disable bounce
        const rootElement = document.documentElement
        const scrollTop = rootElement.scrollTop
        const scrollHeight = rootElement.scrollHeight
        const clientHeight = rootElement.clientHeight
        
        // If at the top and trying to scroll up, prevent
        if (scrollTop === 0 && e.changedTouches[0].clientY > (e.changedTouches[0] as any).previousClientY) {
          e.preventDefault()
        }
        
        // If at the bottom and trying to scroll down, prevent
        if (scrollTop + clientHeight >= scrollHeight && e.changedTouches[0].clientY < (e.changedTouches[0] as any).previousClientY) {
          e.preventDefault()
        }
      }
    }

    let startY: number

    const handleTouchStart = (e: TouchEvent) => {
      startY = e.changedTouches[0].clientY
      ;(e.changedTouches[0] as any).previousClientY = startY
    }

    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.changedTouches[0].clientY
      ;(e.changedTouches[0] as any).previousClientY = currentY
      preventBounce(e)
    }

    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: false })

    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
    }
  }, [iosState.isIOSSafari])

  // Handle status bar styling for PWA
  useEffect(() => {
    if (iosState.isIOSSafari && iosState.isPWAStandalone) {
      const metaStatusBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
      
      if (metaStatusBar) {
        // Adjust status bar style based on content
        metaStatusBar.setAttribute('content', 'black-translucent')
      }
    }
  }, [iosState.isIOSSafari, iosState.isPWAStandalone])

  return {
    ...iosState,
    isInitialized: true,
  }
}