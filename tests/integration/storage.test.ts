import { describe, expect, it, beforeAll, afterAll } from '@jest/globals'
import { LocalStorageProvider } from '../../lib/storage/local.storage'
import { StorageService } from '../../lib/storage'
import fs from 'fs/promises'
import path from 'path'

describe('Storage Integration Tests', () => {
  let storage: LocalStorageProvider
  let storageService: StorageService
  const testDir = './test-uploads'

  beforeAll(async () => {
    storage = new LocalStorageProvider(testDir)
    await storage.init()
    storageService = new StorageService(storage)
  })

  afterAll(async () => {
    // Clean up test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true })
    } catch (error) {
      // Ignore cleanup errors
    }
  })

  describe('LocalStorageProvider', () => {
    const testKey = 'test/sample.jpg'
    const testBuffer = Buffer.from('test file content')

    it('should upload a file', async () => {
      const result = await storage.upload(testKey, testBuffer, {
        contentType: 'image/jpeg',
        metadata: { originalName: 'sample.jpg' },
      })

      expect(result).toMatchObject({
        key: testKey,
        size: testBuffer.length,
        url: expect.stringContaining('file://'),
      })
    })

    it('should check if file exists', async () => {
      const exists = await storage.exists(testKey)
      expect(exists).toBe(true)
    })

    it('should get file metadata', async () => {
      const metadata = await storage.getMetadata(testKey)
      
      expect(metadata).toMatchObject({
        contentType: 'image/jpeg',
        size: testBuffer.length,
      })
    })

    it('should download a file', async () => {
      const downloadedBuffer = await storage.download(testKey)
      expect(downloadedBuffer).toEqual(testBuffer)
    })

    it('should list files', async () => {
      const files = await storage.listFiles('test/')
      expect(files).toHaveLength(1)
      expect(files[0].key).toBe('sample.jpg')
    })

    it('should copy a file', async () => {
      const copyKey = 'test/copy.jpg'
      await storage.copy(testKey, copyKey)
      
      const exists = await storage.exists(copyKey)
      expect(exists).toBe(true)
      
      const downloadedBuffer = await storage.download(copyKey)
      expect(downloadedBuffer).toEqual(testBuffer)
    })

    it('should move a file', async () => {
      const oldKey = 'test/copy.jpg'
      const newKey = 'test/moved.jpg'
      
      await storage.move(oldKey, newKey)
      
      const oldExists = await storage.exists(oldKey)
      const newExists = await storage.exists(newKey)
      
      expect(oldExists).toBe(false)
      expect(newExists).toBe(true)
    })

    it('should delete multiple files', async () => {
      const result = await storage.deleteMany([testKey, 'test/moved.jpg'])
      
      expect(result.deleted).toContain(testKey)
      expect(result.deleted).toContain('test/moved.jpg')
      expect(result.failed).toHaveLength(0)
    })

    it('should get usage stats', async () => {
      // Upload a few more files for testing
      await storage.upload('stats/file1.jpg', Buffer.from('content1'), { contentType: 'image/jpeg' })
      await storage.upload('stats/file2.png', Buffer.from('content2'), { contentType: 'image/png' })
      
      const stats = await storage.getUsageStats()
      
      expect(stats.totalFiles).toBeGreaterThanOrEqual(2)
      expect(stats.totalSize).toBeGreaterThan(0)
      expect(stats.lastModified).toBeInstanceOf(Date)
    })
  })

  describe('StorageService', () => {
    it('should generate unique keys', () => {
      const key1 = storageService.generateKey('person_photo', 'test.jpg')
      const key2 = storageService.generateKey('person_photo', 'test.jpg')
      
      expect(key1).not.toBe(key2)
      expect(key1).toMatch(/^person_photo\/\d+-[a-z0-9]+\.jpg$/)
      expect(key2).toMatch(/^person_photo\/\d+-[a-z0-9]+\.jpg$/)
    })

    it('should upload file with automatic key generation', async () => {
      const buffer = Buffer.from('test image content')
      const originalFilename = 'profile.jpg'
      
      const result = await storageService.uploadFile(
        buffer,
        originalFilename,
        'person_photo',
        {
          publicRead: false,
          metadata: { userId: 'user-123' },
        }
      )

      expect(result).toMatchObject({
        key: expect.stringMatching(/^person_photo\/\d+-[a-z0-9]+\.jpg$/),
        size: buffer.length,
        url: expect.stringContaining('file://'),
      })

      // Verify file was actually uploaded
      const exists = await storage.exists(result.key)
      expect(exists).toBe(true)
    })

    it('should get file info', async () => {
      const buffer = Buffer.from('test content')
      const uploadResult = await storageService.uploadFile(buffer, 'test.png', 'product_image')
      
      const fileInfo = await storageService.getFileInfo(uploadResult.key)
      
      expect(fileInfo.exists).toBe(true)
      expect(fileInfo.metadata).toMatchObject({
        size: buffer.length,
        contentType: 'image/png',
      })
    })

    it('should get download URL', async () => {
      const buffer = Buffer.from('download test')
      const uploadResult = await storageService.uploadFile(buffer, 'download.jpg', 'person_photo')
      
      const downloadUrl = await storageService.getDownloadUrl(uploadResult.key)
      
      expect(downloadUrl).toContain(uploadResult.key)
    })

    it('should get upload URL for direct uploads', async () => {
      const uploadUrlData = await storageService.getUploadUrl('direct.jpg', 'product_image')
      
      expect(uploadUrlData).toMatchObject({
        key: expect.stringMatching(/^product_image\/\d+-[a-z0-9]+\.jpg$/),
        uploadUrl: expect.stringContaining('file://'),
        expiresAt: expect.any(Date),
      })

      expect(uploadUrlData.expiresAt.getTime()).toBeGreaterThan(Date.now())
    })

    it('should copy files', async () => {
      const buffer = Buffer.from('copy test')
      const uploadResult = await storageService.uploadFile(buffer, 'original.jpg', 'person_photo')
      
      const copyKey = storageService.generateKey('product_image', 'copy.jpg')
      await storageService.copyFile(uploadResult.key, copyKey)
      
      const copyInfo = await storageService.getFileInfo(copyKey)
      expect(copyInfo.exists).toBe(true)
      expect(copyInfo.metadata?.size).toBe(buffer.length)
    })

    it('should move files', async () => {
      const buffer = Buffer.from('move test')
      const uploadResult = await storageService.uploadFile(buffer, 'tomove.jpg', 'person_photo')
      
      const newKey = storageService.generateKey('product_image', 'moved.jpg')
      await storageService.moveFile(uploadResult.key, newKey)
      
      const oldExists = (await storageService.getFileInfo(uploadResult.key)).exists
      const newExists = (await storageService.getFileInfo(newKey)).exists
      
      expect(oldExists).toBe(false)
      expect(newExists).toBe(true)
    })

    it('should clean up expired files', async () => {
      const buffer1 = Buffer.from('cleanup1')
      const buffer2 = Buffer.from('cleanup2')
      
      const upload1 = await storageService.uploadFile(buffer1, 'cleanup1.jpg', 'person_photo')
      const upload2 = await storageService.uploadFile(buffer2, 'cleanup2.jpg', 'product_image')
      
      const result = await storageService.cleanupExpiredFiles([upload1.key, upload2.key])
      
      expect(result.deleted).toContain(upload1.key)
      expect(result.deleted).toContain(upload2.key)
      expect(result.failed).toHaveLength(0)
    })
  })

  describe('Error Handling', () => {
    it('should handle non-existent file downloads', async () => {
      await expect(storage.download('nonexistent/file.jpg')).rejects.toThrow('File not found')
    })

    it('should handle non-existent file metadata', async () => {
      const metadata = await storage.getMetadata('nonexistent/file.jpg')
      expect(metadata).toBeNull()
    })

    it('should handle non-existent file existence check', async () => {
      const exists = await storage.exists('nonexistent/file.jpg')
      expect(exists).toBe(false)
    })

    it('should handle deletion of non-existent files gracefully', async () => {
      // Should not throw error
      await expect(storage.delete('nonexistent/file.jpg')).resolves.not.toThrow()
    })
  })
})