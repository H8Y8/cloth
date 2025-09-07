'use client'

import { forwardRef, HTMLAttributes, ReactNode, useState } from 'react'
import { Container, Grid, GridItem, Flex, WorkroomLayout, ProductGrid, ScrollContainer } from '../ui/grid'
import { Button } from '../ui/button'
import { cn } from '../../lib/utils'
import { 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  Bars3Icon,
  XMarkIcon 
} from '@heroicons/react/24/outline'

// =============================================================================
// VIRTUAL TRY-ON SPECIFIC LAYOUTS  
// =============================================================================

// Homepage Layout with 3-step process
export interface HomepageLayoutProps extends HTMLAttributes<HTMLDivElement> {
  hero: ReactNode
  steps: ReactNode[]
  trustIndicators?: ReactNode
  cta?: ReactNode
}

const HomepageLayout = forwardRef<HTMLDivElement, HomepageLayoutProps>(
  ({ hero, steps, trustIndicators, cta, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('min-h-screen bg-background', className)}
        {...props}
      >
        {/* Hero Section */}
        {hero}
        
        {/* How It Works - 3 Steps */}
        <section className="py-16 md:py-24 bg-surface">
          <Container>
            {/* Steps Grid - Single column mobile, 3 columns desktop */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
              {steps.map((step, index) => (
                <div 
                  key={index}
                  className="flex flex-col items-center text-center space-y-4"
                >
                  {/* Step Number */}
                  <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center text-lg font-bold">
                    {index + 1}
                  </div>
                  {step}
                  
                  {/* Connector Arrow (hidden on mobile, shown on desktop) */}
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-6 left-full w-12 text-primary">
                      <ChevronRightIcon className="w-6 h-6 mx-auto" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Container>
        </section>
        
        {/* Trust Indicators */}
        {trustIndicators && (
          <section className="py-12 bg-neutral-50">
            <Container>
              {trustIndicators}
            </Container>
          </section>
        )}
        
        {/* CTA Section */}
        {cta && (
          <section className="py-16 md:py-20 bg-primary text-white">
            <Container>
              <div className="text-center max-w-2xl mx-auto">
                {cta}
              </div>
            </Container>
          </section>
        )}
      </div>
    )
  }
)
HomepageLayout.displayName = 'HomepageLayout'

// =============================================================================
// EXPERIENCE WORKROOM LAYOUT
// Three-panel with collapsible sides
// =============================================================================

export interface ExperienceWorkroomProps extends HTMLAttributes<HTMLDivElement> {
  workflow: ReactNode
  preview: ReactNode
  properties: ReactNode
  leftCollapsed?: boolean
  rightCollapsed?: boolean
  onToggleLeft?: () => void
  onToggleRight?: () => void
}

const ExperienceWorkroom = forwardRef<HTMLDivElement, ExperienceWorkroomProps>(
  ({ 
    workflow,
    preview, 
    properties,
    leftCollapsed = false,
    rightCollapsed = false,
    onToggleLeft,
    onToggleRight,
    className,
    ...props 
  }, ref) => {
    const [mobileLeftOpen, setMobileLeftOpen] = useState(false)
    const [mobileRightOpen, setMobileRightOpen] = useState(false)
    
    return (
      <div
        ref={ref}
        className={cn('h-screen-safe bg-background', className)}
        {...props}
      >
        {/* Mobile Navigation Bar */}
        <div className="md:hidden flex items-center justify-between p-4 bg-surface border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileLeftOpen(true)}
            className="touch-target"
          >
            <Bars3Icon className="w-5 h-5" />
          </Button>
          
          <h1 className="font-semibold">Virtual Try-On</h1>
          
          <Button
            variant="ghost"
            size="icon" 
            onClick={() => setMobileRightOpen(true)}
            className="touch-target"
          >
            <Bars3Icon className="w-5 h-5" />
          </Button>
        </div>
        
        {/* Desktop Three-Panel Layout */}
        <div className="hidden md:flex h-full">
          <WorkroomLayout
            leftPanel={workflow}
            centerPanel={preview}
            rightPanel={properties}
            leftPanelCollapsed={leftCollapsed}
            rightPanelCollapsed={rightCollapsed}
          />
          
          {/* Toggle Buttons */}
          {onToggleLeft && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleLeft}
              className="absolute left-80 lg:left-96 top-1/2 -translate-y-1/2 z-10 touch-target"
            >
              {leftCollapsed ? (
                <ChevronRightIcon className="w-4 h-4" />
              ) : (
                <ChevronLeftIcon className="w-4 h-4" />
              )}
            </Button>
          )}
          
          {onToggleRight && (
            <Button
              variant="ghost" 
              size="icon"
              onClick={onToggleRight}
              className="absolute right-80 lg:right-96 top-1/2 -translate-y-1/2 z-10 touch-target"
            >
              {rightCollapsed ? (
                <ChevronLeftIcon className="w-4 h-4" />
              ) : (
                <ChevronRightIcon className="w-4 h-4" />
              )}
            </Button>
          )}
        </div>
        
        {/* Mobile Main Content */}
        <div className="md:hidden flex-1 overflow-hidden">
          {preview}
        </div>
        
        {/* Mobile Left Panel (Bottom Sheet) */}
        {mobileLeftOpen && (
          <>
            <div 
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setMobileLeftOpen(false)}
            />
            <div className="mobile-panel-sheet open z-50">
              <div className="mobile-panel-handle" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Workflow</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileLeftOpen(false)}
                >
                  <XMarkIcon className="w-5 h-5" />
                </Button>
              </div>
              {workflow}
            </div>
          </>
        )}
        
        {/* Mobile Right Panel (Bottom Sheet) */}
        {mobileRightOpen && (
          <>
            <div 
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setMobileRightOpen(false)}
            />
            <div className="mobile-panel-sheet open z-50">
              <div className="mobile-panel-handle" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Properties</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileRightOpen(false)}
                >
                  <XMarkIcon className="w-5 h-5" />
                </Button>
              </div>
              {properties}
            </div>
          </>
        )}
      </div>
    )
  }
)
ExperienceWorkroom.displayName = 'ExperienceWorkroom'

// =============================================================================
// RESULTS PAGE LAYOUT
// Large display with export options
// =============================================================================

export interface ResultsLayoutProps extends HTMLAttributes<HTMLDivElement> {
  result: ReactNode
  metadata?: ReactNode
  exportOptions: ReactNode
  relatedResults?: ReactNode[]
  onBack?: () => void
}

const ResultsLayout = forwardRef<HTMLDivElement, ResultsLayoutProps>(
  ({ 
    result,
    metadata,
    exportOptions,
    relatedResults,
    onBack,
    className,
    ...props 
  }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('min-h-screen-safe bg-background', className)}
        {...props}
      >
        <Container className="py-6 md:py-12">
          {/* Header with Back Button */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            {onBack && (
              <Button
                variant="ghost"
                onClick={onBack}
                className="flex items-center gap-2"
              >
                <ChevronLeftIcon className="w-4 h-4" />
                Back
              </Button>
            )}
            <h1 className="text-2xl md:text-3xl font-bold">Your Result</h1>
            <div /> {/* Spacer for center alignment */}
          </div>
          
          {/* Main Content Grid */}
          <Grid 
            responsive={{
              xs: 1,
              lg: 3
            }}
            gap="lg"
            className="mb-12"
          >
            {/* Main Result */}
            <GridItem 
              responsive={{
                xs: 1,
                lg: 2
              }}
            >
              <div className="aspect-square bg-neutral-100 rounded-2xl overflow-hidden">
                {result}
              </div>
            </GridItem>
            
            {/* Sidebar with Metadata and Export */}
            <GridItem span={1}>
              <div className="space-y-6">
                {metadata && (
                  <div className="bg-surface rounded-xl p-6">
                    {metadata}
                  </div>
                )}
                
                <div className="bg-surface rounded-xl p-6">
                  <h3 className="font-semibold mb-4">Export Options</h3>
                  {exportOptions}
                </div>
              </div>
            </GridItem>
          </Grid>
          
          {/* Related Results */}
          {relatedResults && relatedResults.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold mb-6">Related Results</h2>
              
              {/* Mobile: Horizontal Scroll */}
              <div className="md:hidden">
                <ScrollContainer itemMinWidth="240px" gap="default">
                  {relatedResults.map((result, index) => (
                    <div
                      key={index}
                      className="w-60 flex-shrink-0"
                    >
                      {result}
                    </div>
                  ))}
                </ScrollContainer>
              </div>
              
              {/* Desktop: Grid */}
              <div className="hidden md:block">
                <ProductGrid 
                  items={relatedResults}
                  className="grid-cols-2 lg:grid-cols-4"
                />
              </div>
            </section>
          )}
        </Container>
      </div>
    )
  }
)
ResultsLayout.displayName = 'ResultsLayout'

// =============================================================================
// PRODUCT IMPORT LAYOUT
// Form with preview and validation
// =============================================================================

export interface ProductImportLayoutProps extends HTMLAttributes<HTMLDivElement> {
  form: ReactNode
  preview?: ReactNode
  requirements?: ReactNode
}

const ProductImportLayout = forwardRef<HTMLDivElement, ProductImportLayoutProps>(
  ({ form, preview, requirements, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('min-h-screen-safe bg-background', className)}
        {...props}
      >
        <Container className="py-6 md:py-12">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold mb-8 text-center">
              Import Product
            </h1>
            
            <Grid
              responsive={{
                xs: 1,
                lg: 2
              }}
              gap="lg"
            >
              {/* Form Section */}
              <GridItem>
                <div className="bg-surface rounded-xl p-6 md:p-8">
                  {form}
                </div>
                
                {/* Requirements */}
                {requirements && (
                  <div className="mt-6 bg-info/10 border border-info/20 rounded-xl p-6">
                    <h3 className="font-semibold text-info-700 mb-4">
                      Image Requirements
                    </h3>
                    {requirements}
                  </div>
                )}
              </GridItem>
              
              {/* Preview Section */}
              <GridItem>
                <div className="sticky top-6">
                  <div className="bg-neutral-50 rounded-xl p-6 min-h-96 flex items-center justify-center">
                    {preview || (
                      <div className="text-center text-muted">
                        <div className="w-16 h-16 bg-neutral-200 rounded-lg mx-auto mb-4" />
                        <p>Upload an image to see preview</p>
                      </div>
                    )}
                  </div>
                </div>
              </GridItem>
            </Grid>
          </div>
        </Container>
      </div>
    )
  }
)
ProductImportLayout.displayName = 'ProductImportLayout'

// =============================================================================
// COLLECTIONS LAYOUT  
// Grid for saved results with filters
// =============================================================================

export interface CollectionsLayoutProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  filters?: ReactNode
  items: ReactNode[]
  loading?: boolean
  emptyState?: ReactNode
  pagination?: ReactNode
}

const CollectionsLayout = forwardRef<HTMLDivElement, CollectionsLayoutProps>(
  ({ 
    title = "My Collections",
    filters,
    items,
    loading,
    emptyState,
    pagination,
    className,
    ...props 
  }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('min-h-screen-safe bg-background', className)}
        {...props}
      >
        <Container className="py-6 md:py-12">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <h1 className="text-2xl md:text-3xl font-bold">{title}</h1>
            {filters}
          </div>
          
          {/* Collections Grid */}
          <ProductGrid
            items={items}
            loading={loading}
            emptyState={emptyState}
          />
          
          {/* Pagination */}
          {pagination && (
            <div className="mt-12 flex justify-center">
              {pagination}
            </div>
          )}
        </Container>
      </div>
    )
  }
)
CollectionsLayout.displayName = 'CollectionsLayout'

// =============================================================================
// EXPORT
// =============================================================================

export {
  HomepageLayout,
  ExperienceWorkroom,
  ResultsLayout,
  ProductImportLayout,
  CollectionsLayout,
}