'use client'

/**
 * Desktop Header Navigation Component
 * Top app bar with logo, navigation links, and user actions
 * Optimized for desktop and tablet viewports
 */

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  SearchIcon, 
  UserIcon, 
  MenuIcon,
  ShoppingBagIcon,
  BellIcon,
  LogOutIcon,
  SettingsIcon,
  HeartIcon
} from 'lucide-react'

interface NavigationItem {
  label: string
  href: string
  id: string
  external?: boolean
}

interface UserMenuAction {
  label: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  onClick?: () => void
  id: string
  divider?: boolean
}

interface DesktopHeaderProps {
  logo?: {
    src?: string
    alt: string
    href?: string
    text?: string
  }
  navigation?: NavigationItem[]
  showSearch?: boolean
  user?: {
    name: string
    avatar?: string
    email?: string
  } | null
  onSearchClick?: () => void
  onLoginClick?: () => void
  onLogoutClick?: () => void
  className?: string
  sticky?: boolean
}

const DEFAULT_NAVIGATION: NavigationItem[] = [
  { label: 'Products', href: '/products', id: 'products' },
  { label: 'Pricing', href: '/pricing', id: 'pricing' },
  { label: 'Tutorial', href: '/tutorial', id: 'tutorial' },
  { label: 'Privacy', href: '/privacy', id: 'privacy' }
]

export function DesktopHeader({
  logo = { alt: 'Virtual Try-On', text: 'TryOn AI', href: '/' },
  navigation = DEFAULT_NAVIGATION,
  showSearch = true,
  user,
  onSearchClick,
  onLoginClick,
  onLogoutClick,
  className = '',
  sticky = true
}: DesktopHeaderProps) {
  const pathname = usePathname()
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const userMenuActions: UserMenuAction[] = [
    { label: 'Profile', href: '/profile', icon: UserIcon, id: 'profile' },
    { label: 'Collections', href: '/collections', icon: HeartIcon, id: 'collections' },
    { label: 'Settings', href: '/settings', icon: SettingsIcon, id: 'settings' },
    { label: 'Sign Out', onClick: onLogoutClick, icon: LogOutIcon, id: 'logout', divider: true }
  ]

  const isActiveRoute = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  const handleUserMenuToggle = () => {
    setUserMenuOpen(!userMenuOpen)
  }

  return (
    <header
      className={`
        w-full bg-background/95 backdrop-blur-lg border-b border-border
        ${sticky ? 'sticky top-0' : 'relative'} z-sticky
        transition-all duration-moderate ease-ios
        ${className}
      `}
      role="banner"
    >
      <div className="container mx-auto px-container-md">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo Section */}
          <div className="flex items-center space-x-8">
            <Link
              href={logo.href || '/'}
              className="
                flex items-center space-x-2 text-xl font-bold text-foreground
                hover:text-primary focus:text-primary focus:outline-none
                transition-colors duration-fast
                min-h-touch flex-shrink-0
              "
              aria-label="Go to homepage"
            >
              {logo.src ? (
                <img 
                  src={logo.src} 
                  alt={logo.alt}
                  className="h-8 w-auto"
                />
              ) : (
                <span className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  {logo.text}
                </span>
              )}
            </Link>

            {/* Main Navigation - Hidden on mobile, shown on lg+ */}
            <nav 
              className="hidden lg:flex space-x-8" 
              role="navigation" 
              aria-label="Main navigation"
              id="main-navigation"
            >
              {navigation.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`
                    relative px-3 py-2 text-sm font-medium rounded-md
                    transition-all duration-fast ease-ios min-h-touch flex items-center
                    focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
                    ${isActiveRoute(item.href)
                      ? 'text-primary bg-primary/10'
                      : 'text-neutral-600 hover:text-foreground hover:bg-neutral-100'
                    }
                  `}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                >
                  {item.label}
                  
                  {/* Active indicator */}
                  {isActiveRoute(item.href) && (
                    <motion.div
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                      layoutId="activeTab"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Actions Section */}
          <div className="flex items-center space-x-4">
            {/* Search Button */}
            {showSearch && (
              <button
                onClick={onSearchClick}
                className="
                  p-2 text-neutral-600 hover:text-foreground hover:bg-neutral-100
                  rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
                  transition-all duration-fast touch-target
                "
                aria-label="Search"
                id="search"
              >
                <SearchIcon className="w-5 h-5" />
              </button>
            )}

            {/* Notifications - Only shown when user is logged in */}
            {user && (
              <button
                className="
                  relative p-2 text-neutral-600 hover:text-foreground hover:bg-neutral-100
                  rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
                  transition-all duration-fast touch-target
                "
                aria-label="Notifications"
              >
                <BellIcon className="w-5 h-5" />
                {/* Notification badge */}
                <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full"></span>
              </button>
            )}

            {/* Shopping Bag - Only shown when user is logged in */}
            {user && (
              <Link
                href="/collections"
                className="
                  relative p-2 text-neutral-600 hover:text-foreground hover:bg-neutral-100
                  rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
                  transition-all duration-fast touch-target
                "
                aria-label="View collections"
              >
                <ShoppingBagIcon className="w-5 h-5" />
              </Link>
            )}

            {/* User Menu or Login */}
            {user ? (
              <div className="relative">
                <button
                  onClick={handleUserMenuToggle}
                  className="
                    flex items-center space-x-2 p-2 text-neutral-600 hover:text-foreground
                    hover:bg-neutral-100 rounded-md focus:outline-none focus:ring-2 
                    focus:ring-primary focus:ring-opacity-50 transition-all duration-fast
                    min-h-touch
                  "
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label="User menu"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={`${user.name} avatar`}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-5 h-5" />
                  )}
                  <span className="hidden xl:block text-sm font-medium">
                    {user.name}
                  </span>
                </button>

                {/* User Dropdown Menu */}
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    transition={{ duration: 0.15, ease: [0.4, 0.0, 0.2, 1] }}
                    className="
                      absolute right-0 mt-2 w-64 glass-card rounded-lg shadow-lg
                      py-1 z-dropdown origin-top-right
                    "
                    role="menu"
                    aria-orientation="vertical"
                  >
                    {/* User Info Header */}
                    <div className="px-4 py-3 border-b border-glass-border">
                      <p className="text-sm font-medium text-foreground">
                        {user.name}
                      </p>
                      {user.email && (
                        <p className="text-xs text-neutral-500 truncate">
                          {user.email}
                        </p>
                      )}
                    </div>

                    {/* Menu Actions */}
                    {userMenuActions.map((action) => (
                      <div key={action.id}>
                        {action.divider && (
                          <div className="border-t border-glass-border my-1" />
                        )}
                        
                        {action.href ? (
                          <Link
                            href={action.href}
                            className="
                              flex items-center space-x-3 px-4 py-2 text-sm text-neutral-600
                              hover:text-foreground hover:bg-neutral-100/50 transition-colors
                              duration-fast min-h-touch
                            "
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <action.icon className="w-4 h-4" />
                            <span>{action.label}</span>
                          </Link>
                        ) : (
                          <button
                            onClick={() => {
                              action.onClick?.()
                              setUserMenuOpen(false)
                            }}
                            className="
                              w-full flex items-center space-x-3 px-4 py-2 text-sm text-neutral-600
                              hover:text-foreground hover:bg-neutral-100/50 transition-colors
                              duration-fast text-left min-h-touch
                            "
                            role="menuitem"
                          >
                            <action.icon className="w-4 h-4" />
                            <span>{action.label}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </motion.div>
                )}
              </div>
            ) : (
              <button
                onClick={onLoginClick}
                className="
                  bg-primary text-white px-4 py-2 rounded-md text-sm font-medium
                  hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary
                  focus:ring-opacity-50 transition-all duration-fast min-h-touch
                "
              >
                Start Try-On
              </button>
            )}

            {/* Mobile Menu Button - Hidden on lg+ */}
            <button
              className="lg:hidden p-2 text-neutral-600 hover:text-foreground hover:bg-neutral-100 rounded-md touch-target"
              aria-label="Open mobile menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Click outside to close user menu */}
      {userMenuOpen && (
        <div
          className="fixed inset-0 z-dropdown-1"
          onClick={() => setUserMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </header>
  )
}

export type { DesktopHeaderProps, NavigationItem, UserMenuAction }