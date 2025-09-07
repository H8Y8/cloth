import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { UserRepository } from '../../../lib/repositories/user.repository'
import { prisma } from '../../../lib/database'

// Mock Prisma
jest.mock('../../../lib/database', () => ({
  prisma: {
    user: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
      upsert: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
    uploadedFile: {
      count: jest.fn(),
    },
    tryOnJob: {
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}))

const mockPrisma = prisma as any

describe('UserRepository', () => {
  let userRepository: UserRepository

  beforeEach(() => {
    userRepository = new UserRepository()
    jest.clearAllMocks()
  })

  describe('create', () => {
    it('should create a new user', async () => {
      const userData = {
        deviceId: 'device-123',
        ipAddress: '192.168.1.1',
      }

      const expectedUser = {
        id: 'user-1',
        ...userData,
        dailyUsageCount: 0,
        lastUsedAt: new Date(),
        isBlocked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      mockPrisma.user.create.mockResolvedValue(expectedUser)

      const result = await userRepository.create(userData)

      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: userData,
      })
      expect(result).toEqual(expectedUser)
    })
  })

  describe('findByDeviceId', () => {
    it('should find user by device ID', async () => {
      const deviceId = 'device-123'
      const expectedUser = {
        id: 'user-1',
        deviceId,
        ipAddress: '192.168.1.1',
        dailyUsageCount: 5,
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.findUnique.mockResolvedValue(expectedUser)

      const result = await userRepository.findByDeviceId(deviceId)

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { deviceId },
      })
      expect(result).toEqual(expectedUser)
    })

    it('should return null if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null)

      const result = await userRepository.findByDeviceId('nonexistent')

      expect(result).toBeNull()
    })
  })

  describe('incrementUsageCount', () => {
    it('should increment user usage count and update last used time', async () => {
      const userId = 'user-1'
      const updatedUser = {
        id: userId,
        deviceId: 'device-123',
        ipAddress: '192.168.1.1',
        dailyUsageCount: 6,
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.update.mockResolvedValue(updatedUser)

      const result = await userRepository.incrementUsageCount(userId)

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: {
          dailyUsageCount: { increment: 1 },
          lastUsedAt: expect.any(Date),
        },
      })
      expect(result).toEqual(updatedUser)
    })
  })

  describe('findOrCreateByDeviceId', () => {
    it('should create new user if not exists', async () => {
      const deviceId = 'new-device-123'
      const ipAddress = '192.168.1.100'
      const newUser = {
        id: 'user-new',
        deviceId,
        ipAddress,
        dailyUsageCount: 0,
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.upsert.mockResolvedValue(newUser)

      const result = await userRepository.findOrCreateByDeviceId(deviceId, ipAddress)

      expect(mockPrisma.user.upsert).toHaveBeenCalledWith({
        where: { deviceId },
        update: {
          ipAddress,
          lastUsedAt: expect.any(Date),
        },
        create: {
          deviceId,
          ipAddress,
          dailyUsageCount: 0,
          lastUsedAt: expect.any(Date),
        },
      })
      expect(result).toEqual(newUser)
    })

    it('should update existing user', async () => {
      const deviceId = 'existing-device-123'
      const ipAddress = '192.168.1.200'
      const existingUser = {
        id: 'user-existing',
        deviceId,
        ipAddress,
        dailyUsageCount: 3,
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.upsert.mockResolvedValue(existingUser)

      const result = await userRepository.findOrCreateByDeviceId(deviceId, ipAddress)

      expect(result).toEqual(existingUser)
    })
  })

  describe('hasExceededDailyLimit', () => {
    it('should return true if user has exceeded daily limit', async () => {
      const userId = 'user-1'
      const userWithHighUsage = {
        id: userId,
        deviceId: 'device-123',
        ipAddress: '192.168.1.1',
        dailyUsageCount: 25, // Exceeds default limit of 20
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.findUnique.mockResolvedValue(userWithHighUsage)

      const result = await userRepository.hasExceededDailyLimit(userId)

      expect(result).toBe(true)
    })

    it('should return false if user has not exceeded daily limit', async () => {
      const userId = 'user-1'
      const userWithLowUsage = {
        id: userId,
        deviceId: 'device-123',
        ipAddress: '192.168.1.1',
        dailyUsageCount: 15, // Below default limit of 20
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.findUnique.mockResolvedValue(userWithLowUsage)

      const result = await userRepository.hasExceededDailyLimit(userId)

      expect(result).toBe(false)
    })

    it('should return true if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null)

      const result = await userRepository.hasExceededDailyLimit('nonexistent')

      expect(result).toBe(true)
    })
  })

  describe('getUsageStats', () => {
    it('should return usage statistics for date range', async () => {
      const dateRange = {
        from: new Date('2024-01-01'),
        to: new Date('2024-01-31'),
      }

      mockPrisma.user.count
        .mockResolvedValueOnce(100) // totalUsers
        .mockResolvedValueOnce(85)  // activeUsers

      mockPrisma.uploadedFile.count.mockResolvedValue(500) // totalUploads
      mockPrisma.tryOnJob.count.mockResolvedValue(200) // totalJobs

      const result = await userRepository.getUsageStats(dateRange)

      expect(result).toEqual({
        totalUsers: 100,
        activeUsers: 85,
        totalUploads: 500,
        totalJobs: 200,
      })

      expect(mockPrisma.user.count).toHaveBeenCalledTimes(2)
      expect(mockPrisma.uploadedFile.count).toHaveBeenCalledTimes(1)
      expect(mockPrisma.tryOnJob.count).toHaveBeenCalledTimes(1)
    })
  })

  describe('blockUser', () => {
    it('should block a user', async () => {
      const userId = 'user-1'
      const blockedUser = {
        id: userId,
        deviceId: 'device-123',
        ipAddress: '192.168.1.1',
        dailyUsageCount: 5,
        lastUsedAt: new Date(),
        isBlocked: true,
      }

      mockPrisma.user.update.mockResolvedValue(blockedUser)

      const result = await userRepository.blockUser(userId, true)

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { isBlocked: true },
      })
      expect(result).toEqual(blockedUser)
    })

    it('should unblock a user', async () => {
      const userId = 'user-1'
      const unblockedUser = {
        id: userId,
        deviceId: 'device-123',
        ipAddress: '192.168.1.1',
        dailyUsageCount: 5,
        lastUsedAt: new Date(),
        isBlocked: false,
      }

      mockPrisma.user.update.mockResolvedValue(unblockedUser)

      const result = await userRepository.blockUser(userId, false)

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { isBlocked: false },
      })
      expect(result.isBlocked).toBe(false)
    })
  })
})