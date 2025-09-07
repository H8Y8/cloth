// Storage provider exports
export { BaseStorageProvider, type IStorageProvider } from './base.storage'
export { R2StorageProvider } from './r2.storage'
export { SupabaseStorageProvider } from './supabase.storage'
export { LocalStorageProvider } from './local.storage'

// Storage types
export type {
  UploadOptions,
  UploadResult,
  StorageMetadata,
  StorageFile,
} from './base.storage'

import { IStorageProvider } from './base.storage'
import { R2StorageProvider } from './r2.storage'
import { SupabaseStorageProvider } from './supabase.storage'
import { LocalStorageProvider } from './local.storage'

// Storage configuration types
export interface R2Config {
  bucketName: string
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  region?: string
}

export interface SupabaseConfig {
  bucketName: string
  supabaseUrl: string
  supabaseAnonKey: string
  serviceRoleKey?: string
}

export interface LocalConfig {
  basePath?: string
}

export type StorageConfig = 
  | { provider: 'r2'; config: R2Config }
  | { provider: 'supabase'; config: SupabaseConfig }
  | { provider: 'local'; config: LocalConfig }

// Storage factory
export class StorageFactory {
  private static instance: IStorageProvider | null = null

  static async create(config: StorageConfig): Promise<IStorageProvider> {
    switch (config.provider) {
      case 'r2':
        return new R2StorageProvider(
          config.config.bucketName,
          config.config.region || 'auto',
          config.config.accountId,
          config.config.accessKeyId,
          config.config.secretAccessKey
        )

      case 'supabase':
        return new SupabaseStorageProvider(
          config.config.bucketName,
          config.config.supabaseUrl,
          config.config.supabaseAnonKey,
          config.config.serviceRoleKey
        )

      case 'local':
        const localStorage = new LocalStorageProvider(config.config.basePath)
        await localStorage.init()
        return localStorage

      default:
        throw new Error(`Unsupported storage provider: ${(config as any).provider}`)
    }
  }

  static async getInstance(): Promise<IStorageProvider> {
    if (!this.instance) {
      // Get configuration from environment variables
      const provider = process.env.STORAGE_PROVIDER || 'local'
      
      let config: StorageConfig

      switch (provider) {
        case 'r2':
          config = {
            provider: 'r2',
            config: {
              bucketName: process.env.R2_BUCKET_NAME!,
              accountId: process.env.R2_ACCOUNT_ID!,
              accessKeyId: process.env.R2_ACCESS_KEY_ID!,
              secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
              region: process.env.R2_REGION,
            },
          }
          break

        case 'supabase':
          config = {
            provider: 'supabase',
            config: {
              bucketName: process.env.SUPABASE_BUCKET_NAME!,
              supabaseUrl: process.env.SUPABASE_URL!,
              supabaseAnonKey: process.env.SUPABASE_ANON_KEY!,
              serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
            },
          }
          break

        case 'local':
        default:
          config = {
            provider: 'local',
            config: {
              basePath: process.env.LOCAL_STORAGE_PATH || './uploads',
            },
          }
          break
      }

      this.instance = await this.create(config)
    }

    return this.instance
  }

  static reset(): void {
    this.instance = null
  }
}

// Storage service class for high-level operations
export class StorageService {
  private storage: IStorageProvider

  constructor(storage: IStorageProvider) {
    this.storage = storage
  }

  // Generate unique key for uploaded files
  generateKey(fileType: 'person_photo' | 'product_image', originalFilename: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 8)
    const extension = originalFilename.split('.').pop()?.toLowerCase() || 'jpg'
    
    return `${fileType}/${timestamp}-${random}.${extension}`
  }

  // Upload with automatic key generation
  async uploadFile(
    buffer: Buffer,
    originalFilename: string,
    fileType: 'person_photo' | 'product_image',
    options?: {
      publicRead?: boolean
      metadata?: Record<string, string>
    }
  ): Promise<{
    key: string
    url: string
    size: number
  }> {
    const key = this.generateKey(fileType, originalFilename)
    const contentType = this.getContentType(originalFilename)

    const result = await this.storage.upload(key, buffer, {
      contentType,
      publicRead: options?.publicRead || false,
      metadata: {
        originalFilename,
        fileType,
        uploadedAt: new Date().toISOString(),
        ...options?.metadata,
      },
    })

    return {
      key: result.key,
      url: result.url,
      size: result.size,
    }
  }

  // Get signed download URL
  async getDownloadUrl(key: string, expiresInMinutes: number = 15): Promise<string> {
    return await this.storage.getSignedUrl(key, 'get', expiresInMinutes * 60)
  }

  // Download file directly
  async downloadFile(key: string): Promise<Buffer> {
    return await this.storage.download(key)
  }

  // Get signed upload URL for direct client uploads
  async getUploadUrl(
    originalFilename: string,
    fileType: 'person_photo' | 'product_image',
    expiresInMinutes: number = 15
  ): Promise<{
    key: string
    uploadUrl: string
    expiresAt: Date
  }> {
    const key = this.generateKey(fileType, originalFilename)
    const uploadUrl = await this.storage.getSignedUrl(key, 'put', expiresInMinutes * 60)
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000)

    return {
      key,
      uploadUrl,
      expiresAt,
    }
  }

  // Clean up expired files
  async cleanupExpiredFiles(keys: string[]): Promise<{
    deleted: string[]
    failed: string[]
  }> {
    return await this.storage.deleteMany(keys)
  }

  // Get file info
  async getFileInfo(key: string): Promise<{
    exists: boolean
    metadata?: StorageMetadata
  }> {
    const exists = await this.storage.exists(key)
    const metadata = exists ? await this.storage.getMetadata(key) : undefined

    return { exists, metadata }
  }

  // Copy file (for creating backups or moving between folders)
  async copyFile(sourceKey: string, destinationKey: string): Promise<void> {
    await this.storage.copy(sourceKey, destinationKey)
  }

  // Move file
  async moveFile(sourceKey: string, destinationKey: string): Promise<void> {
    await this.storage.move(sourceKey, destinationKey)
  }

  private getContentType(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase()
    
    const mimeTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
    }

    return mimeTypes[extension || ''] || 'application/octet-stream'
  }
}

// Export singleton instance
export const getStorageService = async (): Promise<StorageService> => {
  const storage = await StorageFactory.getInstance()
  return new StorageService(storage)
}