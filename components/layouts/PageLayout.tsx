'use client'

import { forwardRef, HTMLAttributes, ReactNode } from 'react'
import { Container } from '../ui/grid'
import { cn } from '../../lib/utils'

// =============================================================================
// PAGE LAYOUT COMPONENTS
// Standard page layouts using the grid system
// =============================================================================

export interface PageLayoutProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  containerSize?: 'default' | 'full' | 'sm' | 'md' | 'lg' | 'xl'
  padding?: 'none' | 'sm' | 'default' | 'lg' | 'xl'
  safeArea?: boolean
}

const PageLayout = forwardRef<HTMLDivElement, PageLayoutProps>(
  ({ 
    children, 
    className, 
    containerSize = 'default',
    padding = 'default',
    safeArea = true,
    ...props 
  }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'min-h-screen-safe bg-background',
          className
        )}
        {...props}
      >
        <Container 
          size={containerSize} 
          padding={padding}
          safeArea={safeArea}
          className="py-6 md:py-12"
        >
          {children}
        </Container>
      </div>
    )
  }
)
PageLayout.displayName = 'PageLayout'

// =============================================================================
// HERO SECTION LAYOUT
// =============================================================================

export interface HeroSectionProps extends HTMLAttributes<HTMLElement> {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  background?: ReactNode
  overlay?: boolean
  alignment?: 'left' | 'center' | 'right'
}

const HeroSection = forwardRef<HTMLElement, HeroSectionProps>(
  ({ 
    title,
    subtitle,
    actions,
    background,
    overlay = false,
    alignment = 'center',
    className,
    ...props 
  }, ref) => {
    return (
      <section
        ref={ref}
        className={cn(
          'relative min-h-[60vh] flex items-center justify-center py-16 md:py-24',
          'overflow-hidden',
          className
        )}
        {...props}
      >
        {/* Background */}
        {background && (
          <div className="absolute inset-0 z-0">
            {background}
          </div>
        )}
        
        {/* Overlay */}
        {overlay && (
          <div className="absolute inset-0 z-10 bg-black/20" />
        )}
        
        {/* Content */}
        <Container className="relative z-20">
          <div className={cn(
            'max-w-4xl mx-auto',
            alignment === 'left' && 'mx-0',
            alignment === 'right' && 'ml-auto mr-0'
          )}>
            <div className={cn(
              'space-y-6',
              alignment === 'center' && 'text-center',
              alignment === 'right' && 'text-right'
            )}>
              {/* Title */}
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-balance leading-tight">
                {title}
              </h1>
              
              {/* Subtitle */}
              {subtitle && (
                <p className="text-lg md:text-xl text-muted max-w-2xl text-balance">
                  {subtitle}
                </p>
              )}
              
              {/* Actions */}
              {actions && (
                <div className={cn(
                  'flex flex-col sm:flex-row gap-4 pt-4',
                  alignment === 'center' && 'justify-center',
                  alignment === 'right' && 'justify-end'
                )}>
                  {actions}
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>
    )
  }
)
HeroSection.displayName = 'HeroSection'

// =============================================================================
// FEATURE SECTION LAYOUTS
// =============================================================================

export interface FeatureSectionProps extends HTMLAttributes<HTMLElement> {
  title?: ReactNode
  description?: ReactNode
  features: ReactNode[]
  columns?: 1 | 2 | 3 | 4
  spacing?: 'sm' | 'default' | 'lg' | 'xl'
}

const FeatureSection = forwardRef<HTMLElement, FeatureSectionProps>(
  ({ 
    title,
    description, 
    features,
    columns = 3,
    spacing = 'default',
    className,
    ...props 
  }, ref) => {
    const gapSize = {
      sm: 'gap-6',
      default: 'gap-8', 
      lg: 'gap-12',
      xl: 'gap-16'
    }[spacing]
    
    const gridCols = {
      1: 'grid-cols-1',
      2: 'grid-cols-1 md:grid-cols-2', 
      3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
      4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
    }[columns]
    
    return (
      <section
        ref={ref}
        className={cn('py-16 md:py-24', className)}
        {...props}
      >
        <Container>
          {/* Header */}
          {(title || description) && (
            <div className="text-center max-w-3xl mx-auto mb-12 md:mb-16">
              {title && (
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-lg text-muted text-balance">
                  {description}
                </p>
              )}
            </div>
          )}
          
          {/* Features Grid */}
          <div className={cn('grid', gridCols, gapSize)}>
            {features.map((feature, index) => (
              <div key={index} className="flex flex-col">
                {feature}
              </div>
            ))}
          </div>
        </Container>
      </section>
    )
  }
)
FeatureSection.displayName = 'FeatureSection'

// =============================================================================
// FORM SECTION LAYOUT
// =============================================================================

export interface FormSectionProps extends HTMLAttributes<HTMLElement> {
  title?: ReactNode
  description?: ReactNode
  form: ReactNode
  sidebar?: ReactNode
  layout?: 'centered' | 'split' | 'sidebar-left' | 'sidebar-right'
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const FormSection = forwardRef<HTMLElement, FormSectionProps>(
  ({ 
    title,
    description,
    form,
    sidebar,
    layout = 'centered',
    maxWidth = 'md',
    className,
    ...props 
  }, ref) => {
    const containerSizes = {
      sm: 'max-w-md',
      md: 'max-w-2xl', 
      lg: 'max-w-4xl',
      xl: 'max-w-6xl',
      full: 'max-w-none'
    }
    
    return (
      <section
        ref={ref} 
        className={cn('py-12 md:py-20', className)}
        {...props}
      >
        <Container>
          <div className={cn('mx-auto', containerSizes[maxWidth])}>
            {/* Header */}
            {(title || description) && (
              <div className={cn(
                'mb-8 md:mb-12',
                layout === 'centered' && 'text-center'
              )}>
                {title && (
                  <h2 className="text-2xl md:text-3xl font-bold mb-4">
                    {title}
                  </h2>
                )}
                {description && (
                  <p className="text-muted">
                    {description}
                  </p>
                )}
              </div>
            )}
            
            {/* Content */}
            {layout === 'centered' || !sidebar ? (
              <div className="max-w-md mx-auto">
                {form}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-1 gap-8 lg:gap-12">
                {/* Sidebar */}
                <div className={cn(
                  layout === 'sidebar-right' && 'lg:order-2'
                )}>
                  {sidebar}
                </div>
                
                {/* Form */}
                <div className={cn(
                  layout === 'sidebar-right' && 'lg:order-1'
                )}>
                  {form}
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>
    )
  }
)
FormSection.displayName = 'FormSection'

// =============================================================================
// EXPORT
// =============================================================================

export {
  PageLayout,
  HeroSection,
  FeatureSection, 
  FormSection,
}