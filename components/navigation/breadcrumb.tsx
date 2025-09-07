'use client'

/**
 * Breadcrumb Navigation Component
 * Provides hierarchical navigation context with accessibility features
 * Supports complex navigation flows like Collections > Outfit > Results
 */

import { Fragment } from 'react'
import Link from 'next/link'
import { ChevronRightIcon, HomeIcon } from 'lucide-react'
import { motion } from 'framer-motion'

export interface BreadcrumbItem {
  label: string
  href?: string
  icon?: React.ComponentType<{ className?: string }>
  isCurrentPage?: boolean
  id: string
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  homeHref?: string
  showHome?: boolean
  separator?: React.ReactNode
  className?: string
  maxItems?: number
  'aria-label'?: string
}

export function Breadcrumb({
  items,
  homeHref = '/',
  showHome = true,
  separator,
  className = '',
  maxItems = 4,
  'aria-label': ariaLabel = 'Breadcrumb navigation'
}: BreadcrumbProps) {
  // Combine home item with provided items
  const homeItem: BreadcrumbItem = {
    label: 'Home',
    href: homeHref,
    icon: HomeIcon,
    id: 'home'
  }

  const allItems = showHome ? [homeItem, ...items] : items
  
  // Handle truncation if there are too many items
  const displayItems = allItems.length > maxItems 
    ? [
        allItems[0], // Always show first item (usually home)
        { label: '...', id: 'ellipsis', href: undefined }, // Ellipsis indicator
        ...allItems.slice(-maxItems + 2) // Show last maxItems-2 items
      ]
    : allItems

  const DefaultSeparator = () => (
    <ChevronRightIcon 
      className="w-4 h-4 text-neutral-400 flex-shrink-0"
      aria-hidden="true"
    />
  )

  const SeparatorComponent = separator || <DefaultSeparator />

  return (
    <nav
      className={`flex items-center space-x-1 text-sm ${className}`}
      aria-label={ariaLabel}
    >
      <ol className="flex items-center space-x-1" role="list">
        {displayItems.map((item, index) => {
          const isLast = index === displayItems.length - 1
          const isEllipsis = item.label === '...'
          const isCurrent = item.isCurrentPage || isLast
          const IconComponent = item.icon

          return (
            <Fragment key={`${item.id}-${index}`}>
              <li className="flex items-center space-x-1">
                {/* Breadcrumb Item */}
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ 
                    duration: 0.2, 
                    delay: index * 0.05,
                    ease: [0.4, 0.0, 0.2, 1]
                  }}
                  className="flex items-center space-x-1"
                >
                  {isEllipsis ? (
                    <span 
                      className="text-neutral-400 font-medium px-1"
                      aria-hidden="true"
                    >
                      {item.label}
                    </span>
                  ) : (
                    <>
                      {/* Icon */}
                      {IconComponent && (
                        <IconComponent 
                          className={`w-4 h-4 flex-shrink-0 ${
                            isCurrent 
                              ? 'text-foreground' 
                              : 'text-neutral-500'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      
                      {/* Link or Text */}
                      {item.href && !isCurrent ? (
                        <Link
                          href={item.href}
                          className="
                            font-medium text-neutral-600 hover:text-foreground
                            focus:text-foreground focus:outline-none focus:underline
                            transition-colors duration-fast
                            min-h-touch flex items-center
                          "
                          aria-describedby={`breadcrumb-${item.id}`}
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <span
                          className={`
                            font-medium flex items-center min-h-touch
                            ${isCurrent 
                              ? 'text-foreground' 
                              : 'text-neutral-500'
                            }
                          `}
                          aria-current={isCurrent ? 'page' : undefined}
                          id={`breadcrumb-${item.id}`}
                        >
                          {item.label}
                        </span>
                      )}
                    </>
                  )}
                </motion.div>
              </li>

              {/* Separator */}
              {!isLast && !isEllipsis && (
                <li aria-hidden="true" className="flex items-center">
                  {SeparatorComponent}
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

// Utility function to generate breadcrumbs from pathname
export function generateBreadcrumbs(
  pathname: string, 
  routeMap?: Record<string, string>
): BreadcrumbItem[] {
  const segments = pathname.split('/').filter(Boolean)
  const breadcrumbs: BreadcrumbItem[] = []

  segments.forEach((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/')
    const label = routeMap?.[segment] || 
                  segment.charAt(0).toUpperCase() + 
                  segment.slice(1).replace(/-/g, ' ')

    breadcrumbs.push({
      label,
      href,
      id: segment,
      isCurrentPage: index === segments.length - 1
    })
  })

  return breadcrumbs
}

// Predefined breadcrumb patterns for common flows
export const BREADCRUMB_PATTERNS = {
  tryon: {
    base: [
      { label: 'Try-On', href: '/tryon', id: 'tryon' }
    ],
    upload: [
      { label: 'Try-On', href: '/tryon', id: 'tryon' },
      { label: 'Upload Photo', id: 'upload', isCurrentPage: true }
    ],
    result: [
      { label: 'Try-On', href: '/tryon', id: 'tryon' },
      { label: 'Results', id: 'results', isCurrentPage: true }
    ]
  },
  collections: {
    base: [
      { label: 'Collections', href: '/collections', id: 'collections' }
    ],
    outfit: (outfitName: string) => [
      { label: 'Collections', href: '/collections', id: 'collections' },
      { label: outfitName, id: 'current-outfit', isCurrentPage: true }
    ]
  },
  profile: {
    base: [
      { label: 'Profile', href: '/profile', id: 'profile' }
    ],
    settings: [
      { label: 'Profile', href: '/profile', id: 'profile' },
      { label: 'Settings', id: 'settings', isCurrentPage: true }
    ]
  }
} as const

export type { BreadcrumbProps }