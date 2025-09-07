// Base storage interface for file operations
export interface IStorageProvider {
  upload(key: string, buffer: Buffer, options?: UploadOptions): Promise<UploadResult>
  download(key: string): Promise<Buffer>
  delete(key: string): Promise<void>
  deleteMany(keys: string[]): Promise<{ deleted: string[]; failed: string[] }>
  getSignedUrl(key: string, operation: 'get' | 'put', expiresIn?: number): Promise<string>
  exists(key: string): Promise<boolean>
  getMetadata(key: string): Promise<StorageMetadata | null>
  copy(sourceKey: string, destinationKey: string): Promise<void>
  move(sourceKey: string, destinationKey: string): Promise<void>
  listFiles(prefix?: string, limit?: number): Promise<StorageFile[]>
}

export interface UploadOptions {
  contentType?: string
  metadata?: Record<string, string>
  encryption?: boolean
  publicRead?: boolean
  cacheControl?: string
}

export interface UploadResult {
  key: string
  url: string
  etag?: string
  size: number
  metadata?: Record<string, string>
}

export interface StorageMetadata {
  contentType: string
  size: number
  lastModified: Date
  etag: string
  metadata?: Record<string, string>
}

export interface StorageFile {
  key: string
  size: number
  lastModified: Date
  etag: string
  url?: string
}

export abstract class BaseStorageProvider implements IStorageProvider {
  protected bucketName: string
  protected region: string
  protected baseUrl: string

  constructor(bucketName: string, region: string, baseUrl?: string) {
    this.bucketName = bucketName
    this.region = region
    this.baseUrl = baseUrl || ''
  }

  abstract upload(key: string, buffer: Buffer, options?: UploadOptions): Promise<UploadResult>
  abstract download(key: string): Promise<Buffer>
  abstract delete(key: string): Promise<void>
  abstract getSignedUrl(key: string, operation: 'get' | 'put', expiresIn?: number): Promise<string>
  abstract exists(key: string): Promise<boolean>
  abstract getMetadata(key: string): Promise<StorageMetadata | null>

  async deleteMany(keys: string[]): Promise<{ deleted: string[]; failed: string[] }> {
    const deleted: string[] = []
    const failed: string[] = []

    for (const key of keys) {
      try {
        await this.delete(key)
        deleted.push(key)
      } catch (error) {
        console.error(`Failed to delete ${key}:`, error)
        failed.push(key)
      }
    }

    return { deleted, failed }
  }

  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const buffer = await this.download(sourceKey)
    const metadata = await this.getMetadata(sourceKey)
    
    await this.upload(destinationKey, buffer, {
      contentType: metadata?.contentType,
      metadata: metadata?.metadata,
    })
  }

  async move(sourceKey: string, destinationKey: string): Promise<void> {
    await this.copy(sourceKey, destinationKey)
    await this.delete(sourceKey)
  }

  abstract listFiles(prefix?: string, limit?: number): Promise<StorageFile[]>

  // Utility methods
  protected generateKey(prefix: string, filename: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2)
    const extension = filename.split('.').pop()
    
    return `${prefix}/${timestamp}-${random}.${extension}`
  }

  protected getContentType(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase()
    
    const mimeTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
      svg: 'image/svg+xml',
      pdf: 'application/pdf',
      json: 'application/json',
      txt: 'text/plain',
    }

    return mimeTypes[extension || ''] || 'application/octet-stream'
  }

  protected isImageFile(filename: string): boolean {
    const extension = filename.split('.').pop()?.toLowerCase()
    return ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension || '')
  }
}