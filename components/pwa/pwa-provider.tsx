'use client'

import { useEffect, ReactNode, useState } from 'react'
import { useAppStore } from '../../stores/app-state'
import { UpdateNotification, useUpdateNotification } from './update-notification'
import { InstallBanner, useInstallBanner } from './install-banner'
import { pwaService } from '../../lib/pwa/sw-registration'
import { backgroundSync } from '../../lib/pwa/background-sync'

interface PWAProviderProps {
  children: ReactNode
  enableUpdateNotifications?: boolean
  enableInstallBanner?: boolean
  enableBackgroundSync?: boolean
}

export function PWAProvider({ 
  children, 
  enableUpdateNotifications = true,
  enableInstallBanner = true,
  enableBackgroundSync = true
}: PWAProviderProps) {
  const setOnlineStatus = useAppStore((state) => state.setOnlineStatus)
  const setInstallPrompt = useAppStore((state) => state.setInstallPrompt)
  const [isInitialized, setIsInitialized] = useState(false)
  
  // PWA hooks for notifications and install banner
  const { NotificationComponent } = useUpdateNotification()
  const { BannerComponent } = useInstallBanner()

  useEffect(() => {
    // Initialize PWA services
    const initializePWA = async () => {
      try {
        // Initialize PWA service (registers service worker)
        await pwaService.initialize()
        
        // Initialize background sync if enabled
        if (enableBackgroundSync) {
          // backgroundSync is initialized automatically
          console.log('[PWA] Background sync initialized')
        }
        
        setIsInitialized(true)
        console.log('[PWA] All services initialized successfully')
      } catch (error) {
        console.error('[PWA] Initialization failed:', error)
      }
    }

    initializePWA()
  }, [enableBackgroundSync])

  useEffect(() => {
    // Handle online/offline status
    const handleOnline = () => {
      setOnlineStatus(true)
      
      // Process queued items when back online
      if (enableBackgroundSync) {
        backgroundSync.processQueue().catch(console.error)
      }
    }
    
    const handleOffline = () => setOnlineStatus(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Handle PWA install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    // iOS Safari specific optimizations
    const initializeIOSOptimizations = () => {
      // Viewport height fix for iOS Safari
      const setVH = () => {
        const vh = window.innerHeight * 0.01
        document.documentElement.style.setProperty('--vh', `${vh}px`)
      }

      setVH()
      window.addEventListener('resize', setVH)
      window.addEventListener('orientationchange', setVH)
      
      // Prevent zoom on input focus (iOS Safari)
      const preventZoom = (e: FocusEvent) => {
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
          const viewport = document.querySelector('meta[name="viewport"]')
          if (viewport) {
            viewport.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0')
            setTimeout(() => {
              viewport.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0, viewport-fit=cover')
            }, 500)
          }
        }
      }
      
      document.addEventListener('focusin', preventZoom)
      document.addEventListener('focusout', preventZoom)
      
      // Handle safe area insets for notched devices
      const updateSafeArea = () => {
        const safeAreaTop = getComputedStyle(document.documentElement).getPropertyValue('--sat') || '0px'
        const safeAreaBottom = getComputedStyle(document.documentElement).getPropertyValue('--sab') || '0px'
        
        document.documentElement.style.setProperty('--safe-area-top', safeAreaTop)
        document.documentElement.style.setProperty('--safe-area-bottom', safeAreaBottom)
      }
      
      updateSafeArea()
      
      return () => {
        window.removeEventListener('resize', setVH)
        window.removeEventListener('orientationchange', setVH)
        document.removeEventListener('focusin', preventZoom)
        document.removeEventListener('focusout', preventZoom)
      }
    }
    
    const iosCleanup = initializeIOSOptimizations()
    
    // Handle app state changes (important for iOS PWA)
    const handleVisibilityChange = () => {
      if (!document.hidden && navigator.onLine) {
        // App became visible and we're online - process any queued items
        if (enableBackgroundSync) {
          backgroundSync.processQueue().catch(console.error)
        }
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // Handle page unload - queue any pending operations
    const handleBeforeUnload = () => {
      // This is handled by the fetch event listener in service worker
      // but we can add any cleanup here if needed
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      iosCleanup()
    }
  }, [setOnlineStatus, setInstallPrompt, enableBackgroundSync])

  // Add PWA-specific CSS variables and classes
  useEffect(() => {
    // Add PWA status classes to body
    const updatePWAClasses = () => {
      const status = pwaService.getStatus()
      
      document.body.classList.toggle('pwa-standalone', status.isStandalone)
      document.body.classList.toggle('pwa-installed', status.isInstalled)
      document.body.classList.toggle('pwa-ios', status.isIOS)
      document.body.classList.toggle('pwa-online', status.isOnline)
    }
    
    updatePWAClasses()
    
    // Update classes when status changes
    const interval = setInterval(updatePWAClasses, 1000)
    
    return () => clearInterval(interval)
  }, [])

  return (
    <>
      {children}
      
      {/* PWA Update Notifications */}
      {enableUpdateNotifications && isInitialized && NotificationComponent}
      
      {/* PWA Install Banner */}
      {enableInstallBanner && isInitialized && BannerComponent}
    </>
  )
}