'use client'

/**
 * App Layout Component
 * Main layout wrapper that combines all navigation components
 * Handles responsive navigation switching and global layout management
 */

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MenuIcon } from 'lucide-react'

// Import navigation components
import { SkipLinks } from './skip-links'
import { DesktopHeader } from './desktop-header'
import { MobileBottomNav } from './mobile-bottom-nav'
import { MobileDrawer } from './mobile-drawer'
import { Breadcrumb } from './breadcrumb'
import { useNavigation, useResponsiveNavigation } from './navigation-provider'

interface AppLayoutProps {
  children: React.ReactNode
  showBreadcrumbs?: boolean
  hideNavigation?: boolean
  fullscreen?: boolean
  className?: string
}

export function AppLayout({
  children,
  showBreadcrumbs = true,
  hideNavigation = false,
  fullscreen = false,
  className = ''
}: AppLayoutProps) {
  const {
    user,
    breadcrumbs,
    isMobileDrawerOpen,
    showBottomNav,
    showDesktopHeader,
    isOnline,
    isPWA,
    toggleMobileDrawer,
    toggleSearch,
    logout
  } = useNavigation()
  
  const { isMobile, isTablet, isDesktop } = useResponsiveNavigation()
  const [isScrolled, setIsScrolled] = useState(false)

  // Handle scroll state for header styling
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Prevent body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileDrawerOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }

    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileDrawerOpen])

  const handleLoginClick = () => {
    // Handle login logic
    console.log('Login clicked')
  }

  const handleSearchClick = () => {
    toggleSearch(true)
  }

  // Don't render navigation in fullscreen mode
  if (fullscreen) {
    return (
      <div className={`min-h-screen ${className}`}>
        <SkipLinks />
        <main id="main-content" className="h-full">
          {children}
        </main>
      </div>
    )
  }

  return (
    <div className={`min-h-screen bg-background ${className}`}>
      {/* Skip Links - Always first for accessibility */}
      <SkipLinks />

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="bg-danger text-white text-center py-2 px-4 text-sm font-medium">
          You're currently offline. Some features may be limited.
        </div>
      )}

      {/* Desktop Header */}
      {!hideNavigation && (isDesktop || isTablet) && showDesktopHeader && (
        <DesktopHeader
          user={user}
          onSearchClick={handleSearchClick}
          onLoginClick={handleLoginClick}
          onLogoutClick={logout}
          className={`
            transition-all duration-moderate
            ${isScrolled ? 'shadow-md' : 'shadow-sm'}
          `}
        />
      )}

      {/* Mobile Header - Simplified for mobile */}
      {!hideNavigation && isMobile && (
        <header className="sticky top-0 z-sticky bg-surface/95 backdrop-blur-lg border-b border-border">
          <div className="flex items-center justify-between h-14 px-4 pt-safe">
            <button
              onClick={() => toggleMobileDrawer()}
              className="
                p-2 -ml-2 text-neutral-600 hover:text-foreground
                rounded-lg hover:bg-neutral-100 transition-colors duration-fast
                touch-target
              "
              aria-label="Open menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>

            <h1 className="text-lg font-semibold text-foreground truncate">
              TryOn AI
            </h1>

            <div className="w-10"> {/* Spacer for centering */}</div>
          </div>
        </header>
      )}

      {/* Breadcrumbs */}
      {!hideNavigation && showBreadcrumbs && breadcrumbs.length > 0 && (
        <div className={`
          ${isMobile ? 'px-4 py-3' : 'container mx-auto px-container-md py-4'}
          border-b border-border bg-surface/50
        `}>
          <Breadcrumb 
            items={breadcrumbs}
            maxItems={isMobile ? 3 : 5}
          />
        </div>
      )}

      {/* Main Content Area */}
      <main 
        id="main-content"
        className={`
          flex-1 relative
          ${!hideNavigation && isMobile && showBottomNav ? 'pb-20' : ''}
          ${!hideNavigation && isMobile ? 'pt-0' : ''}
        `}
        role="main"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key="main-content"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ 
              duration: 0.2,
              ease: [0.4, 0.0, 0.2, 1]
            }}
            className="min-h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation */}
      {!hideNavigation && isMobile && showBottomNav && (
        <MobileBottomNav
          showLabels={!isPWA} // Hide labels in PWA mode for cleaner look
          hapticFeedback={true}
        />
      )}

      {/* Mobile Navigation Drawer */}
      {!hideNavigation && isMobile && (
        <MobileDrawer
          isOpen={isMobileDrawerOpen}
          onClose={() => toggleMobileDrawer(false)}
          user={user}
          onThemeToggle={() => {
            // Handle theme toggle
            console.log('Theme toggle')
          }}
        />
      )}

      {/* PWA Install Prompt */}
      {/* This would be implemented based on PWA requirements */}

      {/* Global Search Modal */}
      {/* This would be implemented as needed */}

      {/* Footer - Only on desktop */}
      {!hideNavigation && isDesktop && (
        <footer 
          id="footer"
          className="mt-auto border-t border-border bg-surface/50"
        >
          <div className="container mx-auto px-container-md py-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div>
                <h3 className="font-semibold text-foreground mb-4">
                  TryOn AI
                </h3>
                <p className="text-sm text-neutral-600 mb-4">
                  Virtual clothing try-on powered by advanced AI technology.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-foreground mb-3">Product</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="/tutorial" className="text-neutral-600 hover:text-foreground transition-colors">Tutorial</a></li>
                  <li><a href="/pricing" className="text-neutral-600 hover:text-foreground transition-colors">Pricing</a></li>
                  <li><a href="/api" className="text-neutral-600 hover:text-foreground transition-colors">API</a></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-foreground mb-3">Support</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="/help" className="text-neutral-600 hover:text-foreground transition-colors">Help Center</a></li>
                  <li><a href="/contact" className="text-neutral-600 hover:text-foreground transition-colors">Contact</a></li>
                  <li><a href="/community" className="text-neutral-600 hover:text-foreground transition-colors">Community</a></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-foreground mb-3">Legal</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="/privacy" className="text-neutral-600 hover:text-foreground transition-colors">Privacy Policy</a></li>
                  <li><a href="/terms" className="text-neutral-600 hover:text-foreground transition-colors">Terms of Service</a></li>
                  <li><a href="/cookies" className="text-neutral-600 hover:text-foreground transition-colors">Cookie Policy</a></li>
                </ul>
              </div>
            </div>
            
            <div className="border-t border-border mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center">
              <p className="text-sm text-neutral-500">
                © 2024 TryOn AI. All rights reserved.
              </p>
              <div className="flex space-x-4 mt-4 sm:mt-0">
                <span className="text-sm text-neutral-500">
                  {isOnline ? 'Online' : 'Offline'} • Version 1.0.0
                </span>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  )
}

export type { AppLayoutProps }