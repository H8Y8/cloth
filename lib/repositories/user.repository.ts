import { Prisma } from '@prisma/client'
import { BaseRepository } from './base.repository'
import {
  User,
  UserWithFiles,
  CreateUserInput,
  UpdateUserInput,
  UserWhereInput,
  UserFilters,
  PaginationInput,
  PaginatedResult,
} from '../models'

export interface IUserRepository {
  create(data: CreateUserInput): Promise<User>
  findById(id: string): Promise<User | null>
  findByDeviceId(deviceId: string): Promise<User | null>
  findByIpAddress(ipAddress: string): Promise<User[]>
  findWithFiles(id: string): Promise<UserWithFiles | null>
  incrementUsageCount(id: string): Promise<User>
  resetDailyUsageCount(date?: Date): Promise<{ count: number }>
  blockUser(id: string, blocked: boolean): Promise<User>
  findActiveUsers(hours: number): Promise<User[]>
  getUsageStats(dateRange: { from: Date; to: Date }): Promise<{
    totalUsers: number
    activeUsers: number
    totalUploads: number
    totalJobs: number
  }>
}

export class UserRepository 
  extends BaseRepository<User, CreateUserInput, UpdateUserInput, UserWhereInput>
  implements IUserRepository {
  
  protected modelName = 'User' as Prisma.ModelName

  async findByDeviceId(deviceId: string): Promise<User | null> {
    return await this.model.findUnique({
      where: { deviceId },
    })
  }

  async findByIpAddress(ipAddress: string): Promise<User[]> {
    return await this.model.findMany({
      where: { ipAddress },
      orderBy: { lastUsedAt: 'desc' },
    })
  }

  async findWithFiles(id: string): Promise<UserWithFiles | null> {
    return await this.model.findUnique({
      where: { id },
      include: {
        files: {
          orderBy: { createdAt: 'desc' },
        },
        jobs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })
  }

  async incrementUsageCount(id: string): Promise<User> {
    return await this.model.update({
      where: { id },
      data: {
        dailyUsageCount: { increment: 1 },
        lastUsedAt: new Date(),
      },
    })
  }

  async resetDailyUsageCount(date?: Date): Promise<{ count: number }> {
    const resetDate = date || new Date()
    resetDate.setHours(0, 0, 0, 0)
    
    return await this.model.updateMany({
      where: {
        lastUsedAt: {
          lt: resetDate,
        },
      },
      data: {
        dailyUsageCount: 0,
      },
    })
  }

  async blockUser(id: string, blocked: boolean): Promise<User> {
    return await this.model.update({
      where: { id },
      data: { isBlocked: blocked },
    })
  }

  async findActiveUsers(hours: number = 24): Promise<User[]> {
    const since = new Date()
    since.setHours(since.getHours() - hours)
    
    return await this.model.findMany({
      where: {
        lastUsedAt: { gte: since },
        isBlocked: false,
      },
      orderBy: { lastUsedAt: 'desc' },
    })
  }

  async getUsageStats(dateRange: { from: Date; to: Date }): Promise<{
    totalUsers: number
    activeUsers: number
    totalUploads: number
    totalJobs: number
  }> {
    const { from, to } = dateRange

    const [totalUsers, activeUsers, totalUploads, totalJobs] = await Promise.all([
      this.model.count({
        where: {
          createdAt: { gte: from, lte: to },
        },
      }),
      this.model.count({
        where: {
          lastUsedAt: { gte: from, lte: to },
          isBlocked: false,
        },
      }),
      this.db.uploadedFile.count({
        where: {
          createdAt: { gte: from, lte: to },
        },
      }),
      this.db.tryOnJob.count({
        where: {
          createdAt: { gte: from, lte: to },
        },
      }),
    ])

    return {
      totalUsers,
      activeUsers,
      totalUploads,
      totalJobs,
    }
  }

  // Advanced filtering
  async findManyWithFilters(
    filters: UserFilters,
    pagination?: PaginationInput
  ): Promise<PaginatedResult<User>> {
    const where: UserWhereInput = {}

    if (filters.deviceId) {
      where.deviceId = { contains: filters.deviceId, mode: 'insensitive' }
    }

    if (filters.ipAddress) {
      where.ipAddress = filters.ipAddress
    }

    if (filters.isBlocked !== undefined) {
      where.isBlocked = filters.isBlocked
    }

    if (filters.dateRange) {
      where.createdAt = {}
      if (filters.dateRange.from) {
        where.createdAt.gte = filters.dateRange.from
      }
      if (filters.dateRange.to) {
        where.createdAt.lte = filters.dateRange.to
      }
    }

    return await this.findMany({
      where,
      pagination,
      orderBy: { lastUsedAt: 'desc' },
    })
  }

  // Find or create user by device ID
  async findOrCreateByDeviceId(
    deviceId: string,
    ipAddress: string
  ): Promise<User> {
    return await this.model.upsert({
      where: { deviceId },
      update: {
        ipAddress,
        lastUsedAt: new Date(),
      },
      create: {
        deviceId,
        ipAddress,
        dailyUsageCount: 0,
        lastUsedAt: new Date(),
      },
    })
  }

  // Check if user has exceeded daily limit
  async hasExceededDailyLimit(
    id: string,
    limit: number = 20
  ): Promise<boolean> {
    const user = await this.findById(id)
    if (!user) return true
    
    return user.dailyUsageCount >= limit
  }

  // Get users by usage patterns
  async findHighUsageUsers(minUsage: number = 10): Promise<User[]> {
    return await this.model.findMany({
      where: {
        dailyUsageCount: { gte: minUsage },
        isBlocked: false,
      },
      orderBy: { dailyUsageCount: 'desc' },
    })
  }

  // Cleanup inactive users (GDPR compliance)
  async cleanupInactiveUsers(daysInactive: number = 90): Promise<{ count: number }> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysInactive)

    return await this.model.deleteMany({
      where: {
        lastUsedAt: { lt: cutoffDate },
        jobs: { none: {} }, // Only delete users with no jobs
        files: { none: {} }, // Only delete users with no files
      },
    })
  }
}