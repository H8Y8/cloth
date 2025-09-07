import { TaskHandler, Task } from '../../lib/queue/task-worker'
import { getTaskQueueService } from '../../lib/queue/task-queue.service'
import { ImagePreprocessingTaskData } from '../../lib/queue/types'
import { getStorageService } from '../../lib/storage'
import { repositories } from '../../lib/repositories'
import { createImagePreprocessingService } from './preprocessing-service'
import { PreprocessingConfig } from './types'

export class ImagePreprocessingTaskHandler implements TaskHandler {
  private preprocessingService = createImagePreprocessingService()
  private taskQueue = getTaskQueueService()

  async handle(task: Task): Promise<any> {
    const data = task.data as ImagePreprocessingTaskData
    
    try {
      console.log(`Starting image preprocessing task ${task.id}`)
      
      // Update progress
      await this.taskQueue.updateProgress(
        task.id,
        10,
        'initialization',
        'Loading images and preparing for preprocessing'
      )

      // Get file information from database
      const [personPhotoFile, productImageFile] = await Promise.all([
        repositories.files.findById(data.personPhotoId),
        repositories.files.findById(data.productImageId),
      ])

      if (!personPhotoFile || !productImageFile) {
        throw new Error('Required image files not found')
      }

      await this.taskQueue.updateProgress(
        task.id,
        20,
        'downloading',
        'Downloading images from storage'
      )

      // Download images from storage
      const storageService = await getStorageService()
      const storage = await storageService.storage
      
      const [personPhotoBuffer, productImageBuffer] = await Promise.all([
        this.downloadFileBuffer(storage, personPhotoFile),
        this.downloadFileBuffer(storage, productImageFile),
      ])

      await this.taskQueue.updateProgress(
        task.id,
        30,
        'person_preprocessing',
        'Processing person photo'
      )

      // Preprocess person photo
      const personPreprocessingConfig: Partial<PreprocessingConfig> = {
        targetDimensions: { width: 768, height: 1024 },
        outputFormat: 'jpeg',
        compressionQuality: 85,
        enablePoseDetection: true,
        enableSegmentation: false,
        minQualityScore: 60,
      }

      const personResult = await this.preprocessingService.preprocessPersonPhoto(
        personPhotoBuffer,
        personPreprocessingConfig
      )

      if (!personResult.success) {
        throw new Error(`Person photo preprocessing failed: ${personResult.errors?.join(', ')}`)
      }

      await this.taskQueue.updateProgress(
        task.id,
        60,
        'product_preprocessing',
        'Processing product image'
      )

      // Preprocess product image
      const productPreprocessingConfig: Partial<PreprocessingConfig> = {
        targetDimensions: { width: 1024, height: 1024 },
        outputFormat: 'png',
        compressionQuality: 95,
        enablePoseDetection: false,
        enableSegmentation: true,
        minQualityScore: 60,
      }

      const productResult = await this.preprocessingService.preprocessProductImage(
        productImageBuffer,
        productPreprocessingConfig
      )

      if (!productResult.success) {
        throw new Error(`Product image preprocessing failed: ${productResult.errors?.join(', ')}`)
      }

      await this.taskQueue.updateProgress(
        task.id,
        80,
        'storing_results',
        'Storing preprocessed images'
      )

      // Store preprocessed images
      const [personProcessedUrl, productProcessedUrl] = await Promise.all([
        this.storeProcessedImage(
          storage,
          personResult.processedImage.buffer,
          `processed-person-${data.personPhotoId}`,
          'jpeg'
        ),
        this.storeProcessedImage(
          storage,
          productResult.processedImage.buffer,
          `processed-product-${data.productImageId}`,
          'png'
        ),
      ])

      // Store segmentation mask if available
      let segmentationMaskUrl: string | undefined
      if (productResult.segmentationAnalysis?.primarySegment?.mask) {
        segmentationMaskUrl = await this.storeProcessedImage(
          storage,
          productResult.segmentationAnalysis.primarySegment.mask,
          `mask-product-${data.productImageId}`,
          'png'
        )
      }

      await this.taskQueue.updateProgress(
        task.id,
        90,
        'saving_metadata',
        'Saving preprocessing metadata'
      )

      // Create preprocessing result record
      const preprocessingResult = {
        personPhotoId: data.personPhotoId,
        productImageId: data.productImageId,
        
        // Person photo results
        personProcessedUrl,
        personQualityScore: personResult.qualityAssessment.score,
        personPoseQuality: personResult.poseAnalysis?.poseQuality || null,
        personSuitableForVTON: personResult.poseAnalysis?.suitableForVTON || false,
        personIssues: JSON.stringify({
          quality: personResult.qualityAssessment.issues,
          pose: personResult.poseAnalysis?.issues || [],
        }),
        personRecommendations: JSON.stringify({
          quality: personResult.qualityAssessment.recommendations,
          pose: personResult.poseAnalysis?.recommendations || [],
        }),
        
        // Product image results
        productProcessedUrl,
        productQualityScore: productResult.qualityAssessment.score,
        productSegmentationQuality: productResult.segmentationAnalysis?.segmentationQuality || null,
        productSegmentationMaskUrl: segmentationMaskUrl || null,
        productType: productResult.segmentationAnalysis?.primarySegment?.productType || 'unknown',
        productIssues: JSON.stringify({
          quality: productResult.qualityAssessment.issues,
          segmentation: productResult.segmentationAnalysis?.issues || [],
        }),
        productRecommendations: JSON.stringify({
          quality: productResult.qualityAssessment.recommendations,
          segmentation: productResult.segmentationAnalysis?.recommendations || [],
        }),
        
        // Overall metadata
        processingTimeMs: personResult.processingTime + productResult.processingTime,
        success: true,
        createdAt: new Date(),
      }

      // In a real implementation, we'd store this in a PreprocessingResults table
      // For now, we'll just log it and return the essential data
      console.log('Preprocessing completed:', {
        personSuitableForVTON: preprocessingResult.personSuitableForVTON,
        personQualityScore: preprocessingResult.personQualityScore,
        productQualityScore: preprocessingResult.productQualityScore,
        productType: preprocessingResult.productType,
      })

      await this.taskQueue.updateProgress(
        task.id,
        100,
        'completed',
        'Image preprocessing completed successfully'
      )

      return {
        preprocessingId: `prep_${task.id}`,
        personProcessedUrl,
        productProcessedUrl,
        segmentationMaskUrl,
        
        // Quality scores
        personQualityScore: preprocessingResult.personQualityScore,
        productQualityScore: preprocessingResult.productQualityScore,
        
        // Suitability flags
        personSuitableForVTON: preprocessingResult.personSuitableForVTON,
        productSegmentationQuality: preprocessingResult.productSegmentationQuality,
        
        // Issues and recommendations (for client feedback)
        issues: {
          person: personResult.errors || [],
          product: productResult.errors || [],
        },
        warnings: {
          person: personResult.warnings || [],
          product: productResult.warnings || [],
        },
        recommendations: {
          person: [
            ...personResult.qualityAssessment.recommendations,
            ...(personResult.poseAnalysis?.recommendations || []),
          ],
          product: [
            ...productResult.qualityAssessment.recommendations,
            ...(productResult.segmentationAnalysis?.recommendations || []),
          ],
        },
        
        // Processing metadata
        processingTimeMs: preprocessingResult.processingTimeMs,
        timestamp: preprocessingResult.createdAt.toISOString(),
      }
    } catch (error) {
      console.error(`Image preprocessing task ${task.id} failed:`, error)
      throw error
    }
  }

  private async downloadFileBuffer(storage: any, file: any): Promise<Buffer> {
    try {
      if (file.metadata && (file.metadata as any).storageKey) {
        // Download from storage using key
        return await storage.download((file.metadata as any).storageKey)
      } else if (file.url && file.url.startsWith('http')) {
        // Download from URL
        const response = await fetch(file.url)
        if (!response.ok) {
          throw new Error(`Failed to download file: ${response.statusText}`)
        }
        return Buffer.from(await response.arrayBuffer())
      } else {
        throw new Error('Cannot download file: no valid storage key or URL')
      }
    } catch (error) {
      throw new Error(`Failed to download file ${file.id}: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async storeProcessedImage(
    storage: any,
    imageBuffer: Buffer,
    filename: string,
    format: string
  ): Promise<string> {
    try {
      const storageKey = `preprocessed/${filename}.${format}`
      await storage.upload(storageKey, imageBuffer, {
        contentType: format === 'jpeg' ? 'image/jpeg' : 'image/png',
        metadata: {
          processingStage: 'preprocessed',
          originalFilename: filename,
        },
      })

      // Generate public URL (implementation depends on storage provider)
      return storage.getPublicUrl ? storage.getPublicUrl(storageKey) : `/storage/${storageKey}`
    } catch (error) {
      throw new Error(`Failed to store processed image: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}