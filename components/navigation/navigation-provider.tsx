'use client'

/**
 * Navigation Provider Component
 * Central navigation state management and configuration
 * Handles responsive navigation switching and global navigation state
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { BreadcrumbItem } from './breadcrumb'
import { TabItem } from './mobile-bottom-nav'

interface NavigationState {
  // Current navigation context
  currentRoute: string
  breadcrumbs: BreadcrumbItem[]
  activeTab: string
  
  // UI state
  isMobileDrawerOpen: boolean
  isSearchOpen: boolean
  showBottomNav: boolean
  showDesktopHeader: boolean
  
  // User state
  user: {
    name: string
    email: string
    avatar?: string
  } | null
  
  // App state
  theme: 'light' | 'dark' | 'auto'
  isOnline: boolean
  isPWA: boolean
}

interface NavigationActions {
  // Navigation actions
  setBreadcrumbs: (breadcrumbs: BreadcrumbItem[]) => void
  setActiveTab: (tabId: string) => void
  navigateTo: (path: string, options?: { replace?: boolean }) => void
  goBack: () => void
  
  // UI actions
  toggleMobileDrawer: (open?: boolean) => void
  toggleSearch: (open?: boolean) => void
  setBottomNavVisibility: (visible: boolean) => void
  setHeaderVisibility: (visible: boolean) => void
  
  // User actions
  setUser: (user: NavigationState['user']) => void
  logout: () => void
  
  // App actions
  setTheme: (theme: NavigationState['theme']) => void
}

type NavigationContextValue = NavigationState & NavigationActions

const NavigationContext = createContext<NavigationContextValue | null>(null)

interface NavigationProviderProps {
  children: React.ReactNode
  initialUser?: NavigationState['user']
  defaultTheme?: NavigationState['theme']
  customTabs?: TabItem[]
}

export function NavigationProvider({ 
  children, 
  initialUser = null, 
  defaultTheme = 'auto',
  customTabs
}: NavigationProviderProps) {
  const pathname = usePathname()
  const router = useRouter()
  
  // Core navigation state
  const [state, setState] = useState<NavigationState>({
    currentRoute: pathname,
    breadcrumbs: [],
    activeTab: '',
    isMobileDrawerOpen: false,
    isSearchOpen: false,
    showBottomNav: true,
    showDesktopHeader: true,
    user: initialUser,
    theme: defaultTheme,
    isOnline: true,
    isPWA: false
  })

  // Detect PWA mode
  useEffect(() => {
    const isPWAMode = window.matchMedia('(display-mode: standalone)').matches ||
                     (window.navigator as any)?.standalone ||
                     document.referrer.includes('android-app://')
    
    setState(prev => ({ ...prev, isPWA: isPWAMode }))
  }, [])

  // Monitor online status
  useEffect(() => {
    const updateOnlineStatus = () => {
      setState(prev => ({ ...prev, isOnline: navigator.onLine }))
    }

    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)
    
    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }, [])

  // Update current route when pathname changes
  useEffect(() => {
    setState(prev => ({ ...prev, currentRoute: pathname }))
    
    // Auto-set active tab based on route
    if (customTabs) {
      const activeTab = customTabs.find(tab => {
        if (tab.href === '/') return pathname === '/'
        return pathname.startsWith(tab.href)
      })
      
      if (activeTab) {
        setState(prev => ({ ...prev, activeTab: activeTab.id }))
      }
    }
  }, [pathname, customTabs])

  // Handle theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    
    const updateTheme = () => {
      if (state.theme === 'auto') {
        document.documentElement.classList.toggle('dark', mediaQuery.matches)
      } else {
        document.documentElement.classList.toggle('dark', state.theme === 'dark')
      }
    }
    
    updateTheme()
    mediaQuery.addEventListener('change', updateTheme)
    
    return () => mediaQuery.removeEventListener('change', updateTheme)
  }, [state.theme])

  // Close mobile drawer when route changes
  useEffect(() => {
    if (state.isMobileDrawerOpen) {
      setState(prev => ({ ...prev, isMobileDrawerOpen: false }))
    }
  }, [pathname])

  // Navigation actions
  const setBreadcrumbs = useCallback((breadcrumbs: BreadcrumbItem[]) => {
    setState(prev => ({ ...prev, breadcrumbs }))
  }, [])

  const setActiveTab = useCallback((tabId: string) => {
    setState(prev => ({ ...prev, activeTab: tabId }))
  }, [])

  const navigateTo = useCallback((path: string, options?: { replace?: boolean }) => {
    if (options?.replace) {
      router.replace(path)
    } else {
      router.push(path)
    }
  }, [router])

  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push('/')
    }
  }, [router])

  // UI actions
  const toggleMobileDrawer = useCallback((open?: boolean) => {
    setState(prev => ({ 
      ...prev, 
      isMobileDrawerOpen: open !== undefined ? open : !prev.isMobileDrawerOpen 
    }))
  }, [])

  const toggleSearch = useCallback((open?: boolean) => {
    setState(prev => ({ 
      ...prev, 
      isSearchOpen: open !== undefined ? open : !prev.isSearchOpen 
    }))
  }, [])

  const setBottomNavVisibility = useCallback((visible: boolean) => {
    setState(prev => ({ ...prev, showBottomNav: visible }))
  }, [])

  const setHeaderVisibility = useCallback((visible: boolean) => {
    setState(prev => ({ ...prev, showDesktopHeader: visible }))
  }, [])

  // User actions
  const setUser = useCallback((user: NavigationState['user']) => {
    setState(prev => ({ ...prev, user }))
  }, [])

  const logout = useCallback(() => {
    setState(prev => ({ ...prev, user: null }))
    router.push('/')
  }, [router])

  // App actions
  const setTheme = useCallback((theme: NavigationState['theme']) => {
    setState(prev => ({ ...prev, theme }))
  }, [])

  const contextValue: NavigationContextValue = {
    ...state,
    setBreadcrumbs,
    setActiveTab,
    navigateTo,
    goBack,
    toggleMobileDrawer,
    toggleSearch,
    setBottomNavVisibility,
    setHeaderVisibility,
    setUser,
    logout,
    setTheme
  }

  return (
    <NavigationContext.Provider value={contextValue}>
      {children}
    </NavigationContext.Provider>
  )
}

// Hook to use navigation context
export function useNavigation() {
  const context = useContext(NavigationContext)
  
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider')
  }
  
  return context
}

// Hook for breadcrumb management
export function useBreadcrumbs() {
  const { setBreadcrumbs, breadcrumbs } = useNavigation()
  
  const updateBreadcrumbs = useCallback((newBreadcrumbs: BreadcrumbItem[]) => {
    setBreadcrumbs(newBreadcrumbs)
  }, [setBreadcrumbs])
  
  const addBreadcrumb = useCallback((breadcrumb: BreadcrumbItem) => {
    setBreadcrumbs([...breadcrumbs, breadcrumb])
  }, [breadcrumbs, setBreadcrumbs])
  
  const removeBreadcrumb = useCallback((id: string) => {
    setBreadcrumbs(breadcrumbs.filter(bc => bc.id !== id))
  }, [breadcrumbs, setBreadcrumbs])
  
  return {
    breadcrumbs,
    updateBreadcrumbs,
    addBreadcrumb,
    removeBreadcrumb
  }
}

// Hook for responsive navigation
export function useResponsiveNavigation() {
  const [isMobile, setIsMobile] = useState(false)
  const [isTablet, setIsTablet] = useState(false)
  
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768)
      setIsTablet(window.innerWidth >= 768 && window.innerWidth < 1024)
    }
    
    checkScreenSize()
    window.addEventListener('resize', checkScreenSize)
    
    return () => window.removeEventListener('resize', checkScreenSize)
  }, [])
  
  return { isMobile, isTablet, isDesktop: !isMobile && !isTablet }
}

// Hook for PWA-specific navigation features
export function usePWANavigation() {
  const { isPWA, isOnline } = useNavigation()
  const [installPrompt, setInstallPrompt] = useState<any>(null)
  
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])
  
  const installPWA = useCallback(async () => {
    if (!installPrompt) return false
    
    const result = await installPrompt.prompt()
    setInstallPrompt(null)
    
    return result.outcome === 'accepted'
  }, [installPrompt])
  
  return {
    isPWA,
    isOnline,
    canInstall: !!installPrompt,
    installPWA
  }
}

export type { NavigationState, NavigationActions, NavigationContextValue }