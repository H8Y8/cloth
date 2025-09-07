import sharp from 'sharp'
import {
  IImageQualityAnalyzer,
  ImageQualityAssessment,
  ImageQualityMetrics,
  QualityIssue,
  QualityIssueType,
  ImageDimensions,
} from './types'

export class ImageQualityAnalyzer implements IImageQualityAnalyzer {
  private readonly minWidth = 512
  private readonly minHeight = 512
  private readonly minQualityScore = 60

  async analyzeQuality(imageBuffer: Buffer): Promise<ImageQualityAssessment> {
    try {
      const startTime = Date.now()
      
      // Get basic image info
      const sharpInstance = sharp(imageBuffer)
      const metadata = await sharpInstance.metadata()
      const stats = await sharpInstance.stats()
      
      const dimensions: ImageDimensions = {
        width: metadata.width || 0,
        height: metadata.height || 0,
      }

      // Calculate basic metrics
      const metrics = await this.calculateMetrics(imageBuffer, dimensions, stats)
      
      // Identify quality issues
      const issues = this.identifyIssues(metrics, dimensions, metadata)
      
      // Generate recommendations
      const recommendations = this.generateRecommendations(issues, metrics)
      
      // Calculate overall quality score
      const score = this.calculateOverallScore(metrics, issues)
      
      const processingTime = Date.now() - startTime

      return {
        score,
        metrics,
        issues,
        recommendations,
        passesMinRequirements: score >= this.minQualityScore && issues.every(issue => issue.severity !== 'high'),
      }
    } catch (error) {
      console.error('Quality analysis failed:', error)
      
      return {
        score: 0,
        metrics: this.getDefaultMetrics(),
        issues: [{
          type: QualityIssueType.COMPRESSION_ARTIFACTS,
          severity: 'high',
          description: 'Failed to analyze image quality',
          confidence: 1.0,
        }],
        recommendations: ['Please try uploading a different image'],
        passesMinRequirements: false,
      }
    }
  }

  private async calculateMetrics(
    imageBuffer: Buffer,
    dimensions: ImageDimensions,
    stats: sharp.Stats
  ): Promise<ImageQualityMetrics> {
    // Calculate sharpness using Laplacian variance
    const sharpness = await this.calculateSharpness(imageBuffer)
    
    // Calculate brightness from channel means
    const brightness = this.calculateBrightness(stats)
    
    // Calculate contrast from standard deviation
    const contrast = this.calculateContrast(stats)
    
    // Estimate noise level
    const noise = await this.estimateNoise(imageBuffer)
    
    return {
      sharpness,
      brightness,
      contrast,
      noise,
      resolution: dimensions,
      aspectRatio: dimensions.width / dimensions.height,
      fileSize: imageBuffer.length,
    }
  }

  private async calculateSharpness(imageBuffer: Buffer): Promise<number> {
    try {
      // Convert to grayscale and apply Laplacian filter
      const grayscale = await sharp(imageBuffer)
        .grayscale()
        .raw()
        .toBuffer({ resolveWithObject: true })

      const { data, info } = grayscale
      const width = info.width
      const height = info.height

      // Simple Laplacian kernel: [0, -1, 0; -1, 4, -1; 0, -1, 0]
      let variance = 0
      let count = 0

      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x
          const laplacian = 
            -data[idx - width] +     // top
            -data[idx - 1] +         // left
            4 * data[idx] +          // center
            -data[idx + 1] +         // right
            -data[idx + width]       // bottom

          variance += laplacian * laplacian
          count++
        }
      }

      const meanVariance = variance / count
      
      // Normalize to 0-1 range (empirically determined threshold)
      return Math.min(meanVariance / 1000, 1.0)
    } catch (error) {
      console.warn('Sharpness calculation failed:', error)
      return 0.5 // Default medium sharpness
    }
  }

  private calculateBrightness(stats: sharp.Stats): number {
    // Average brightness across all channels
    let totalMean = 0
    let channelCount = 0

    for (const channel of stats.channels) {
      totalMean += channel.mean
      channelCount++
    }

    const averageMean = totalMean / channelCount
    
    // Normalize to 0-1 range (assuming 8-bit depth)
    return averageMean / 255
  }

  private calculateContrast(stats: sharp.Stats): number {
    // Use standard deviation as a measure of contrast
    let totalStd = 0
    let channelCount = 0

    for (const channel of stats.channels) {
      totalStd += channel.stdev
      channelCount++
    }

    const averageStd = totalStd / channelCount
    
    // Normalize to 0-1 range (theoretical max std is ~127.5 for 8-bit)
    return Math.min(averageStd / 64, 1.0)
  }

  private async estimateNoise(imageBuffer: Buffer): Promise<number> {
    try {
      // Simple noise estimation using high-frequency content
      const edges = await sharp(imageBuffer)
        .grayscale()
        .convolve({
          width: 3,
          height: 3,
          kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1], // High-pass filter
        })
        .raw()
        .toBuffer({ resolveWithObject: true })

      const { data } = edges
      
      // Calculate variance of edge-detected image
      let sum = 0
      let sumSquared = 0
      
      for (let i = 0; i < data.length; i++) {
        sum += data[i]
        sumSquared += data[i] * data[i]
      }
      
      const mean = sum / data.length
      const variance = (sumSquared / data.length) - (mean * mean)
      
      // Normalize to 0-1 range
      return Math.min(variance / 1000, 1.0)
    } catch (error) {
      console.warn('Noise estimation failed:', error)
      return 0.1 // Default low noise
    }
  }

  private identifyIssues(
    metrics: ImageQualityMetrics,
    dimensions: ImageDimensions,
    metadata: sharp.Metadata
  ): QualityIssue[] {
    const issues: QualityIssue[] = []

    // Check resolution
    if (dimensions.width < this.minWidth || dimensions.height < this.minHeight) {
      issues.push({
        type: QualityIssueType.LOW_RESOLUTION,
        severity: 'high',
        description: `Image resolution ${dimensions.width}x${dimensions.height} is below minimum requirements (${this.minWidth}x${this.minHeight})`,
        confidence: 1.0,
      })
    }

    // Check sharpness
    if (metrics.sharpness < 0.2) {
      issues.push({
        type: QualityIssueType.BLURRY,
        severity: metrics.sharpness < 0.1 ? 'high' : 'medium',
        description: 'Image appears to be blurry or out of focus',
        confidence: 1.0 - metrics.sharpness,
      })
    }

    // Check brightness
    if (metrics.brightness < 0.2) {
      issues.push({
        type: QualityIssueType.DARK,
        severity: metrics.brightness < 0.1 ? 'high' : 'medium',
        description: 'Image is too dark',
        confidence: 1.0 - metrics.brightness,
      })
    } else if (metrics.brightness > 0.9) {
      issues.push({
        type: QualityIssueType.OVEREXPOSED,
        severity: metrics.brightness > 0.95 ? 'high' : 'medium',
        description: 'Image is overexposed or too bright',
        confidence: metrics.brightness,
      })
    }

    // Check contrast
    if (metrics.contrast < 0.2) {
      issues.push({
        type: QualityIssueType.POOR_COMPOSITION,
        severity: 'medium',
        description: 'Image has low contrast',
        confidence: 1.0 - metrics.contrast,
      })
    }

    // Check noise
    if (metrics.noise > 0.6) {
      issues.push({
        type: QualityIssueType.NOISY,
        severity: metrics.noise > 0.8 ? 'high' : 'medium',
        description: 'Image contains significant noise or grain',
        confidence: metrics.noise,
      })
    }

    // Check file size for compression artifacts
    const pixelCount = dimensions.width * dimensions.height
    const bytesPerPixel = metrics.fileSize / pixelCount
    
    if (bytesPerPixel < 0.5 && metadata.format === 'jpeg') {
      issues.push({
        type: QualityIssueType.COMPRESSION_ARTIFACTS,
        severity: bytesPerPixel < 0.2 ? 'high' : 'medium',
        description: 'Image may have compression artifacts due to high compression',
        confidence: 1.0 - (bytesPerPixel / 0.5),
      })
    }

    return issues
  }

  private generateRecommendations(issues: QualityIssue[], metrics: ImageQualityMetrics): string[] {
    const recommendations: string[] = []
    const issueTypes = new Set(issues.map(issue => issue.type))

    if (issueTypes.has(QualityIssueType.LOW_RESOLUTION)) {
      recommendations.push(`Upload a higher resolution image (minimum ${this.minWidth}x${this.minHeight} pixels)`)
    }

    if (issueTypes.has(QualityIssueType.BLURRY) || issueTypes.has(QualityIssueType.OUT_OF_FOCUS)) {
      recommendations.push('Ensure the image is in focus and not motion blurred')
      recommendations.push('Use proper lighting and stable camera position')
    }

    if (issueTypes.has(QualityIssueType.DARK)) {
      recommendations.push('Use better lighting or increase image brightness')
      recommendations.push('Avoid backlit conditions or use flash/additional lighting')
    }

    if (issueTypes.has(QualityIssueType.OVEREXPOSED)) {
      recommendations.push('Reduce exposure or use softer lighting')
      recommendations.push('Avoid direct sunlight or harsh lighting conditions')
    }

    if (issueTypes.has(QualityIssueType.NOISY)) {
      recommendations.push('Use lower ISO settings or better lighting')
      recommendations.push('Consider using noise reduction in photo editing software')
    }

    if (issueTypes.has(QualityIssueType.COMPRESSION_ARTIFACTS)) {
      recommendations.push('Upload the original uncompressed image if available')
      recommendations.push('Use higher quality JPEG settings or PNG format')
    }

    if (issueTypes.has(QualityIssueType.POOR_COMPOSITION)) {
      recommendations.push('Ensure good contrast between subject and background')
      recommendations.push('Use proper lighting to highlight important details')
    }

    // General recommendations if no specific issues
    if (recommendations.length === 0) {
      recommendations.push('Image quality looks good!')
      
      if (metrics.resolution.width > 2048 || metrics.resolution.height > 2048) {
        recommendations.push('Consider resizing for faster processing while maintaining quality')
      }
    }

    return recommendations
  }

  private calculateOverallScore(metrics: ImageQualityMetrics, issues: QualityIssue[]): number {
    let score = 100

    // Deduct points for each issue based on severity
    for (const issue of issues) {
      const deduction = issue.severity === 'high' ? 25 : issue.severity === 'medium' ? 15 : 5
      score -= deduction * issue.confidence
    }

    // Additional scoring based on metrics
    score *= (0.3 + 0.7 * metrics.sharpness) // Sharpness is very important
    score *= (0.7 + 0.3 * Math.min(metrics.contrast * 2, 1)) // Contrast matters
    
    // Brightness penalty for extremes
    const brightnessPenalty = Math.abs(metrics.brightness - 0.5) * 0.5
    score *= (1 - brightnessPenalty)

    // Noise penalty
    score *= (1 - metrics.noise * 0.3)

    return Math.max(0, Math.min(100, Math.round(score)))
  }

  private getDefaultMetrics(): ImageQualityMetrics {
    return {
      sharpness: 0,
      brightness: 0,
      contrast: 0,
      noise: 0,
      resolution: { width: 0, height: 0 },
      aspectRatio: 1,
      fileSize: 0,
    }
  }
}