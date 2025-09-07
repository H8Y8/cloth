'use client'

import { useState, useEffect } from 'react'

interface IOSSafariInfo {
  isIOSSafari: boolean
  isStandalone: boolean
  version: string | null
  hasNotch: boolean
  safeAreaInsets: {
    top: number
    bottom: number
    left: number
    right: number
  }
}

export function useIOSSafari() {
  const [safariInfo, setSafariInfo] = useState<IOSSafariInfo>({
    isIOSSafari: false,
    isStandalone: false,
    version: null,
    hasNotch: false,
    safeAreaInsets: { top: 0, bottom: 0, left: 0, right: 0 },
  })

  useEffect(() => {
    if (typeof window === 'undefined') return

    const userAgent = window.navigator.userAgent
    const isIOS = /iPad|iPhone|iPod/.test(userAgent)
    const isSafari = /Safari/.test(userAgent) && !/Chrome|CriOS|FxiOS|EdgiOS/.test(userAgent)
    const isIOSSafari = isIOS && isSafari

    // Check if running as standalone PWA
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                        (window.navigator as any).standalone ||
                        document.referrer.includes('android-app://')

    // Extract Safari version
    let version: string | null = null
    if (isIOSSafari) {
      const versionMatch = userAgent.match(/Version\/(\d+\.\d+)/)
      version = versionMatch ? versionMatch[1] : null
    }

    // Detect iPhone X and newer (devices with notch/Dynamic Island)
    const hasNotch = isIOS && (
      window.screen.height >= 812 || // iPhone X and newer
      window.innerHeight >= 812
    )

    // Get safe area insets
    const getSafeAreaInsets = () => {
      const style = getComputedStyle(document.documentElement)
      return {
        top: parseInt(style.getPropertyValue('env(safe-area-inset-top)') || '0', 10),
        bottom: parseInt(style.getPropertyValue('env(safe-area-inset-bottom)') || '0', 10),
        left: parseInt(style.getPropertyValue('env(safe-area-inset-left)') || '0', 10),
        right: parseInt(style.getPropertyValue('env(safe-area-inset-right)') || '0', 10),
      }
    }

    setSafariInfo({
      isIOSSafari,
      isStandalone,
      version,
      hasNotch,
      safeAreaInsets: getSafeAreaInsets(),
    })

    // Update viewport height for iOS Safari address bar behavior
    if (isIOSSafari) {
      const updateViewportHeight = () => {
        const vh = window.innerHeight * 0.01
        document.documentElement.style.setProperty('--vh', `${vh}px`)
      }

      updateViewportHeight()
      window.addEventListener('resize', updateViewportHeight)
      window.addEventListener('orientationchange', updateViewportHeight)

      return () => {
        window.removeEventListener('resize', updateViewportHeight)
        window.removeEventListener('orientationchange', updateViewportHeight)
      }
    }
  }, [])

  return safariInfo
}