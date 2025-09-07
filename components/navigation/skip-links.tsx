'use client'

/**
 * Skip Links Component for Navigation Accessibility
 * Provides keyboard users quick access to main content areas
 * WCAG 2.2 AA compliant with proper focus management
 */

import { useEffect, useRef } from 'react'
import Link from 'next/link'

interface SkipLink {
  href: string
  label: string
  id: string
}

interface SkipLinksProps {
  links?: SkipLink[]
  className?: string
}

const DEFAULT_SKIP_LINKS: SkipLink[] = [
  {
    href: '#main-content',
    label: 'Skip to main content',
    id: 'skip-to-main'
  },
  {
    href: '#main-navigation',
    label: 'Skip to navigation',
    id: 'skip-to-nav'
  },
  {
    href: '#search',
    label: 'Skip to search',
    id: 'skip-to-search'
  },
  {
    href: '#footer',
    label: 'Skip to footer',
    id: 'skip-to-footer'
  }
]

export function SkipLinks({ links = DEFAULT_SKIP_LINKS, className = '' }: SkipLinksProps) {
  const skipLinksRef = useRef<HTMLDivElement>(null)

  // Handle keyboard focus and screen reader announcements
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Show skip links on first Tab press
      if (event.key === 'Tab' && !event.shiftKey) {
        const skipLinks = skipLinksRef.current
        if (skipLinks) {
          const firstSkipLink = skipLinks.querySelector('a') as HTMLAnchorElement
          if (firstSkipLink && document.activeElement === document.body) {
            firstSkipLink.focus()
          }
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSkipClick = (href: string) => {
    // Find target element and focus it
    const targetElement = document.querySelector(href) as HTMLElement
    if (targetElement) {
      // Make element focusable if it's not already
      if (!targetElement.hasAttribute('tabindex')) {
        targetElement.setAttribute('tabindex', '-1')
      }
      
      targetElement.focus()
      
      // Scroll to element with smooth behavior
      targetElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })

      // Remove tabindex after a short delay to preserve normal tab flow
      setTimeout(() => {
        if (targetElement.getAttribute('tabindex') === '-1') {
          targetElement.removeAttribute('tabindex')
        }
      }, 1000)
    }
  }

  return (
    <div
      ref={skipLinksRef}
      className={`
        fixed top-0 left-0 right-0 z-skipLink bg-primary text-white
        transform -translate-y-full transition-transform duration-fast ease-ios
        focus-within:translate-y-0
        ${className}
      `}
      role="navigation"
      aria-label="Skip links"
    >
      <ul className="flex flex-wrap gap-2 p-2 container mx-auto">
        {links.map(({ href, label, id }) => (
          <li key={id}>
            <Link
              href={href}
              className="
                inline-block px-4 py-2 rounded-md bg-primary-600 text-white
                text-sm font-medium no-underline
                focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2
                focus:ring-offset-primary-600 focus:bg-primary-700
                hover:bg-primary-700 active:bg-primary-800
                transition-colors duration-fast
                touch-target
              "
              onClick={(e) => {
                e.preventDefault()
                handleSkipClick(href)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleSkipClick(href)
                }
              }}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Export types for use in other components
export type { SkipLink, SkipLinksProps }