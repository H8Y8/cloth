import {
  EditingPromptTemplate,
  CompiledPrompt,
  EditingCategory,
  TemplateParameter,
  ValidationResult,
  ValidationError,
} from './types'

/**
 * Prompt Template Management System
 * 
 * Manages semantic editing prompt templates for Nano Banana API,
 * providing template compilation, validation, and optimization.
 */
export class PromptTemplateManager {
  private templates: Map<string, EditingPromptTemplate> = new Map()
  private templateUsage: Map<string, { count: number; scores: number[]; lastUsed: Date }> = new Map()
  private compiledCache: Map<string, CompiledPrompt> = new Map()
  
  constructor() {
    this.initializeDefaultTemplates()
  }

  // Template management methods

  async getTemplate(templateId: string): Promise<EditingPromptTemplate | null> {
    return this.templates.get(templateId) || null
  }

  async getAllTemplates(category?: EditingCategory): Promise<EditingPromptTemplate[]> {
    const allTemplates = Array.from(this.templates.values())
    
    if (category) {
      return allTemplates.filter(template => template.category === category)
    }
    
    return allTemplates.sort((a, b) => b.usageCount - a.usageCount)
  }

  async getPopularTemplates(limit: number = 10): Promise<EditingPromptTemplate[]> {
    return Array.from(this.templates.values())
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, limit)
  }

  async getHighRatedTemplates(limit: number = 10, minScore: number = 8.0): Promise<EditingPromptTemplate[]> {
    return Array.from(this.templates.values())
      .filter(template => template.averageScore >= minScore)
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, limit)
  }

  async createTemplate(template: Omit<EditingPromptTemplate, 'id' | 'usageCount' | 'averageScore'>): Promise<EditingPromptTemplate> {
    const id = this.generateTemplateId(template.name)
    
    const newTemplate: EditingPromptTemplate = {
      ...template,
      id,
      usageCount: 0,
      averageScore: 0,
    }
    
    // Validate template
    const validation = await this.validateTemplate(newTemplate)
    if (!validation.valid) {
      throw new Error(`Template validation failed: ${validation.errors.map(e => e.message).join(', ')}`)
    }
    
    this.templates.set(id, newTemplate)
    this.templateUsage.set(id, { count: 0, scores: [], lastUsed: new Date() })
    
    return newTemplate
  }

  async updateTemplate(templateId: string, updates: Partial<EditingPromptTemplate>): Promise<EditingPromptTemplate> {
    const existingTemplate = this.templates.get(templateId)
    if (!existingTemplate) {
      throw new Error(`Template not found: ${templateId}`)
    }
    
    const updatedTemplate = { ...existingTemplate, ...updates, id: templateId }
    
    // Validate updated template
    const validation = await this.validateTemplate(updatedTemplate)
    if (!validation.valid) {
      throw new Error(`Template validation failed: ${validation.errors.map(e => e.message).join(', ')}`)
    }
    
    this.templates.set(templateId, updatedTemplate)
    
    // Clear compiled cache for this template
    this.clearTemplateCache(templateId)
    
    return updatedTemplate
  }

  async deleteTemplate(templateId: string): Promise<boolean> {
    const deleted = this.templates.delete(templateId)
    if (deleted) {
      this.templateUsage.delete(templateId)
      this.clearTemplateCache(templateId)
    }
    return deleted
  }

  // Template compilation methods

  async compilePrompt(templateId: string, parameters: Record<string, any>): Promise<CompiledPrompt> {
    const cacheKey = this.generateCacheKey(templateId, parameters)
    
    // Check cache first
    const cached = this.compiledCache.get(cacheKey)
    if (cached && this.isCacheValid(cached)) {
      return cached
    }
    
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template not found: ${templateId}`)
    }
    
    // Validate parameters
    const paramValidation = this.validateParameters(template, parameters)
    if (!paramValidation.valid) {
      throw new Error(`Parameter validation failed: ${paramValidation.errors.map(e => e.message).join(', ')}`)
    }
    
    // Compile template
    const compiledPrompt = await this.performTemplateCompilation(template, parameters)
    
    // Cache result
    this.compiledCache.set(cacheKey, compiledPrompt)
    
    // Update usage tracking
    this.trackTemplateUsage(templateId)
    
    return compiledPrompt
  }

  async compileCustomPrompt(prompt: string, parameters: Record<string, any>): Promise<CompiledPrompt> {
    // Create temporary template for custom prompts
    const tempTemplate: EditingPromptTemplate = {
      id: 'custom',
      name: 'Custom Prompt',
      category: EditingCategory.CUSTOM,
      description: 'Custom user-provided prompt',
      template: prompt,
      parameters: this.inferParameters(prompt),
      usageCount: 0,
      averageScore: 0
    }
    
    return this.performTemplateCompilation(tempTemplate, parameters)
  }

  // Template analysis and optimization

  async analyzeTemplatePerformance(templateId: string): Promise<{
    usageStats: {
      totalUsage: number
      averageScore: number
      scoreDistribution: Record<string, number>
      recentUsage: number
      lastUsed: Date
    }
    recommendations: string[]
    optimizationSuggestions: string[]
  }> {
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template not found: ${templateId}`)
    }
    
    const usage = this.templateUsage.get(templateId) || { count: 0, scores: [], lastUsed: new Date() }
    
    // Calculate statistics
    const averageScore = usage.scores.length > 0 
      ? usage.scores.reduce((sum, score) => sum + score, 0) / usage.scores.length 
      : 0
    
    const scoreDistribution = this.calculateScoreDistribution(usage.scores)
    const recentUsage = this.calculateRecentUsage(templateId, 7) // Last 7 days
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(template, usage)
    const optimizationSuggestions = this.generateOptimizationSuggestions(template, usage)
    
    return {
      usageStats: {
        totalUsage: usage.count,
        averageScore,
        scoreDistribution,
        recentUsage,
        lastUsed: usage.lastUsed
      },
      recommendations,
      optimizationSuggestions
    }
  }

  async optimizeTemplate(templateId: string): Promise<EditingPromptTemplate> {
    const analysis = await this.analyzeTemplatePerformance(templateId)
    const template = this.templates.get(templateId)!
    
    let optimizedTemplate = { ...template }
    
    // Apply optimization suggestions
    for (const suggestion of analysis.optimizationSuggestions) {
      optimizedTemplate = this.applyOptimization(optimizedTemplate, suggestion)
    }
    
    return optimizedTemplate
  }

  // Template validation

  async validateTemplate(template: EditingPromptTemplate): Promise<ValidationResult> {
    const errors: ValidationError[] = []
    const warnings: any[] = []
    
    // Basic validation
    if (!template.id || template.id.trim() === '') {
      errors.push({
        field: 'id',
        code: 'REQUIRED',
        message: 'Template ID is required'
      })
    }
    
    if (!template.name || template.name.trim() === '') {
      errors.push({
        field: 'name',
        code: 'REQUIRED',
        message: 'Template name is required'
      })
    }
    
    if (!template.template || template.template.trim() === '') {
      errors.push({
        field: 'template',
        code: 'REQUIRED',
        message: 'Template content is required'
      })
    }
    
    // Validate template syntax
    const syntaxValidation = this.validateTemplateSyntax(template.template)
    errors.push(...syntaxValidation.errors)
    warnings.push(...syntaxValidation.warnings)
    
    // Validate parameters
    if (template.parameters) {
      for (const param of template.parameters) {
        if (!param.name || param.name.trim() === '') {
          errors.push({
            field: 'parameters',
            code: 'INVALID_PARAMETER',
            message: 'Parameter name is required'
          })
        }
        
        if (param.type === 'select' && (!param.options || param.options.length === 0)) {
          errors.push({
            field: 'parameters',
            code: 'MISSING_OPTIONS',
            message: `Select parameter '${param.name}' requires options`
          })
        }
      }
    }
    
    // Check for unused parameters
    const usedParameters = this.extractParameterNames(template.template)
    const declaredParameters = template.parameters.map(p => p.name)
    
    const unusedParameters = declaredParameters.filter(name => !usedParameters.includes(name))
    if (unusedParameters.length > 0) {
      warnings.push({
        field: 'parameters',
        code: 'UNUSED_PARAMETERS',
        message: `Unused parameters: ${unusedParameters.join(', ')}`,
        impact: 'low' as const
      })
    }
    
    const undeclaredParameters = usedParameters.filter(name => !declaredParameters.includes(name))
    if (undeclaredParameters.length > 0) {
      errors.push({
        field: 'parameters',
        code: 'UNDECLARED_PARAMETERS',
        message: `Undeclared parameters in template: ${undeclaredParameters.join(', ')}`
      })
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      estimatedCost: 0,
      estimatedProcessingTime: 0
    }
  }

  // Usage tracking and analytics

  recordTemplateUsage(templateId: string, qualityScore?: number): void {
    this.trackTemplateUsage(templateId, qualityScore)
    
    // Update template statistics
    const template = this.templates.get(templateId)
    if (template) {
      template.usageCount++
      
      if (qualityScore !== undefined) {
        const usage = this.templateUsage.get(templateId)!
        usage.scores.push(qualityScore)
        
        // Recalculate average score
        template.averageScore = usage.scores.reduce((sum, score) => sum + score, 0) / usage.scores.length
      }
      
      this.templates.set(templateId, template)
    }
  }

  async getTemplateAnalytics(timeframe: 'day' | 'week' | 'month'): Promise<{
    topTemplates: Array<{ templateId: string; name: string; usage: number; score: number }>
    categoryUsage: Record<EditingCategory, number>
    qualityTrends: Array<{ templateId: string; trend: 'improving' | 'stable' | 'declining' }>
    performanceMetrics: {
      averageCompilationTime: number
      cacheHitRate: number
      errorRate: number
    }
  }> {
    // Mock implementation - in production would fetch from analytics database
    const templates = Array.from(this.templates.values())
    
    return {
      topTemplates: templates
        .sort((a, b) => b.usageCount - a.usageCount)
        .slice(0, 10)
        .map(t => ({
          templateId: t.id,
          name: t.name,
          usage: t.usageCount,
          score: t.averageScore
        })),
      categoryUsage: this.calculateCategoryUsage(),
      qualityTrends: this.calculateQualityTrends(),
      performanceMetrics: {
        averageCompilationTime: 45, // ms
        cacheHitRate: 0.75,
        errorRate: 0.02
      }
    }
  }

  // Private helper methods

  private initializeDefaultTemplates(): void {
    const defaultTemplates: EditingPromptTemplate[] = [
      {
        id: 'lighting-natural',
        name: 'Natural Lighting Enhancement',
        category: EditingCategory.LIGHTING,
        description: 'Enhance lighting to appear more natural and balanced',
        template: 'Adjust the lighting in this virtual try-on image to appear more natural and realistic. Preserve the person\'s face and skin tone exactly. Focus on: {lighting_areas}. Maintain fabric texture: {preserve_fabric}. Enhancement strength: {strength}.',
        parameters: [
          {
            name: 'lighting_areas',
            type: 'select',
            required: true,
            defaultValue: 'overall',
            options: ['overall', 'garment_only', 'face_and_garment', 'background'],
            description: 'Areas to apply lighting enhancement'
          },
          {
            name: 'preserve_fabric',
            type: 'boolean',
            required: false,
            defaultValue: true,
            description: 'Preserve original fabric texture and patterns'
          },
          {
            name: 'strength',
            type: 'select',
            required: false,
            defaultValue: 'moderate',
            options: ['subtle', 'moderate', 'strong'],
            description: 'Enhancement strength level'
          }
        ],
        usageCount: 1250,
        averageScore: 8.4
      },
      {
        id: 'face-preservation-premium',
        name: 'Premium Face Preservation',
        category: EditingCategory.FACE_PRESERVATION,
        description: 'Advanced face consistency preservation with enhanced quality',
        template: 'Enhance this virtual try-on result while maintaining PERFECT facial consistency. Preserve: face, expression, skin tone, hair exactly as original. Enhance: garment fit, fabric realism, lighting harmony. Quality level: {quality_level}. Focus areas: {focus_areas}.',
        parameters: [
          {
            name: 'quality_level',
            type: 'select',
            required: false,
            defaultValue: 'premium',
            options: ['standard', 'premium', 'ultra'],
            description: 'Quality enhancement level'
          },
          {
            name: 'focus_areas',
            type: 'select',
            required: false,
            defaultValue: 'garment_blending',
            options: ['garment_blending', 'fabric_texture', 'color_harmony', 'all'],
            description: 'Primary focus areas for enhancement'
          }
        ],
        usageCount: 2100,
        averageScore: 9.1
      },
      {
        id: 'fabric-realism-advanced',
        name: 'Advanced Fabric Realism',
        category: EditingCategory.FABRIC_ENHANCEMENT,
        description: 'Enhanced fabric texture with material-specific optimization',
        template: 'Transform this virtual try-on to show realistic {garment_type} made from {fabric_material}. Add appropriate: wrinkles, draping, texture, sheen. Maintain: colors, patterns, fit. Realism level: {realism_level}.',
        parameters: [
          {
            name: 'garment_type',
            type: 'select',
            required: true,
            options: ['shirt', 'blouse', 'dress', 'jacket', 'sweater', 'coat', 'pants', 'skirt'],
            description: 'Type of garment'
          },
          {
            name: 'fabric_material',
            type: 'select',
            required: true,
            options: ['cotton', 'silk', 'wool', 'polyester', 'linen', 'denim', 'cashmere', 'leather'],
            description: 'Fabric material type'
          },
          {
            name: 'realism_level',
            type: 'select',
            required: false,
            defaultValue: 'high',
            options: ['moderate', 'high', 'ultra'],
            description: 'Fabric realism enhancement level'
          }
        ],
        usageCount: 890,
        averageScore: 8.7
      }
    ]
    
    defaultTemplates.forEach(template => {
      this.templates.set(template.id, template)
      this.templateUsage.set(template.id, {
        count: template.usageCount,
        scores: this.generateMockScores(template.usageCount, template.averageScore),
        lastUsed: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Last 7 days
      })
    })
  }

  private generateTemplateId(name: string): string {
    return name.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 50) + `-${Date.now()}`
  }

  private generateCacheKey(templateId: string, parameters: Record<string, any>): string {
    const paramString = JSON.stringify(parameters, Object.keys(parameters).sort())
    return `${templateId}:${this.simpleHash(paramString)}`
  }

  private isCacheValid(cached: CompiledPrompt): boolean {
    const maxAge = 60 * 60 * 1000 // 1 hour
    return Date.now() - cached.metadata.compiledAt.getTime() < maxAge
  }

  private async performTemplateCompilation(template: EditingPromptTemplate, parameters: Record<string, any>): Promise<CompiledPrompt> {
    let compiledPrompt = template.template
    
    // Replace parameters
    for (const param of template.parameters) {
      const value = parameters[param.name] ?? param.defaultValue
      if (value !== undefined) {
        const placeholder = new RegExp(`\\{${param.name}\\}`, 'g')
        compiledPrompt = compiledPrompt.replace(placeholder, String(value))
      }
    }
    
    // Apply template optimizations
    compiledPrompt = this.optimizePromptText(compiledPrompt)
    
    return {
      prompt: compiledPrompt,
      metadata: {
        templateId: template.id,
        parameters,
        compiledAt: new Date(),
        fingerprint: this.simpleHash(compiledPrompt)
      }
    }
  }

  private validateParameters(template: EditingPromptTemplate, parameters: Record<string, any>): ValidationResult {
    const errors: ValidationError[] = []
    
    for (const param of template.parameters) {
      const value = parameters[param.name]
      
      if (param.required && (value === undefined || value === null || value === '')) {
        errors.push({
          field: param.name,
          code: 'REQUIRED',
          message: `Parameter '${param.name}' is required`
        })
      }
      
      if (value !== undefined && param.type === 'select' && param.options) {
        if (!param.options.includes(value)) {
          errors.push({
            field: param.name,
            code: 'INVALID_OPTION',
            message: `Invalid option '${value}' for parameter '${param.name}'. Valid options: ${param.options.join(', ')}`
          })
        }
      }
      
      if (value !== undefined && param.type === 'number' && isNaN(Number(value))) {
        errors.push({
          field: param.name,
          code: 'INVALID_TYPE',
          message: `Parameter '${param.name}' must be a number`
        })
      }
      
      if (value !== undefined && param.type === 'boolean' && typeof value !== 'boolean') {
        errors.push({
          field: param.name,
          code: 'INVALID_TYPE',
          message: `Parameter '${param.name}' must be a boolean`
        })
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings: [],
      estimatedCost: 0,
      estimatedProcessingTime: 0
    }
  }

  private validateTemplateSyntax(template: string): { errors: ValidationError[]; warnings: any[] } {
    const errors: ValidationError[] = []
    const warnings: any[] = []
    
    // Check for unmatched braces
    const openBraces = (template.match(/\{/g) || []).length
    const closeBraces = (template.match(/\}/g) || []).length
    
    if (openBraces !== closeBraces) {
      errors.push({
        field: 'template',
        code: 'SYNTAX_ERROR',
        message: 'Unmatched braces in template'
      })
    }
    
    // Check for empty parameters
    const emptyParams = template.match(/\{\s*\}/g)
    if (emptyParams) {
      errors.push({
        field: 'template',
        code: 'EMPTY_PARAMETER',
        message: 'Empty parameter placeholders found'
      })
    }
    
    // Check template length
    if (template.length > 5000) {
      warnings.push({
        field: 'template',
        code: 'LONG_TEMPLATE',
        message: 'Template is very long, this may increase processing cost',
        impact: 'medium' as const
      })
    }
    
    return { errors, warnings }
  }

  private extractParameterNames(template: string): string[] {
    const matches = template.match(/\{([^}]+)\}/g) || []
    return matches.map(match => match.slice(1, -1).trim())
  }

  private inferParameters(prompt: string): TemplateParameter[] {
    const paramNames = this.extractParameterNames(prompt)
    
    return paramNames.map(name => ({
      name,
      type: 'string',
      required: true,
      description: `Parameter: ${name}`
    }))
  }

  private trackTemplateUsage(templateId: string, qualityScore?: number): void {
    let usage = this.templateUsage.get(templateId)
    if (!usage) {
      usage = { count: 0, scores: [], lastUsed: new Date() }
      this.templateUsage.set(templateId, usage)
    }
    
    usage.count++
    usage.lastUsed = new Date()
    
    if (qualityScore !== undefined) {
      usage.scores.push(qualityScore)
      
      // Keep only recent scores (last 100)
      if (usage.scores.length > 100) {
        usage.scores = usage.scores.slice(-100)
      }
    }
  }

  private clearTemplateCache(templateId: string): void {
    const keysToDelete = Array.from(this.compiledCache.keys())
      .filter(key => key.startsWith(`${templateId}:`))
    
    keysToDelete.forEach(key => this.compiledCache.delete(key))
  }

  private optimizePromptText(prompt: string): string {
    // Basic prompt optimizations
    return prompt
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()
      .replace(/\b(the the|a a|an an)\b/g, match => match.split(' ')[0]) // Remove duplicate articles
  }

  private calculateScoreDistribution(scores: number[]): Record<string, number> {
    if (scores.length === 0) return {}
    
    const ranges = {
      'excellent (9-10)': 0,
      'good (7-8.9)': 0,
      'fair (5-6.9)': 0,
      'poor (0-4.9)': 0
    }
    
    scores.forEach(score => {
      if (score >= 9) ranges['excellent (9-10)']++
      else if (score >= 7) ranges['good (7-8.9)']++
      else if (score >= 5) ranges['fair (5-6.9)']++
      else ranges['poor (0-4.9)']++
    })
    
    return ranges
  }

  private calculateRecentUsage(templateId: string, days: number): number {
    const usage = this.templateUsage.get(templateId)
    if (!usage) return 0
    
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    // Simplified calculation - in production would track detailed usage history
    return usage.lastUsed > cutoff ? Math.floor(usage.count * 0.2) : 0
  }

  private generateRecommendations(template: EditingPromptTemplate, usage: any): string[] {
    const recommendations: string[] = []
    
    if (usage.count < 10) {
      recommendations.push('Template has low usage - consider promoting or improving visibility')
    }
    
    const avgScore = usage.scores.length > 0 
      ? usage.scores.reduce((sum: number, score: number) => sum + score, 0) / usage.scores.length 
      : 0
    
    if (avgScore < 7) {
      recommendations.push('Template performance is below average - review and optimize prompt')
    }
    
    if (template.template.length > 1000) {
      recommendations.push('Consider shortening template for better performance and cost efficiency')
    }
    
    if (template.parameters.length > 5) {
      recommendations.push('Many parameters may complicate usage - consider grouping or reducing')
    }
    
    return recommendations
  }

  private generateOptimizationSuggestions(template: EditingPromptTemplate, usage: any): string[] {
    const suggestions: string[] = []
    
    // Analyze common issues and suggest improvements
    if (template.template.includes('enhance') && template.template.includes('improve')) {
      suggestions.push('Remove redundant enhancement keywords')
    }
    
    if (template.template.length > 500) {
      suggestions.push('Simplify prompt language for better clarity')
    }
    
    return suggestions
  }

  private applyOptimization(template: EditingPromptTemplate, suggestion: string): EditingPromptTemplate {
    let optimized = { ...template }
    
    // Apply specific optimizations based on suggestions
    if (suggestion.includes('redundant enhancement')) {
      optimized.template = optimized.template.replace(/enhance.*?improve|improve.*?enhance/gi, 'enhance')
    }
    
    if (suggestion.includes('simplify prompt')) {
      optimized.template = optimized.template
        .replace(/very very/gi, 'extremely')
        .replace(/really really/gi, 'extremely')
    }
    
    return optimized
  }

  private calculateCategoryUsage(): Record<EditingCategory, number> {
    const usage: Record<EditingCategory, number> = {} as any
    
    Object.values(EditingCategory).forEach(category => {
      usage[category] = 0
    })
    
    this.templates.forEach(template => {
      usage[template.category] += template.usageCount
    })
    
    return usage
  }

  private calculateQualityTrends(): Array<{ templateId: string; trend: 'improving' | 'stable' | 'declining' }> {
    return Array.from(this.templates.keys()).map(templateId => {
      const usage = this.templateUsage.get(templateId)
      let trend: 'improving' | 'stable' | 'declining' = 'stable'
      
      if (usage && usage.scores.length > 10) {
        const recent = usage.scores.slice(-5)
        const older = usage.scores.slice(-15, -10)
        
        if (recent.length > 0 && older.length > 0) {
          const recentAvg = recent.reduce((sum, score) => sum + score, 0) / recent.length
          const olderAvg = older.reduce((sum, score) => sum + score, 0) / older.length
          
          if (recentAvg > olderAvg + 0.3) trend = 'improving'
          else if (recentAvg < olderAvg - 0.3) trend = 'declining'
        }
      }
      
      return { templateId, trend }
    })
  }

  private generateMockScores(count: number, average: number): number[] {
    const scores: number[] = []
    for (let i = 0; i < Math.min(count, 100); i++) {
      // Generate score around average with some variance
      const variance = 1.5
      const score = Math.max(0, Math.min(10, average + (Math.random() - 0.5) * variance * 2))
      scores.push(Math.round(score * 10) / 10)
    }
    return scores
  }

  private simpleHash(str: string): string {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    return Math.abs(hash).toString(16)
  }
}