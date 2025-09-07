'use client'

import { forwardRef, HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
import { useIOSSafari } from '../../hooks/useIOSSafari'

// =============================================================================
// BREAKPOINT SYSTEM
// xs: 360px, sm: 480px, md: 768px, lg: 1024px, xl: 1280px, 2xl: 1536px
// =============================================================================

// Container component with responsive widths
const containerVariants = cva(
  'w-full mx-auto px-5 md:px-12', // Mobile: 20px (5 * 4px), Desktop: 96px (12 * 8px)
  {
    variants: {
      size: {
        default: 'max-w-none md:max-w-[720px] lg:max-w-[960px] xl:max-w-[1140px] 2xl:max-w-[1320px]',
        full: 'max-w-none',
        sm: 'max-w-2xl',
        md: 'max-w-4xl', 
        lg: 'max-w-6xl',
        xl: 'max-w-7xl',
      },
      padding: {
        none: 'px-0',
        sm: 'px-4 md:px-6',
        default: 'px-5 md:px-12', // Mobile: 20px, Desktop: 96px (task requirement)
        lg: 'px-6 md:px-16',
        xl: 'px-8 md:px-20',
      },
      safeArea: {
        true: 'pl-safe pr-safe',
        false: '',
      },
    },
    defaultVariants: {
      size: 'default',
      padding: 'default',
      safeArea: false,
    },
  }
)

export interface ContainerProps 
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof containerVariants> {
  safeArea?: boolean
}

const Container = forwardRef<HTMLDivElement, ContainerProps>(
  ({ className, size, padding, safeArea, ...props }, ref) => {
    const { isIOSSafari } = useIOSSafari()
    
    return (
      <div
        ref={ref}
        className={cn(
          containerVariants({ size, padding, safeArea: safeArea || isIOSSafari }),
          className
        )}
        {...props}
      />
    )
  }
)
Container.displayName = 'Container'

// =============================================================================
// GRID SYSTEM
// 12-column desktop, single column mobile with horizontal scroll support
// =============================================================================

const gridVariants = cva(
  'grid gap-4 w-full',
  {
    variants: {
      cols: {
        1: 'grid-cols-1',
        2: 'grid-cols-1 md:grid-cols-2',
        3: 'grid-cols-1 md:grid-cols-3',
        4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
        6: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6',
        12: 'grid-cols-1 md:grid-cols-12', // Full 12-column system
      },
      gap: {
        none: 'gap-0',
        xs: 'gap-1',
        sm: 'gap-2', 
        default: 'gap-4', // 16px
        md: 'gap-6', // 24px - card internal spacing requirement
        lg: 'gap-8', // 32px
        xl: 'gap-12', // 48px
      },
      alignment: {
        start: 'items-start',
        center: 'items-center',
        end: 'items-end',
        stretch: 'items-stretch',
      },
    },
    defaultVariants: {
      cols: 12,
      gap: 'default',
      alignment: 'stretch',
    },
  }
)

export interface GridProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof gridVariants> {
  // Support for responsive column definitions
  responsive?: {
    xs?: number
    sm?: number  
    md?: number
    lg?: number
    xl?: number
    '2xl'?: number
  }
}

const Grid = forwardRef<HTMLDivElement, GridProps>(
  ({ className, cols, gap, alignment, responsive, style, ...props }, ref) => {
    let responsiveClasses = ''
    
    // Build responsive grid classes if provided
    if (responsive) {
      const breakpoints = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
      responsiveClasses = breakpoints
        .map(bp => {
          const colCount = responsive[bp]
          if (!colCount) return ''
          
          const prefix = bp === 'xs' ? '' : `${bp}:`
          return `${prefix}grid-cols-${colCount}`
        })
        .filter(Boolean)
        .join(' ')
    }
    
    return (
      <div
        ref={ref}
        className={cn(
          gridVariants({ cols, gap, alignment }),
          responsiveClasses,
          className
        )}
        style={style}
        {...props}
      />
    )
  }
)
Grid.displayName = 'Grid'

// =============================================================================
// GRID ITEM COMPONENT
// Supports column spanning and responsive behavior
// =============================================================================

const gridItemVariants = cva(
  'min-w-0', // Prevent overflow issues
  {
    variants: {
      span: {
        1: 'col-span-1',
        2: 'col-span-2', 
        3: 'col-span-3',
        4: 'col-span-4',
        5: 'col-span-5',
        6: 'col-span-6',
        7: 'col-span-7',
        8: 'col-span-8',
        9: 'col-span-9',
        10: 'col-span-10',
        11: 'col-span-11',
        12: 'col-span-12',
        full: 'col-span-full',
      },
      order: {
        first: 'order-first',
        last: 'order-last',
        none: 'order-none',
        1: 'order-1',
        2: 'order-2', 
        3: 'order-3',
        4: 'order-4',
        5: 'order-5',
        6: 'order-6',
        7: 'order-7',
        8: 'order-8',
        9: 'order-9',
        10: 'order-10',
        11: 'order-11',
        12: 'order-12',
      },
    },
    defaultVariants: {
      span: 1,
      order: 'none',
    },
  }
)

export interface GridItemProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof gridItemVariants> {
  // Responsive column spanning
  responsive?: {
    xs?: number
    sm?: number
    md?: number 
    lg?: number
    xl?: number
    '2xl'?: number
  }
  // Responsive ordering
  responsiveOrder?: {
    xs?: number | 'first' | 'last' | 'none'
    sm?: number | 'first' | 'last' | 'none'
    md?: number | 'first' | 'last' | 'none'
    lg?: number | 'first' | 'last' | 'none'
    xl?: number | 'first' | 'last' | 'none'
    '2xl'?: number | 'first' | 'last' | 'none'
  }
}

const GridItem = forwardRef<HTMLDivElement, GridItemProps>(
  ({ className, span, order, responsive, responsiveOrder, ...props }, ref) => {
    let responsiveSpanClasses = ''
    let responsiveOrderClasses = ''
    
    // Build responsive span classes
    if (responsive) {
      const breakpoints = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
      responsiveSpanClasses = breakpoints
        .map(bp => {
          const spanCount = responsive[bp]
          if (!spanCount) return ''
          
          const prefix = bp === 'xs' ? '' : `${bp}:`
          return spanCount === 'full' ? `${prefix}col-span-full` : `${prefix}col-span-${spanCount}`
        })
        .filter(Boolean)
        .join(' ')
    }
    
    // Build responsive order classes  
    if (responsiveOrder) {
      const breakpoints = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
      responsiveOrderClasses = breakpoints
        .map(bp => {
          const orderValue = responsiveOrder[bp]
          if (!orderValue) return ''
          
          const prefix = bp === 'xs' ? '' : `${bp}:`
          if (typeof orderValue === 'string') {
            return `${prefix}order-${orderValue}`
          }
          return `${prefix}order-${orderValue}`
        })
        .filter(Boolean)
        .join(' ')
    }
    
    return (
      <div
        ref={ref}
        className={cn(
          gridItemVariants({ span, order }),
          responsiveSpanClasses,
          responsiveOrderClasses,
          className
        )}
        {...props}
      />
    )
  }
)
GridItem.displayName = 'GridItem'

// =============================================================================
// FLEXBOX UTILITIES FOR COMPLEX LAYOUTS
// =============================================================================

const flexVariants = cva(
  'flex',
  {
    variants: {
      direction: {
        row: 'flex-row',
        'row-reverse': 'flex-row-reverse',
        col: 'flex-col',
        'col-reverse': 'flex-col-reverse',
      },
      wrap: {
        nowrap: 'flex-nowrap',
        wrap: 'flex-wrap',
        'wrap-reverse': 'flex-wrap-reverse',
      },
      justify: {
        start: 'justify-start',
        end: 'justify-end', 
        center: 'justify-center',
        between: 'justify-between',
        around: 'justify-around',
        evenly: 'justify-evenly',
      },
      align: {
        start: 'items-start',
        end: 'items-end',
        center: 'items-center', 
        baseline: 'items-baseline',
        stretch: 'items-stretch',
      },
      gap: {
        none: 'gap-0',
        xs: 'gap-1',
        sm: 'gap-2',
        default: 'gap-4',
        md: 'gap-6',
        lg: 'gap-8',
        xl: 'gap-12',
      },
    },
    defaultVariants: {
      direction: 'row',
      wrap: 'nowrap',
      justify: 'start',
      align: 'stretch',
      gap: 'default',
    },
  }
)

export interface FlexProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof flexVariants> {
  responsive?: boolean
}

const Flex = forwardRef<HTMLDivElement, FlexProps>(
  ({ className, direction, wrap, justify, align, gap, responsive = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          flexVariants({ direction, wrap, justify, align, gap }),
          responsive && 'flex-col md:flex-row', // Mobile-first responsive
          className
        )}
        {...props}
      />
    )
  }
)
Flex.displayName = 'Flex'

// =============================================================================
// HORIZONTAL SCROLL COMPONENT FOR MOBILE
// =============================================================================

const scrollContainerVariants = cva(
  'flex overflow-x-auto scroll-smooth-touch pb-2',
  {
    variants: {
      snap: {
        none: '',
        start: 'snap-x snap-mandatory',
        center: 'snap-x snap-mandatory [&>*]:snap-center',
      },
      padding: {
        none: '',
        sm: 'px-4',
        default: 'px-5', // Match container padding
        lg: 'px-6',
      },
      gap: {
        none: 'gap-0',
        xs: 'gap-2',
        sm: 'gap-3',
        default: 'gap-4',
        md: 'gap-6',
        lg: 'gap-8',
      },
      hideScrollbar: {
        true: 'scrollbar-hide',
        false: '',
      },
    },
    defaultVariants: {
      snap: 'start',
      padding: 'default', 
      gap: 'default',
      hideScrollbar: true,
    },
  }
)

export interface ScrollContainerProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof scrollContainerVariants> {
  // Minimum item width for horizontal scrolling
  itemMinWidth?: string
}

const ScrollContainer = forwardRef<HTMLDivElement, ScrollContainerProps>(
  ({ className, snap, padding, gap, hideScrollbar, itemMinWidth = '280px', children, style, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(scrollContainerVariants({ snap, padding, gap, hideScrollbar }), className)}
        style={{
          ...style,
          // Set minimum width for child items
          '--item-min-width': itemMinWidth,
        } as React.CSSProperties}
        {...props}
      >
        <div className="flex gap-inherit" style={{ minWidth: 'max-content' }}>
          {children}
        </div>
      </div>
    )
  }
)
ScrollContainer.displayName = 'ScrollContainer'

// =============================================================================
// SPECIALIZED LAYOUTS FOR VIRTUAL TRY-ON APP
// =============================================================================

// Three-panel layout for Experience Workroom
export interface WorkroomLayoutProps extends HTMLAttributes<HTMLDivElement> {
  leftPanel?: React.ReactNode
  centerPanel?: React.ReactNode  
  rightPanel?: React.ReactNode
  leftPanelCollapsed?: boolean
  rightPanelCollapsed?: boolean
}

const WorkroomLayout = forwardRef<HTMLDivElement, WorkroomLayoutProps>(
  ({ 
    className, 
    leftPanel, 
    centerPanel, 
    rightPanel, 
    leftPanelCollapsed = false,
    rightPanelCollapsed = false,
    ...props 
  }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'h-screen-safe flex flex-col md:flex-row overflow-hidden bg-background',
          className
        )}
        {...props}
      >
        {/* Left Panel - Workflow */}
        {leftPanel && !leftPanelCollapsed && (
          <div className="w-full md:w-80 lg:w-96 bg-surface border-b md:border-b-0 md:border-r border-border flex-shrink-0 overflow-y-auto">
            <div className="p-6" style={{ paddingTop: 'max(1.5rem, var(--safe-area-top))' }}>
              {leftPanel}
            </div>
          </div>
        )}
        
        {/* Center Panel - Preview */}
        <div className="flex-1 flex flex-col overflow-hidden bg-neutral-50">
          <div className="flex-1 overflow-auto p-4 md:p-8">
            {centerPanel}
          </div>
        </div>
        
        {/* Right Panel - Properties */}
        {rightPanel && !rightPanelCollapsed && (
          <div className="w-full md:w-80 lg:w-96 bg-surface border-t md:border-t-0 md:border-l border-border flex-shrink-0 overflow-y-auto">
            <div className="p-6" style={{ paddingBottom: 'max(1.5rem, var(--safe-area-bottom))' }}>
              {rightPanel}
            </div>
          </div>
        )}
      </div>
    )
  }
)
WorkroomLayout.displayName = 'WorkroomLayout'

// Product grid for collections/results
export interface ProductGridProps extends HTMLAttributes<HTMLDivElement> {
  items: React.ReactNode[]
  loading?: boolean
  emptyState?: React.ReactNode
}

const ProductGrid = forwardRef<HTMLDivElement, ProductGridProps>(
  ({ className, items, loading, emptyState, ...props }, ref) => {
    if (loading) {
      return (
        <div ref={ref} className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6', className)} {...props}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-portrait bg-neutral-200 animate-pulse rounded-xl" />
          ))}
        </div>
      )
    }

    if (!items.length && emptyState) {
      return (
        <div ref={ref} className={cn('flex items-center justify-center min-h-64', className)} {...props}>
          {emptyState}
        </div>
      )
    }

    return (
      <div
        ref={ref}
        className={cn(
          'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
          className
        )}
        {...props}
      >
        {items}
      </div>
    )
  }
)
ProductGrid.displayName = 'ProductGrid'

// =============================================================================
// EXPORTS
// =============================================================================

export {
  Container,
  Grid, 
  GridItem,
  Flex,
  ScrollContainer,
  WorkroomLayout,
  ProductGrid,
  containerVariants,
  gridVariants,
  gridItemVariants,
  flexVariants,
  scrollContainerVariants,
}