import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  CopyObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { BaseStorageProvider, UploadOptions, UploadResult, StorageMetadata, StorageFile } from './base.storage'

export class R2StorageProvider extends BaseStorageProvider {
  private s3Client: S3Client

  constructor(
    bucketName: string,
    region: string,
    accountId: string,
    accessKeyId: string,
    secretAccessKey: string
  ) {
    const baseUrl = `https://${bucketName}.${accountId}.r2.cloudflarestorage.com`
    super(bucketName, region, baseUrl)

    this.s3Client = new S3Client({
      region: 'auto', // R2 uses 'auto' for region
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    })
  }

  async upload(key: string, buffer: Buffer, options?: UploadOptions): Promise<UploadResult> {
    const contentType = options?.contentType || this.getContentType(key)
    
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      Metadata: options?.metadata,
      CacheControl: options?.cacheControl || 'public, max-age=31536000', // 1 year
      ACL: options?.publicRead ? 'public-read' : 'private',
      ServerSideEncryption: options?.encryption ? 'AES256' : undefined,
    })

    const response = await this.s3Client.send(command)
    
    const url = options?.publicRead 
      ? `${this.baseUrl}/${key}`
      : await this.getSignedUrl(key, 'get', 900) // 15 minutes default

    return {
      key,
      url,
      etag: response.ETag,
      size: buffer.length,
      metadata: options?.metadata,
    }
  }

  async download(key: string): Promise<Buffer> {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    })

    const response = await this.s3Client.send(command)
    
    if (!response.Body) {
      throw new Error(`File not found: ${key}`)
    }

    // Convert stream to buffer
    const chunks: Uint8Array[] = []
    const reader = response.Body.transformToWebStream().getReader()
    
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
    }

    return Buffer.concat(chunks)
  }

  async delete(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    })

    await this.s3Client.send(command)
  }

  async deleteMany(keys: string[]): Promise<{ deleted: string[]; failed: string[] }> {
    if (keys.length === 0) {
      return { deleted: [], failed: [] }
    }

    const command = new DeleteObjectsCommand({
      Bucket: this.bucketName,
      Delete: {
        Objects: keys.map(key => ({ Key: key })),
        Quiet: false,
      },
    })

    const response = await this.s3Client.send(command)
    
    const deleted = response.Deleted?.map(obj => obj.Key!).filter(Boolean) || []
    const failed = response.Errors?.map(error => error.Key!).filter(Boolean) || []

    return { deleted, failed }
  }

  async getSignedUrl(key: string, operation: 'get' | 'put', expiresIn: number = 900): Promise<string> {
    let command
    
    if (operation === 'get') {
      command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      })
    } else {
      command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      })
    }

    return await getSignedUrl(this.s3Client, command, { expiresIn })
  }

  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      })
      
      await this.s3Client.send(command)
      return true
    } catch (error: any) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return false
      }
      throw error
    }
  }

  async getMetadata(key: string): Promise<StorageMetadata | null> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      })
      
      const response = await this.s3Client.send(command)
      
      return {
        contentType: response.ContentType || 'application/octet-stream',
        size: response.ContentLength || 0,
        lastModified: response.LastModified || new Date(),
        etag: response.ETag || '',
        metadata: response.Metadata,
      }
    } catch (error: any) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return null
      }
      throw error
    }
  }

  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const command = new CopyObjectCommand({
      Bucket: this.bucketName,
      Key: destinationKey,
      CopySource: `${this.bucketName}/${sourceKey}`,
    })

    await this.s3Client.send(command)
  }

  async listFiles(prefix?: string, limit?: number): Promise<StorageFile[]> {
    const command = new ListObjectsV2Command({
      Bucket: this.bucketName,
      Prefix: prefix,
      MaxKeys: limit || 1000,
    })

    const response = await this.s3Client.send(command)
    
    return (response.Contents || []).map(object => ({
      key: object.Key!,
      size: object.Size || 0,
      lastModified: object.LastModified || new Date(),
      etag: object.ETag || '',
      url: `${this.baseUrl}/${object.Key}`,
    }))
  }

  // R2-specific methods
  async getPublicUrl(key: string): Promise<string> {
    return `${this.baseUrl}/${key}`
  }

  async setPublicAccess(key: string, publicRead: boolean): Promise<void> {
    // R2 doesn't support changing ACL after upload
    // This would require re-uploading the object with new ACL
    throw new Error('R2 does not support changing ACL after upload. Re-upload the object with publicRead option.')
  }

  // Batch operations for better performance
  async uploadMany(
    files: Array<{ key: string; buffer: Buffer; options?: UploadOptions }>
  ): Promise<UploadResult[]> {
    const results = await Promise.allSettled(
      files.map(({ key, buffer, options }) => this.upload(key, buffer, options))
    )

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value
      } else {
        console.error(`Failed to upload ${files[index].key}:`, result.reason)
        throw result.reason
      }
    })
  }

  // Get storage usage statistics
  async getUsageStats(prefix?: string): Promise<{
    totalObjects: number
    totalSize: number
    lastModified?: Date
  }> {
    let totalObjects = 0
    let totalSize = 0
    let lastModified: Date | undefined

    let continuationToken: string | undefined

    do {
      const command = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
        MaxKeys: 1000,
        ContinuationToken: continuationToken,
      })

      const response = await this.s3Client.send(command)
      
      totalObjects += response.KeyCount || 0
      
      for (const object of response.Contents || []) {
        totalSize += object.Size || 0
        
        if (object.LastModified) {
          if (!lastModified || object.LastModified > lastModified) {
            lastModified = object.LastModified
          }
        }
      }

      continuationToken = response.NextContinuationToken
    } while (continuationToken)

    return {
      totalObjects,
      totalSize,
      lastModified,
    }
  }
}