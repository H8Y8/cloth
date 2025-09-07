'use client'

/**
 * Mobile Navigation Drawer Component
 * Slide-out menu for secondary navigation and settings
 * Fallback navigation when bottom nav isn't sufficient
 */

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  XIcon,
  HomeIcon,
  CameraIcon,
  HeartIcon,
  SettingsIcon,
  UserIcon,
  HelpCircleIcon,
  ShieldIcon,
  LogOutIcon,
  ChevronRightIcon,
  GlobeIcon,
  MoonIcon,
  SunIcon
} from 'lucide-react'

interface DrawerSection {
  id: string
  title?: string
  items: DrawerItem[]
}

interface DrawerItem {
  id: string
  label: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  onClick?: () => void
  badge?: {
    text: string
    color?: 'primary' | 'danger' | 'warning' | 'success'
  }
  external?: boolean
  disabled?: boolean
  divider?: boolean
  hasChevron?: boolean
}

interface MobileDrawerProps {
  isOpen: boolean
  onClose: () => void
  sections?: DrawerSection[]
  user?: {
    name: string
    email: string
    avatar?: string
  } | null
  onThemeToggle?: () => void
  theme?: 'light' | 'dark' | 'auto'
  className?: string
}

const DEFAULT_SECTIONS: DrawerSection[] = [
  {
    id: 'main',
    items: [
      { id: 'home', label: 'Home', href: '/', icon: HomeIcon },
      { id: 'tryon', label: 'Virtual Try-On', href: '/tryon', icon: CameraIcon },
      { id: 'collections', label: 'My Collections', href: '/collections', icon: HeartIcon },
      { id: 'profile', label: 'Profile', href: '/profile', icon: UserIcon, hasChevron: true }
    ]
  },
  {
    id: 'support',
    title: 'Support',
    items: [
      { id: 'help', label: 'Help Center', href: '/help', icon: HelpCircleIcon, hasChevron: true },
      { id: 'privacy', label: 'Privacy Policy', href: '/privacy', icon: ShieldIcon, external: true },
      { id: 'language', label: 'Language', icon: GlobeIcon, hasChevron: true, 
        onClick: () => console.log('Language picker') }
    ]
  },
  {
    id: 'account',
    items: [
      { id: 'settings', label: 'Settings', href: '/settings', icon: SettingsIcon, hasChevron: true },
      { id: 'logout', label: 'Sign Out', icon: LogOutIcon, onClick: () => console.log('Logout'), divider: true }
    ]
  }
]

export function MobileDrawer({
  isOpen,
  onClose,
  sections = DEFAULT_SECTIONS,
  user,
  onThemeToggle,
  theme = 'auto',
  className = ''
}: MobileDrawerProps) {
  const pathname = usePathname()
  const drawerRef = useRef<HTMLDivElement>(null)
  const [focusTrapRef, setFocusTrapRef] = useState<HTMLElement | null>(null)

  // Focus management for accessibility
  useEffect(() => {
    if (isOpen && drawerRef.current) {
      const firstFocusable = drawerRef.current.querySelector(
        'button:not([disabled]), a[href]:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ) as HTMLElement
      
      if (firstFocusable) {
        firstFocusable.focus()
      }
      
      setFocusTrapRef(drawerRef.current)
    }
  }, [isOpen])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return

      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }

    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const isActiveRoute = (href?: string) => {
    if (!href) return false
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  const getBadgeColor = (color?: string) => {
    switch (color) {
      case 'danger': return 'bg-danger text-white'
      case 'warning': return 'bg-warning text-white'
      case 'success': return 'bg-success text-white'
      case 'primary':
      default: return 'bg-primary text-white'
    }
  }

  const getThemeIcon = () => {
    switch (theme) {
      case 'light': return SunIcon
      case 'dark': return MoonIcon
      default: return SunIcon // Auto mode shows current preference
    }
  }

  const ThemeIcon = getThemeIcon()

  const drawerVariants = {
    closed: {
      x: '-100%',
      transition: {
        type: 'spring',
        damping: 25,
        stiffness: 200,
        duration: 0.3
      }
    },
    open: {
      x: 0,
      transition: {
        type: 'spring',
        damping: 25,
        stiffness: 200,
        duration: 0.3
      }
    }
  }

  const overlayVariants = {
    closed: { opacity: 0 },
    open: { opacity: 1 }
  }

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={overlayVariants}
            className="fixed inset-0 z-modal bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer */}
          <motion.div
            ref={drawerRef}
            initial="closed"
            animate="open"
            exit="closed"
            variants={drawerVariants}
            className={`
              fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] z-modal
              bg-surface border-r border-border shadow-2xl
              flex flex-col overflow-hidden ${className}
            `}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border pt-safe">
              <div className="flex items-center space-x-3">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={`${user.name} avatar`}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                    <UserIcon className="w-5 h-5 text-primary" />
                  </div>
                )}
                
                <div className="flex-1 min-w-0">
                  {user ? (
                    <>
                      <p className="font-medium text-foreground truncate">
                        {user.name}
                      </p>
                      <p className="text-sm text-neutral-500 truncate">
                        {user.email}
                      </p>
                    </>
                  ) : (
                    <p className="text-neutral-500">
                      Welcome
                    </p>
                  )}
                </div>
              </div>

              <button
                onClick={onClose}
                className="
                  p-2 -mr-2 text-neutral-500 hover:text-foreground
                  rounded-lg hover:bg-neutral-100 transition-colors duration-fast
                  touch-target
                "
                aria-label="Close navigation menu"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Content */}
            <div className="flex-1 overflow-y-auto overscroll-contain py-2">
              {sections.map((section) => (
                <div key={section.id} className="px-2 mb-6 last:mb-2">
                  {/* Section Title */}
                  {section.title && (
                    <h3 className="px-3 py-2 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {section.title}
                    </h3>
                  )}

                  {/* Section Items */}
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const isActive = isActiveRoute(item.href)
                      const IconComponent = item.icon

                      // Render divider
                      if (item.divider) {
                        return (
                          <div key={`${item.id}-divider`} className="border-t border-border my-2" />
                        )
                      }

                      // Render link or button
                      const itemContent = (
                        <div
                          className={`
                            flex items-center space-x-3 px-3 py-3 rounded-lg
                            transition-all duration-fast ease-ios min-h-touch
                            ${isActive
                              ? 'bg-primary/10 text-primary border border-primary/20'
                              : 'text-neutral-700 hover:bg-neutral-100 hover:text-foreground'
                            }
                            ${item.disabled ? 'opacity-50 pointer-events-none' : ''}
                          `}
                        >
                          <IconComponent className="w-5 h-5 flex-shrink-0" />
                          <span className="font-medium flex-1 truncate">
                            {item.label}
                          </span>
                          
                          {/* Badge */}
                          {item.badge && (
                            <span 
                              className={`
                                px-2 py-1 text-xs font-medium rounded-full
                                ${getBadgeColor(item.badge.color)}
                              `}
                            >
                              {item.badge.text}
                            </span>
                          )}

                          {/* Chevron */}
                          {item.hasChevron && (
                            <ChevronRightIcon className="w-4 h-4 text-neutral-400" />
                          )}
                        </div>
                      )

                      if (item.href) {
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            className="block focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 rounded-lg"
                            target={item.external ? '_blank' : undefined}
                            rel={item.external ? 'noopener noreferrer' : undefined}
                            onClick={onClose}
                          >
                            {itemContent}
                          </Link>
                        )
                      } else {
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              item.onClick?.()
                              if (!item.hasChevron) onClose() // Don't close if it opens a submenu
                            }}
                            className="w-full text-left focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 rounded-lg"
                          >
                            {itemContent}
                          </button>
                        )
                      }
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="border-t border-border p-4 pb-safe space-y-3">
              {/* Theme Toggle */}
              {onThemeToggle && (
                <button
                  onClick={onThemeToggle}
                  className="
                    flex items-center space-x-3 w-full px-3 py-2 rounded-lg
                    text-neutral-700 hover:bg-neutral-100 hover:text-foreground
                    transition-colors duration-fast min-h-touch
                  "
                >
                  <ThemeIcon className="w-5 h-5" />
                  <span className="font-medium">
                    {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                  </span>
                </button>
              )}

              {/* App Version */}
              <div className="text-xs text-neutral-500 px-3">
                Version 1.0.0 • Virtual Try-On MVP
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export type { MobileDrawerProps, DrawerSection, DrawerItem }