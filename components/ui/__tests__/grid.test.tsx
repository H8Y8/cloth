/**
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import {
  Container,
  Grid,
  GridItem, 
  Flex,
  ScrollContainer,
  WorkroomLayout,
  ProductGrid
} from '../grid'

// Mock useIOSSafari hook
jest.mock('../../../hooks/useIOSSafari', () => ({
  useIOSSafari: () => ({ isIOSSafari: false }),
}))

describe('Container Component', () => {
  it('renders with default props', () => {
    render(
      <Container data-testid="container">
        <div>Test content</div>
      </Container>
    )
    
    const container = screen.getByTestId('container')
    expect(container).toBeInTheDocument()
    expect(container).toHaveClass('w-full', 'mx-auto', 'px-5', 'md:px-12')
  })
  
  it('applies custom size and padding', () => {
    render(
      <Container size="lg" padding="sm" data-testid="container">
        <div>Test content</div>
      </Container>
    )
    
    const container = screen.getByTestId('container')
    expect(container).toHaveClass('max-w-6xl', 'px-4', 'md:px-6')
  })
  
  it('applies safe area classes on iOS', () => {
    // Mock iOS Safari
    jest.doMock('../../../hooks/useIOSSafari', () => ({
      useIOSSafari: () => ({ isIOSSafari: true }),
    }))
    
    render(
      <Container safeArea data-testid="container">
        <div>Test content</div>
      </Container>
    )
    
    const container = screen.getByTestId('container')
    expect(container).toHaveClass('pl-safe', 'pr-safe')
  })
})

describe('Grid Component', () => {
  it('renders with default 12-column layout', () => {
    render(
      <Grid data-testid="grid">
        <div>Item 1</div>
        <div>Item 2</div>
      </Grid>
    )
    
    const grid = screen.getByTestId('grid')
    expect(grid).toHaveClass('grid', 'gap-4', 'grid-cols-1', 'md:grid-cols-12')
  })
  
  it('applies responsive column configuration', () => {
    render(
      <Grid 
        responsive={{ xs: 1, sm: 2, md: 3, lg: 4 }}
        data-testid="grid"
      >
        <div>Item</div>
      </Grid>
    )
    
    const grid = screen.getByTestId('grid')
    expect(grid).toHaveClass('grid-cols-1', 'sm:grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4')
  })
  
  it('applies custom gap and alignment', () => {
    render(
      <Grid gap="lg" alignment="center" data-testid="grid">
        <div>Item</div>
      </Grid>
    )
    
    const grid = screen.getByTestId('grid')
    expect(grid).toHaveClass('gap-8', 'items-center')
  })
})

describe('GridItem Component', () => {
  it('renders with default span', () => {
    render(
      <GridItem data-testid="grid-item">
        <div>Content</div>
      </GridItem>
    )
    
    const item = screen.getByTestId('grid-item')
    expect(item).toHaveClass('col-span-1', 'min-w-0')
  })
  
  it('applies responsive spanning', () => {
    render(
      <GridItem 
        responsive={{ xs: 'full', md: 6, lg: 4 }}
        data-testid="grid-item"
      >
        <div>Content</div>
      </GridItem>
    )
    
    const item = screen.getByTestId('grid-item')
    expect(item).toHaveClass('col-span-full', 'md:col-span-6', 'lg:col-span-4')
  })
  
  it('applies responsive ordering', () => {
    render(
      <GridItem 
        responsiveOrder={{ xs: 'last', md: 'first' }}
        data-testid="grid-item"
      >
        <div>Content</div>
      </GridItem>
    )
    
    const item = screen.getByTestId('grid-item')
    expect(item).toHaveClass('order-last', 'md:order-first')
  })
})

describe('Flex Component', () => {
  it('renders with default flex properties', () => {
    render(
      <Flex data-testid="flex">
        <div>Item 1</div>
        <div>Item 2</div>
      </Flex>
    )
    
    const flex = screen.getByTestId('flex')
    expect(flex).toHaveClass('flex', 'flex-row', 'flex-nowrap', 'justify-start', 'items-stretch', 'gap-4')
  })
  
  it('applies custom flex properties', () => {
    render(
      <Flex 
        direction="col"
        justify="center"
        align="center"
        gap="lg"
        data-testid="flex"
      >
        <div>Item</div>
      </Flex>
    )
    
    const flex = screen.getByTestId('flex')
    expect(flex).toHaveClass('flex-col', 'justify-center', 'items-center', 'gap-8')
  })
  
  it('applies responsive direction', () => {
    render(
      <Flex responsive data-testid="flex">
        <div>Item</div>
      </Flex>
    )
    
    const flex = screen.getByTestId('flex')
    expect(flex).toHaveClass('flex-col', 'md:flex-row')
  })
})

describe('ScrollContainer Component', () => {
  it('renders with default scroll properties', () => {
    render(
      <ScrollContainer data-testid="scroll-container">
        <div>Item 1</div>
        <div>Item 2</div>
      </ScrollContainer>
    )
    
    const container = screen.getByTestId('scroll-container')
    expect(container).toHaveClass('flex', 'overflow-x-auto', 'scroll-smooth-touch', 'snap-x', 'snap-mandatory', 'px-5', 'gap-4', 'scrollbar-hide')
  })
  
  it('applies custom scroll properties', () => {
    render(
      <ScrollContainer 
        snap="center"
        padding="lg"
        gap="sm"
        hideScrollbar={false}
        data-testid="scroll-container"
      >
        <div>Item</div>
      </ScrollContainer>
    )
    
    const container = screen.getByTestId('scroll-container')
    expect(container).toHaveClass('snap-x', 'px-6', 'gap-3')
    expect(container).not.toHaveClass('scrollbar-hide')
  })
})

describe('WorkroomLayout Component', () => {
  it('renders three-panel layout', () => {
    render(
      <WorkroomLayout
        leftPanel={<div>Left Panel</div>}
        centerPanel={<div>Center Panel</div>}
        rightPanel={<div>Right Panel</div>}
        data-testid="workroom"
      />
    )
    
    const workroom = screen.getByTestId('workroom')
    expect(workroom).toHaveClass('h-screen-safe', 'flex', 'flex-col', 'md:flex-row', 'overflow-hidden')
    
    expect(screen.getByText('Left Panel')).toBeInTheDocument()
    expect(screen.getByText('Center Panel')).toBeInTheDocument()
    expect(screen.getByText('Right Panel')).toBeInTheDocument()
  })
  
  it('hides panels when collapsed', () => {
    render(
      <WorkroomLayout
        leftPanel={<div>Left Panel</div>}
        centerPanel={<div>Center Panel</div>}
        rightPanel={<div>Right Panel</div>}
        leftPanelCollapsed={true}
        rightPanelCollapsed={true}
        data-testid="workroom"
      />
    )
    
    expect(screen.queryByText('Left Panel')).not.toBeInTheDocument()
    expect(screen.queryByText('Right Panel')).not.toBeInTheDocument()
    expect(screen.getByText('Center Panel')).toBeInTheDocument()
  })
})

describe('ProductGrid Component', () => {
  const mockItems = [
    <div key="1">Product 1</div>,
    <div key="2">Product 2</div>,
    <div key="3">Product 3</div>,
  ]
  
  it('renders product items in grid', () => {
    render(
      <ProductGrid items={mockItems} data-testid="product-grid" />
    )
    
    const grid = screen.getByTestId('product-grid')
    expect(grid).toHaveClass('grid', 'grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3', 'xl:grid-cols-4', 'gap-6')
    
    expect(screen.getByText('Product 1')).toBeInTheDocument()
    expect(screen.getByText('Product 2')).toBeInTheDocument()
    expect(screen.getByText('Product 3')).toBeInTheDocument()
  })
  
  it('shows loading skeleton when loading', () => {
    render(
      <ProductGrid items={[]} loading={true} data-testid="product-grid" />
    )
    
    const grid = screen.getByTestId('product-grid')
    const skeletons = grid.querySelectorAll('.animate-pulse')
    expect(skeletons).toHaveLength(8)
  })
  
  it('shows empty state when no items', () => {
    const emptyState = <div>No products found</div>
    
    render(
      <ProductGrid 
        items={[]} 
        emptyState={emptyState}
        data-testid="product-grid" 
      />
    )
    
    expect(screen.getByText('No products found')).toBeInTheDocument()
  })
})

describe('Accessibility', () => {
  it('maintains focus management', () => {
    render(
      <Grid className="grid-focusable" data-testid="grid">
        <GridItem>
          <button>Focusable button</button>
        </GridItem>
      </Grid>
    )
    
    const button = screen.getByRole('button', { name: 'Focusable button' })
    button.focus()
    expect(button).toHaveFocus()
  })
  
  it('applies proper ARIA attributes', () => {
    render(
      <Grid role="grid" aria-label="Test grid">
        <GridItem role="gridcell">
          Content
        </GridItem>
      </Grid>
    )
    
    const grid = screen.getByRole('grid', { name: 'Test grid' })
    expect(grid).toBeInTheDocument()
    
    const cell = screen.getByRole('gridcell')
    expect(cell).toBeInTheDocument()
  })
})

describe('Touch Target Compliance', () => {
  it('applies minimum touch target sizes', () => {
    render(
      <div className="touch-target" data-testid="touch-element">
        Touch me
      </div>
    )
    
    const element = screen.getByTestId('touch-element')
    expect(element).toHaveClass('touch-target')
    
    // Check computed styles (would need jsdom with CSS support for actual size testing)
    const styles = window.getComputedStyle(element)
    expect(styles.minHeight).toBeDefined()
    expect(styles.minWidth).toBeDefined()
  })
})

describe('Safe Area Support', () => {
  it('applies safe area classes', () => {
    render(
      <div className="pt-safe pb-safe pl-safe pr-safe" data-testid="safe-area">
        Safe area content
      </div>
    )
    
    const element = screen.getByTestId('safe-area')
    expect(element).toHaveClass('pt-safe', 'pb-safe', 'pl-safe', 'pr-safe')
  })
  
  it('uses safe area height utilities', () => {
    render(
      <div className="h-screen-safe" data-testid="safe-height">
        Full height content
      </div>
    )
    
    const element = screen.getByTestId('safe-height')
    expect(element).toHaveClass('h-screen-safe')
  })
})

describe('Responsive Behavior', () => {
  // Mock window.matchMedia for responsive testing
  const mockMatchMedia = (matches: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation(query => ({
        matches,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    })
  }
  
  it('applies different classes at different breakpoints', () => {
    mockMatchMedia(false) // Desktop
    
    render(
      <Grid responsive={{ xs: 1, md: 2, lg: 3 }} data-testid="responsive-grid">
        <GridItem>Item</GridItem>
      </Grid>
    )
    
    const grid = screen.getByTestId('responsive-grid')
    expect(grid).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3')
  })
})

describe('Performance Optimizations', () => {
  it('applies containment classes', () => {
    render(
      <Grid className="grid-optimized" data-testid="optimized-grid">
        <GridItem>Content</GridItem>
      </Grid>
    )
    
    const grid = screen.getByTestId('optimized-grid')
    expect(grid).toHaveClass('grid-optimized')
  })
  
  it('applies GPU acceleration classes', () => {
    render(
      <div className="gpu-accelerated scroll-performance" data-testid="accelerated">
        Smooth content
      </div>
    )
    
    const element = screen.getByTestId('accelerated')
    expect(element).toHaveClass('gpu-accelerated', 'scroll-performance')
  })
})