'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import {
  FormProvider,
  useFormValidation,
  FormField,
  TextField,
  URLField,
  FileDropzone,
  Select,
  RadioGroup,
  Radio,
  RadioCard,
  Switch,
  SwitchCard,
  Slider,
  BeforeAfterSlider,
  FieldError,
  FieldSuccess,
  FormProgress,
  FormStatus,
  validationRules,
  ValidationRule,
} from '@/components/ui'

// Demo data
const qualityOptions = [
  { 
    value: 'fast', 
    label: 'Fast', 
    description: 'Quick results with standard quality' 
  },
  { 
    value: 'balanced', 
    label: 'Balanced', 
    description: 'Good balance of speed and quality',
    icon: (
      <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.236 4.53L7.53 10.06a.75.75 0 00-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
      </svg>
    )
  },
  { 
    value: 'high', 
    label: 'High Quality', 
    description: 'Best quality with longer processing time' 
  },
]

const styleOptions = [
  {
    value: 'casual',
    title: 'Casual Style',
    description: 'Relaxed, everyday fashion looks',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    ),
    recommended: true,
  },
  {
    value: 'formal',
    title: 'Formal Style',
    description: 'Professional and business attire',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    ),
  },
  {
    value: 'trendy',
    title: 'Trendy Style',
    description: 'Latest fashion and seasonal trends',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
]

function FormDemoContent() {
  const { formState, handleSubmit, register } = useFormValidation()
  const [submitResult, setSubmitResult] = useState<string>('')

  // Form submission handler
  const onSubmit = async (data: Record<string, any>) => {
    console.log('Form submitted with data:', data)
    setSubmitResult('✅ Form submitted successfully!')
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    setTimeout(() => setSubmitResult(''), 3000)
  }

  // Custom validation for URL field
  const urlValidation: ValidationRule = {
    ...validationRules.url('Please enter a valid product URL'),
    custom: async (url: string) => {
      if (!url) return true
      
      // Simulate checking if URL is accessible
      await new Promise(resolve => setTimeout(resolve, 500))
      
      // Mock validation - reject URLs containing 'invalid'
      if (url.includes('invalid')) {
        return 'This URL is not accessible or does not contain product information'
      }
      
      return true
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-foreground">
          Virtual Try-On Configuration
        </h1>
        <p className="text-muted max-w-2xl mx-auto">
          Configure your virtual try-on experience with our comprehensive form components.
          All components support accessibility, iOS Safari optimization, and real-time validation.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Form Progress */}
        <div className="glass-card p-4 rounded-lg">
          <FormProgress />
          <FormStatus showFieldCount showSubmitCount className="mt-3" />
        </div>

        {/* Basic Text Fields */}
        <section className="space-y-6">
          <h2 className="text-xl font-semibold text-foreground">Basic Information</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <FormField
              label="Full Name"
              description="Enter your full name for personalized results"
              required
            >
              <TextField
                {...register('fullName', {
                  ...validationRules.required(),
                  ...validationRules.minLength(2, 'Name must be at least 2 characters'),
                })}
                placeholder="Enter your full name"
                clearable
              />
              <FieldError name="fullName" />
              <FieldSuccess name="fullName" />
            </FormField>

            <FormField
              label="Email"
              description="We'll send your try-on results here"
            >
              <TextField
                {...register('email', validationRules.email())}
                type="email"
                placeholder="Enter your email address"
                leftIcon={(
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path d="M3 4a2 2 0 012-2h10a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V4zm2 0v12h10V4H5z"/>
                  </svg>
                )}
                clearable
              />
              <FieldError name="email" />
              <FieldSuccess name="email" message="Valid email address" />
            </FormField>
          </div>
        </section>

        {/* URL Field */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Product Information</h2>
          
          <FormField
            label="Product URL"
            description="Paste a product URL from supported fashion retailers"
            required
          >
            <URLField
              {...register('productUrl', {
                ...validationRules.required('Please provide a product URL'),
                ...urlValidation,
              })}
              placeholder="https://example.com/product-page"
              showPreview
              allowedDomains={['amazon.com', 'zara.com', 'nike.com', 'adidas.com']}
            />
            <FieldError name="productUrl" />
            <FieldSuccess name="productUrl" message="Valid product URL detected" />
          </FormField>
        </section>

        {/* File Upload */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Photo Upload</h2>
          
          <FormField
            label="Your Photo"
            description="Upload a clear photo of yourself for the best try-on results"
            required
          >
            <FileDropzone
              {...register('userPhoto', {
                ...validationRules.required('Please upload your photo'),
                ...validationRules.fileSize(10, 'Photo must be less than 10MB'),
                ...validationRules.imageType('Only JPEG, PNG, and WebP images are supported'),
                validate: async (file: File) => {
                  if (!file) return true
                  
                  // Simulate image quality check
                  await new Promise(resolve => setTimeout(resolve, 1000))
                  
                  if (file.name.toLowerCase().includes('blurry')) {
                    return 'Image appears to be blurry. Please upload a clearer photo.'
                  }
                  
                  return true
                }
              })}
              onUpload={(files) => {
                // Handle file upload
                register('userPhoto').onChange(files[0])
              }}
              maxSize={10}
              enableCamera
              showPreview
              variant="glass"
            />
            <FieldError name="userPhoto" />
            <FieldSuccess name="userPhoto" message="Photo uploaded successfully" />
          </FormField>
        </section>

        {/* Select Dropdown */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Processing Options</h2>
          
          <FormField
            label="Quality Mode"
            description="Choose processing quality vs speed preference"
            required
          >
            <Select
              {...register('qualityMode', validationRules.required('Please select a quality mode'))}
              options={qualityOptions}
              placeholder="Select quality mode..."
              searchable
            />
            <FieldError name="qualityMode" />
            <FieldSuccess name="qualityMode" />
          </FormField>
        </section>

        {/* Radio Group */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Style Preferences</h2>
          
          <FormField
            label="Preferred Style"
            description="Choose your fashion style preference"
            required
          >
            <RadioGroup
              {...register('stylePreference', validationRules.required('Please select a style preference'))}
              onValueChange={(value) => register('stylePreference').onChange(value)}
            >
              {styleOptions.map((option) => (
                <RadioCard
                  key={option.value}
                  value={option.value}
                  title={option.title}
                  description={option.description}
                  icon={option.icon}
                  recommended={option.recommended}
                />
              ))}
            </RadioGroup>
            <FieldError name="stylePreference" />
            <FieldSuccess name="stylePreference" />
          </FormField>
        </section>

        {/* Switch Components */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Advanced Settings</h2>
          
          <div className="space-y-4">
            <SwitchCard
              {...register('enableBackground')}
              title="Preserve Background"
              description="Keep your original photo background in the result"
              icon={(
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                  <line x1="8" y1="21" x2="16" y2="21"/>
                  <line x1="12" y1="17" x2="12" y2="21"/>
                </svg>
              )}
            />

            <SwitchCard
              {...register('enableEnhancement')}
              title="AI Enhancement"
              description="Apply AI-powered lighting and color correction"
              variant="success"
              defaultChecked
              icon={(
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              )}
            />
          </div>
        </section>

        {/* Slider Components */}
        <section className="space-y-6">
          <h2 className="text-xl font-semibold text-foreground">Fine Tuning</h2>
          
          <FormField
            label="Processing Intensity"
            description="Balance between natural look and dramatic transformation"
          >
            <Slider
              {...register('intensity')}
              defaultValue={[70]}
              min={0}
              max={100}
              step={5}
              showValue
              showTicks
              formatValue={(val) => `${val}%`}
              onValueChange={(values) => register('intensity').onChange(values[0])}
            />
          </FormField>

          <FormField
            label="Color Adjustment Range"
            description="Set the range for automatic color correction"
          >
            <Slider
              {...register('colorRange')}
              defaultValue={[20, 80]}
              min={0}
              max={100}
              step={1}
              range
              showValue
              formatValue={(val) => `${val}%`}
              onValueChange={(values) => register('colorRange').onChange(values)}
            />
          </FormField>
        </section>

        {/* Before/After Preview (Demo) */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Preview Example</h2>
          
          <FormField
            label="Before/After Comparison"
            description="Drag the slider to compare before and after results"
          >
            <BeforeAfterSlider
              beforeImage="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face"
              afterImage="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face"
              beforeLabel="Original"
              afterLabel="Try-On Result"
              className="max-w-md mx-auto"
            />
          </FormField>
        </section>

        {/* Submit Button */}
        <div className="flex items-center justify-center gap-4 pt-6">
          <button
            type="submit"
            disabled={formState.isSubmitting || !formState.isValid}
            className={cn(
              'px-8 py-4 rounded-lg font-medium transition-all duration-fast',
              'touch-target-large text-white',
              'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
              formState.isValid
                ? 'bg-primary-600 hover:bg-primary-700 hover:scale-105'
                : 'bg-neutral-400 cursor-not-allowed',
              formState.isSubmitting && 'animate-pulse pointer-events-none'
            )}
          >
            {formState.isSubmitting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 animate-spin">
                  <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="32" strokeDashoffset="32" />
                  </svg>
                </div>
                Processing...
              </div>
            ) : (
              'Start Virtual Try-On'
            )}
          </button>
        </div>

        {/* Submit Result */}
        {submitResult && (
          <div className="text-center p-4 bg-success/10 border border-success/20 rounded-lg text-success font-medium">
            {submitResult}
          </div>
        )}

        {/* Debug Info (Development) */}
        {process.env.NODE_ENV === 'development' && (
          <details className="mt-8 p-4 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            <summary className="cursor-pointer font-medium mb-2">Form State (Debug)</summary>
            <pre className="text-xs overflow-auto">
              {JSON.stringify(formState, null, 2)}
            </pre>
          </details>
        )}
      </form>
    </div>
  )
}

// Main Demo Component with Form Provider
export function FormDemo() {
  return (
    <FormProvider
      defaultValues={{
        intensity: 70,
        colorRange: [20, 80],
        enableEnhancement: true,
        enableBackground: false,
      }}
      mode="onBlur"
      reValidateMode="onChange"
    >
      <FormDemoContent />
    </FormProvider>
  )
}

export default FormDemo