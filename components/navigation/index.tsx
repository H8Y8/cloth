/**
 * Navigation Components Index
 * Export all navigation components and utilities
 */

// Core Components
export { SkipLinks } from './skip-links'
export { Breadcrumb, generateBreadcrumbs, BREADCRUMB_PATTERNS } from './breadcrumb'
export { DesktopHeader } from './desktop-header'
export { MobileBottomNav, updateTabBadge, TAB_CONFIGS } from './mobile-bottom-nav'
export { MobileDrawer } from './mobile-drawer'
export { ProgressNav, STEP_CONFIGS } from './progress-nav'

// Provider and Hooks
export { 
  NavigationProvider, 
  useNavigation, 
  useBreadcrumbs, 
  useResponsiveNavigation,
  usePWANavigation 
} from './navigation-provider'

// Types
export type { SkipLink, SkipLinksProps } from './skip-links'
export type { BreadcrumbItem, BreadcrumbProps } from './breadcrumb'
export type { DesktopHeaderProps, NavigationItem, UserMenuAction } from './desktop-header'
export type { TabItem, MobileBottomNavProps } from './mobile-bottom-nav'
export type { MobileDrawerProps, DrawerSection, DrawerItem } from './mobile-drawer'
export type { ProgressNavProps, ProgressStep } from './progress-nav'
export type { 
  NavigationState, 
  NavigationActions, 
  NavigationContextValue 
} from './navigation-provider'

// Utility Functions and Constants
export const NAVIGATION_ROUTES = {
  HOME: '/',
  TRYON: '/tryon',
  COLLECTIONS: '/collections',
  PROFILE: '/profile',
  SETTINGS: '/settings',
  HELP: '/help',
  PRIVACY: '/privacy',
  PRICING: '/pricing',
  TUTORIAL: '/tutorial'
} as const

export const NAVIGATION_LABELS = {
  [NAVIGATION_ROUTES.HOME]: 'Home',
  [NAVIGATION_ROUTES.TRYON]: 'Virtual Try-On',
  [NAVIGATION_ROUTES.COLLECTIONS]: 'My Collections',
  [NAVIGATION_ROUTES.PROFILE]: 'Profile',
  [NAVIGATION_ROUTES.SETTINGS]: 'Settings',
  [NAVIGATION_ROUTES.HELP]: 'Help Center',
  [NAVIGATION_ROUTES.PRIVACY]: 'Privacy Policy',
  [NAVIGATION_ROUTES.PRICING]: 'Pricing',
  [NAVIGATION_ROUTES.TUTORIAL]: 'Tutorial'
} as const

// Accessibility Constants
export const ARIA_LABELS = {
  SKIP_TO_MAIN: 'Skip to main content',
  SKIP_TO_NAV: 'Skip to navigation',
  MAIN_NAV: 'Main navigation',
  BREADCRUMB_NAV: 'Breadcrumb navigation',
  PROGRESS_NAV: 'Progress navigation',
  USER_MENU: 'User account menu',
  MOBILE_MENU: 'Mobile navigation menu',
  SEARCH: 'Search',
  NOTIFICATIONS: 'Notifications',
  CLOSE_MENU: 'Close menu',
  OPEN_MENU: 'Open menu'
} as const

// Screen Size Breakpoints
export const BREAKPOINTS = {
  MOBILE: 768,
  TABLET: 1024,
  DESKTOP: 1280
} as const

// Touch Target Sizes (for accessibility compliance)
export const TOUCH_TARGETS = {
  MINIMUM: 44, // iOS minimum
  COMFORTABLE: 48, // Android recommended
  LARGE: 56 // Large touch targets for primary actions
} as const