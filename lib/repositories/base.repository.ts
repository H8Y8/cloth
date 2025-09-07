import { PrismaClient, Prisma } from '@prisma/client'
import { prisma } from '../database'
import { PaginatedResult, PaginationInput } from '../models'

// Base repository interface
export interface IBaseRepository<T, CreateInput, UpdateInput, WhereInput> {
  create(data: CreateInput): Promise<T>
  findById(id: string): Promise<T | null>
  findMany(params?: {
    where?: WhereInput
    pagination?: PaginationInput
    orderBy?: Record<string, 'asc' | 'desc'>
    include?: Record<string, boolean>
  }): Promise<PaginatedResult<T>>
  update(id: string, data: UpdateInput): Promise<T>
  delete(id: string): Promise<T>
  count(where?: WhereInput): Promise<number>
}

// Base repository implementation
export abstract class BaseRepository<T, CreateInput, UpdateInput, WhereInput> 
  implements IBaseRepository<T, CreateInput, UpdateInput, WhereInput> {
  
  protected db: PrismaClient
  protected abstract modelName: Prisma.ModelName

  constructor() {
    this.db = prisma
  }

  // Get the model delegate
  protected get model(): any {
    return this.db[this.modelName.toLowerCase() as keyof PrismaClient]
  }

  async create(data: CreateInput): Promise<T> {
    return await this.model.create({ data })
  }

  async findById(id: string): Promise<T | null> {
    return await this.model.findUnique({
      where: { id }
    })
  }

  async findMany(params: {
    where?: WhereInput
    pagination?: PaginationInput
    orderBy?: Record<string, 'asc' | 'desc'>
    include?: Record<string, boolean>
  } = {}): Promise<PaginatedResult<T>> {
    const { where, pagination = {}, orderBy, include } = params
    const { page = 1, limit = 20 } = pagination
    
    const skip = (page - 1) * limit
    
    // Build query options
    const queryOptions: any = {
      where,
      orderBy,
      skip,
      take: limit,
      include,
    }

    // Execute queries in parallel
    const [data, total] = await Promise.all([
      this.model.findMany(queryOptions),
      this.model.count({ where })
    ])

    const totalPages = Math.ceil(total / limit)

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    }
  }

  async update(id: string, data: UpdateInput): Promise<T> {
    return await this.model.update({
      where: { id },
      data,
    })
  }

  async delete(id: string): Promise<T> {
    return await this.model.delete({
      where: { id },
    })
  }

  async count(where?: WhereInput): Promise<number> {
    return await this.model.count({ where })
  }

  // Batch operations
  async createMany(data: CreateInput[]): Promise<{ count: number }> {
    return await this.model.createMany({
      data,
      skipDuplicates: true,
    })
  }

  async updateMany(where: WhereInput, data: Partial<UpdateInput>): Promise<{ count: number }> {
    return await this.model.updateMany({
      where,
      data,
    })
  }

  async deleteMany(where: WhereInput): Promise<{ count: number }> {
    return await this.model.deleteMany({
      where,
    })
  }

  // Transaction support
  async withTransaction<R>(
    callback: (tx: PrismaClient) => Promise<R>
  ): Promise<R> {
    return await this.db.$transaction(callback)
  }

  // Exists check
  async exists(where: WhereInput): Promise<boolean> {
    const count = await this.model.count({ where })
    return count > 0
  }

  // Find first
  async findFirst(params: {
    where?: WhereInput
    orderBy?: Record<string, 'asc' | 'desc'>
    include?: Record<string, boolean>
  }): Promise<T | null> {
    return await this.model.findFirst(params)
  }

  // Upsert
  async upsert(
    where: { id: string },
    update: UpdateInput,
    create: CreateInput
  ): Promise<T> {
    return await this.model.upsert({
      where,
      update,
      create,
    })
  }
}