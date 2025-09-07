import fs from 'fs/promises'
import path from 'path'
import { createReadStream, createWriteStream } from 'fs'
import { BaseStorageProvider, UploadOptions, UploadResult, StorageMetadata, StorageFile } from './base.storage'

export class LocalStorageProvider extends BaseStorageProvider {
  private basePath: string

  constructor(basePath: string = './uploads') {
    super('local', 'local', `file://${basePath}`)
    this.basePath = path.resolve(basePath)
  }

  async init(): Promise<void> {
    try {
      await fs.mkdir(this.basePath, { recursive: true })
    } catch (error) {
      console.error('Failed to create storage directory:', error)
    }
  }

  private getFilePath(key: string): string {
    // Sanitize the key to prevent directory traversal
    const sanitizedKey = key.replace(/\.\./g, '').replace(/^\/+/, '')
    return path.join(this.basePath, sanitizedKey)
  }

  private async ensureDirectoryExists(filePath: string): Promise<void> {
    const directory = path.dirname(filePath)
    await fs.mkdir(directory, { recursive: true })
  }

  async upload(key: string, buffer: Buffer, options?: UploadOptions): Promise<UploadResult> {
    const filePath = this.getFilePath(key)
    await this.ensureDirectoryExists(filePath)

    await fs.writeFile(filePath, buffer)

    // Store metadata in a separate file if provided
    if (options?.metadata) {
      const metadataPath = `${filePath}.metadata`
      const metadata = {
        contentType: options.contentType || this.getContentType(key),
        size: buffer.length,
        uploadedAt: new Date().toISOString(),
        ...options.metadata,
      }
      await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2))
    }

    return {
      key,
      url: `file://${filePath}`,
      size: buffer.length,
      metadata: options?.metadata,
    }
  }

  async download(key: string): Promise<Buffer> {
    const filePath = this.getFilePath(key)
    
    try {
      return await fs.readFile(filePath)
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        throw new Error(`File not found: ${key}`)
      }
      throw error
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = this.getFilePath(key)
    const metadataPath = `${filePath}.metadata`

    try {
      await fs.unlink(filePath)
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error
      }
    }

    // Also delete metadata file if it exists
    try {
      await fs.unlink(metadataPath)
    } catch (error) {
      // Ignore if metadata file doesn't exist
    }
  }

  async getSignedUrl(key: string, operation: 'get' | 'put', expiresIn?: number): Promise<string> {
    // For local storage, we'll return a simple file URL
    // In a real implementation, you might want to implement URL signing
    const filePath = this.getFilePath(key)
    return `file://${filePath}`
  }

  async exists(key: string): Promise<boolean> {
    const filePath = this.getFilePath(key)
    
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  async getMetadata(key: string): Promise<StorageMetadata | null> {
    const filePath = this.getFilePath(key)
    const metadataPath = `${filePath}.metadata`

    try {
      const stats = await fs.stat(filePath)
      
      // Try to read custom metadata file
      let customMetadata: any = {}
      try {
        const metadataContent = await fs.readFile(metadataPath, 'utf-8')
        customMetadata = JSON.parse(metadataContent)
      } catch {
        // Metadata file doesn't exist or is invalid, ignore
      }

      return {
        contentType: customMetadata.contentType || this.getContentType(key),
        size: stats.size,
        lastModified: stats.mtime,
        etag: `${stats.mtime.getTime()}-${stats.size}`, // Simple ETag
        metadata: customMetadata,
      }
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null
      }
      throw error
    }
  }

  async listFiles(prefix?: string, limit?: number): Promise<StorageFile[]> {
    const searchPath = prefix ? path.join(this.basePath, prefix) : this.basePath
    const files: StorageFile[] = []

    const scanDirectory = async (dir: string, currentPrefix: string = '') => {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true })
        
        for (const entry of entries) {
          if (files.length >= (limit || 1000)) {
            break
          }

          const fullPath = path.join(dir, entry.name)
          const relativePath = currentPrefix ? `${currentPrefix}/${entry.name}` : entry.name

          if (entry.isDirectory()) {
            await scanDirectory(fullPath, relativePath)
          } else if (entry.isFile() && !entry.name.endsWith('.metadata')) {
            const stats = await fs.stat(fullPath)
            
            files.push({
              key: relativePath,
              size: stats.size,
              lastModified: stats.mtime,
              etag: `${stats.mtime.getTime()}-${stats.size}`,
              url: `file://${fullPath}`,
            })
          }
        }
      } catch (error) {
        // Ignore directories that can't be read
      }
    }

    await scanDirectory(searchPath, prefix)
    
    // Sort by last modified (newest first)
    files.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime())

    return files
  }

  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const sourcePath = this.getFilePath(sourceKey)
    const destinationPath = this.getFilePath(destinationKey)
    
    await this.ensureDirectoryExists(destinationPath)
    await fs.copyFile(sourcePath, destinationPath)

    // Copy metadata file if it exists
    const sourceMetadataPath = `${sourcePath}.metadata`
    const destinationMetadataPath = `${destinationPath}.metadata`
    
    try {
      await fs.copyFile(sourceMetadataPath, destinationMetadataPath)
    } catch {
      // Metadata file doesn't exist, ignore
    }
  }

  async move(sourceKey: string, destinationKey: string): Promise<void> {
    const sourcePath = this.getFilePath(sourceKey)
    const destinationPath = this.getFilePath(destinationKey)
    
    await this.ensureDirectoryExists(destinationPath)
    await fs.rename(sourcePath, destinationPath)

    // Move metadata file if it exists
    const sourceMetadataPath = `${sourcePath}.metadata`
    const destinationMetadataPath = `${destinationPath}.metadata`
    
    try {
      await fs.rename(sourceMetadataPath, destinationMetadataPath)
    } catch {
      // Metadata file doesn't exist, ignore
    }
  }

  // Local storage specific methods
  async getUsageStats(): Promise<{
    totalFiles: number
    totalSize: number
    lastModified?: Date
  }> {
    let totalFiles = 0
    let totalSize = 0
    let lastModified: Date | undefined

    const scanDirectory = async (dir: string) => {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true })
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)

          if (entry.isDirectory()) {
            await scanDirectory(fullPath)
          } else if (entry.isFile() && !entry.name.endsWith('.metadata')) {
            const stats = await fs.stat(fullPath)
            totalFiles++
            totalSize += stats.size
            
            if (!lastModified || stats.mtime > lastModified) {
              lastModified = stats.mtime
            }
          }
        }
      } catch (error) {
        // Ignore directories that can't be read
      }
    }

    await scanDirectory(this.basePath)

    return {
      totalFiles,
      totalSize,
      lastModified,
    }
  }

  async cleanup(): Promise<{ deletedFiles: number; deletedSize: number }> {
    let deletedFiles = 0
    let deletedSize = 0

    const cleanDirectory = async (dir: string) => {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true })
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)

          if (entry.isDirectory()) {
            await cleanDirectory(fullPath)
            
            // Try to remove directory if empty
            try {
              const remainingEntries = await fs.readdir(fullPath)
              if (remainingEntries.length === 0) {
                await fs.rmdir(fullPath)
              }
            } catch {
              // Directory not empty or other error, ignore
            }
          }
        }
      } catch (error) {
        // Ignore directories that can't be read
      }
    }

    await cleanDirectory(this.basePath)

    return { deletedFiles, deletedSize }
  }

  // Stream support for large files
  async downloadStream(key: string): Promise<NodeJS.ReadableStream> {
    const filePath = this.getFilePath(key)
    return createReadStream(filePath)
  }

  async uploadStream(
    key: string,
    stream: NodeJS.ReadableStream,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const filePath = this.getFilePath(key)
    await this.ensureDirectoryExists(filePath)

    const writeStream = createWriteStream(filePath)
    
    return new Promise((resolve, reject) => {
      let size = 0
      
      stream.on('data', (chunk) => {
        size += chunk.length
      })
      
      stream.pipe(writeStream)
      
      writeStream.on('finish', async () => {
        // Store metadata if provided
        if (options?.metadata) {
          const metadataPath = `${filePath}.metadata`
          const metadata = {
            contentType: options.contentType || this.getContentType(key),
            size,
            uploadedAt: new Date().toISOString(),
            ...options.metadata,
          }
          await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2))
        }

        resolve({
          key,
          url: `file://${filePath}`,
          size,
          metadata: options?.metadata,
        })
      })
      
      writeStream.on('error', reject)
      stream.on('error', reject)
    })
  }
}