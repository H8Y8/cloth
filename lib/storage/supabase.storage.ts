import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { BaseStorageProvider, UploadOptions, UploadResult, StorageMetadata, StorageFile } from './base.storage'

export class SupabaseStorageProvider extends BaseStorageProvider {
  private supabase: SupabaseClient

  constructor(
    bucketName: string,
    supabaseUrl: string,
    supabaseAnonKey: string,
    serviceRoleKey?: string
  ) {
    super(bucketName, 'supabase', supabaseUrl)
    
    // Use service role key for admin operations, anon key otherwise
    const apiKey = serviceRoleKey || supabaseAnonKey
    
    this.supabase = createClient(supabaseUrl, apiKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  }

  async upload(key: string, buffer: Buffer, options?: UploadOptions): Promise<UploadResult> {
    const contentType = options?.contentType || this.getContentType(key)
    
    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .upload(key, buffer, {
        contentType,
        metadata: options?.metadata,
        cacheControl: options?.cacheControl || '3600', // 1 hour
        upsert: false,
      })

    if (error) {
      throw new Error(`Upload failed: ${error.message}`)
    }

    // Get public URL or signed URL based on options
    let url: string
    if (options?.publicRead) {
      const { data: urlData } = this.supabase.storage
        .from(this.bucketName)
        .getPublicUrl(key)
      url = urlData.publicUrl
    } else {
      url = await this.getSignedUrl(key, 'get', 900) // 15 minutes default
    }

    return {
      key: data.path,
      url,
      etag: data.id || '',
      size: buffer.length,
      metadata: options?.metadata,
    }
  }

  async download(key: string): Promise<Buffer> {
    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .download(key)

    if (error) {
      throw new Error(`Download failed: ${error.message}`)
    }

    if (!data) {
      throw new Error(`File not found: ${key}`)
    }

    // Convert Blob to Buffer
    const arrayBuffer = await data.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }

  async delete(key: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .remove([key])

    if (error) {
      throw new Error(`Delete failed: ${error.message}`)
    }
  }

  async deleteMany(keys: string[]): Promise<{ deleted: string[]; failed: string[] }> {
    if (keys.length === 0) {
      return { deleted: [], failed: [] }
    }

    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .remove(keys)

    if (error) {
      console.error('Batch delete error:', error)
      // If batch delete fails, try individual deletes
      return await super.deleteMany(keys)
    }

    const deleted = data?.map(item => item.name).filter(Boolean) || []
    const failed = keys.filter(key => !deleted.includes(key))

    return { deleted, failed }
  }

  async getSignedUrl(key: string, operation: 'get' | 'put', expiresIn: number = 900): Promise<string> {
    if (operation === 'get') {
      const { data, error } = await this.supabase.storage
        .from(this.bucketName)
        .createSignedUrl(key, expiresIn)

      if (error) {
        throw new Error(`Failed to create signed URL: ${error.message}`)
      }

      return data.signedUrl
    } else {
      // Supabase doesn't support signed URLs for uploads directly
      // Return a regular upload URL (requires authentication)
      const { data, error } = await this.supabase.storage
        .from(this.bucketName)
        .createSignedUploadUrl(key)

      if (error) {
        throw new Error(`Failed to create signed upload URL: ${error.message}`)
      }

      return data.signedUrl
    }
  }

  async exists(key: string): Promise<boolean> {
    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .list('', {
        search: key,
        limit: 1,
      })

    if (error) {
      return false
    }

    return data.some(file => file.name === key)
  }

  async getMetadata(key: string): Promise<StorageMetadata | null> {
    // Supabase doesn't have a direct metadata endpoint
    // We need to use the list endpoint and find our file
    const pathParts = key.split('/')
    const filename = pathParts.pop()
    const directory = pathParts.join('/')

    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .list(directory || '', {
        search: filename,
        limit: 100,
      })

    if (error || !data) {
      return null
    }

    const file = data.find(f => f.name === filename || `${directory}/${f.name}` === key)
    
    if (!file) {
      return null
    }

    return {
      contentType: file.metadata?.mimetype || 'application/octet-stream',
      size: file.metadata?.size || 0,
      lastModified: new Date(file.updated_at || file.created_at),
      etag: file.id || '',
      metadata: file.metadata,
    }
  }

  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .copy(sourceKey, destinationKey)

    if (error) {
      throw new Error(`Copy failed: ${error.message}`)
    }
  }

  async move(sourceKey: string, destinationKey: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .move(sourceKey, destinationKey)

    if (error) {
      throw new Error(`Move failed: ${error.message}`)
    }
  }

  async listFiles(prefix?: string, limit?: number): Promise<StorageFile[]> {
    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .list(prefix || '', {
        limit: limit || 1000,
        sortBy: { column: 'created_at', order: 'desc' },
      })

    if (error) {
      throw new Error(`List failed: ${error.message}`)
    }

    return (data || []).map(file => {
      const fullPath = prefix ? `${prefix}/${file.name}` : file.name
      
      return {
        key: fullPath,
        size: file.metadata?.size || 0,
        lastModified: new Date(file.updated_at || file.created_at),
        etag: file.id || '',
        url: this.getPublicUrl(fullPath),
      }
    })
  }

  // Supabase-specific methods
  getPublicUrl(key: string): string {
    const { data } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(key)
    
    return data.publicUrl
  }

  async createBucket(options?: {
    public?: boolean
    allowedMimeTypes?: string[]
    fileSizeLimit?: number
  }): Promise<void> {
    const { error } = await this.supabase.storage.createBucket(this.bucketName, {
      public: options?.public || false,
      allowedMimeTypes: options?.allowedMimeTypes,
      fileSizeLimit: options?.fileSizeLimit,
    })

    if (error && !error.message.includes('already exists')) {
      throw new Error(`Create bucket failed: ${error.message}`)
    }
  }

  async updateBucket(options: {
    public?: boolean
    allowedMimeTypes?: string[]
    fileSizeLimit?: number
  }): Promise<void> {
    const { error } = await this.supabase.storage.updateBucket(this.bucketName, {
      public: options.public,
      allowedMimeTypes: options.allowedMimeTypes,
      fileSizeLimit: options.fileSizeLimit,
    })

    if (error) {
      throw new Error(`Update bucket failed: ${error.message}`)
    }
  }

  async getBucketInfo(): Promise<{
    id: string
    name: string
    public: boolean
    created_at: string
    updated_at: string
    allowed_mime_types?: string[]
    file_size_limit?: number
  } | null> {
    const { data, error } = await this.supabase.storage.getBucket(this.bucketName)

    if (error) {
      return null
    }

    return data
  }

  // Upload with progress tracking
  async uploadWithProgress(
    key: string,
    file: File | Buffer,
    options?: UploadOptions & {
      onProgress?: (progress: { loaded: number; total: number }) => void
    }
  ): Promise<UploadResult> {
    const contentType = options?.contentType || this.getContentType(key)
    
    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .upload(key, file, {
        contentType,
        metadata: options?.metadata,
        cacheControl: options?.cacheControl || '3600',
        upsert: false,
      })

    if (error) {
      throw new Error(`Upload failed: ${error.message}`)
    }

    const url = options?.publicRead 
      ? this.getPublicUrl(key)
      : await this.getSignedUrl(key, 'get', 900)

    const size = file instanceof Buffer ? file.length : file.size

    return {
      key: data.path,
      url,
      etag: data.id || '',
      size,
      metadata: options?.metadata,
    }
  }

  // Transform images on the fly (Supabase feature)
  getTransformedImageUrl(
    key: string,
    options: {
      width?: number
      height?: number
      resize?: 'cover' | 'contain' | 'fill'
      format?: 'webp' | 'avif'
      quality?: number
    }
  ): string {
    const { data } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(key, {
        transform: {
          width: options.width,
          height: options.height,
          resize: options.resize || 'cover',
          format: options.format,
          quality: options.quality,
        },
      })

    return data.publicUrl
  }
}