'use client'

/**
 * Mobile Bottom Navigation Component
 * iOS-style tab bar with 5-tab system and active states
 * Optimized for thumb-reach and PWA experience
 */

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  HomeIcon,
  CameraIcon,
  HeartIcon,
  SettingsIcon,
  UserIcon,
  ShoppingBagIcon
} from 'lucide-react'

interface TabItem {
  id: string
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: {
    count?: number
    dot?: boolean
    color?: 'primary' | 'danger' | 'warning' | 'success'
  }
  disabled?: boolean
}

interface MobileBottomNavProps {
  tabs?: TabItem[]
  className?: string
  showLabels?: boolean
  hapticFeedback?: boolean
}

const DEFAULT_TABS: TabItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: HomeIcon
  },
  {
    id: 'experience',
    label: 'Try-On',
    href: '/tryon',
    icon: CameraIcon
  },
  {
    id: 'collections',
    label: 'Collections',
    href: '/collections',
    icon: HeartIcon,
    badge: { dot: true, color: 'primary' }
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    icon: SettingsIcon
  },
  {
    id: 'profile',
    label: 'Profile',
    href: '/profile',
    icon: UserIcon
  }
]

export function MobileBottomNav({
  tabs = DEFAULT_TABS,
  className = '',
  showLabels = true,
  hapticFeedback = true
}: MobileBottomNavProps) {
  const pathname = usePathname()
  const [activeTab, setActiveTab] = useState<string>('')
  const [isPWA, setIsPWA] = useState(false)

  // Detect PWA mode and set active tab
  useEffect(() => {
    // Check if running as PWA
    const isPWAMode = window.matchMedia('(display-mode: standalone)').matches ||
                     (window.navigator as any)?.standalone ||
                     document.referrer.includes('android-app://')
    
    setIsPWA(isPWAMode)

    // Set active tab based on current pathname
    const currentTab = tabs.find(tab => {
      if (tab.href === '/') return pathname === '/'
      return pathname.startsWith(tab.href)
    })
    
    if (currentTab) {
      setActiveTab(currentTab.id)
    }
  }, [pathname, tabs])

  const handleTabClick = (tabId: string) => {
    // Haptic feedback for supported devices
    if (hapticFeedback && 'vibrate' in navigator) {
      navigator.vibrate(10) // Light haptic feedback
    }

    setActiveTab(tabId)
  }

  const getBadgeColor = (color?: string) => {
    switch (color) {
      case 'danger': return 'bg-danger'
      case 'warning': return 'bg-warning'
      case 'success': return 'bg-success'
      case 'primary':
      default: return 'bg-primary'
    }
  }

  return (
    <nav
      className={`
        fixed bottom-0 left-0 right-0 z-sticky
        bg-surface/95 backdrop-blur-lg border-t border-border
        pb-safe ${className}
      `}
      role="tablist"
      aria-label="Main navigation"
    >
      {/* Tab Container */}
      <div className="flex items-center justify-around px-2 pt-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          const IconComponent = tab.icon

          return (
            <Link
              key={tab.id}
              href={tab.href}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              aria-label={tab.label}
              className={`
                relative flex flex-col items-center justify-center
                min-w-0 flex-1 py-2 px-1 rounded-lg
                transition-all duration-fast ease-ios
                focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50
                touch-target ${tab.disabled ? 'pointer-events-none opacity-50' : ''}
                ${isActive 
                  ? 'text-primary' 
                  : 'text-neutral-500 hover:text-neutral-700 active:text-neutral-800'
                }
              `}
              onClick={() => handleTabClick(tab.id)}
            >
              {/* Icon Container with Badge */}
              <div className="relative flex items-center justify-center">
                <IconComponent 
                  className={`
                    w-6 h-6 transition-all duration-fast
                    ${isActive ? 'scale-110' : 'scale-100'}
                  `}
                />
                
                {/* Badge */}
                {tab.badge && (
                  <div 
                    className={`
                      absolute -top-1 -right-1 flex items-center justify-center
                      ${getBadgeColor(tab.badge.color)}
                      ${tab.badge.dot 
                        ? 'w-2 h-2 rounded-full' 
                        : 'min-w-[16px] h-4 px-1 rounded-full'
                      }
                    `}
                    aria-hidden="true"
                  >
                    {!tab.badge.dot && tab.badge.count && (
                      <span className="text-xs font-medium text-white leading-none">
                        {tab.badge.count > 99 ? '99+' : tab.badge.count}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Label */}
              {showLabels && (
                <span 
                  className={`
                    text-xs font-medium mt-1 truncate max-w-full
                    transition-all duration-fast
                    ${isActive ? 'opacity-100' : 'opacity-70'}
                  `}
                >
                  {tab.label}
                </span>
              )}

              {/* Active Tab Indicator */}
              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-0 bg-primary/10 rounded-lg -z-10"
                  initial={false}
                  transition={{ 
                    type: "spring", 
                    bounce: 0.2, 
                    duration: 0.3 
                  }}
                />
              )}
            </Link>
          )
        })}
      </div>

      {/* Home Indicator for iPhone X+ devices */}
      {isPWA && (
        <div className="h-safe-b bg-surface/95" aria-hidden="true" />
      )}
    </nav>
  )
}

// Utility function to update tab badge
export function updateTabBadge(
  tabs: TabItem[], 
  tabId: string, 
  badge?: TabItem['badge']
): TabItem[] {
  return tabs.map(tab => 
    tab.id === tabId ? { ...tab, badge } : tab
  )
}

// Predefined tab configurations
export const TAB_CONFIGS = {
  default: DEFAULT_TABS,
  minimal: [
    { id: 'home', label: 'Home', href: '/', icon: HomeIcon },
    { id: 'tryon', label: 'Try-On', href: '/tryon', icon: CameraIcon },
    { id: 'profile', label: 'Profile', href: '/profile', icon: UserIcon }
  ],
  shopping: [
    { id: 'home', label: 'Home', href: '/', icon: HomeIcon },
    { id: 'tryon', label: 'Try-On', href: '/tryon', icon: CameraIcon },
    { id: 'collections', label: 'Collections', href: '/collections', icon: HeartIcon },
    { id: 'bag', label: 'Bag', href: '/bag', icon: ShoppingBagIcon },
    { id: 'profile', label: 'Profile', href: '/profile', icon: UserIcon }
  ]
} as const

export type { TabItem, MobileBottomNavProps }