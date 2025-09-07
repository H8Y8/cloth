import { PrismaClient } from '@prisma/client'

// Global variable to store the Prisma client instance
declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined
}

// Create a new Prisma client instance or reuse existing one
export const prisma =
  global.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error', 'warn'],
    errorFormat: 'pretty',
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  })

// In development, save the client instance to global to prevent multiple instances
if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect()
})

// Database connection helper
export async function connectToDatabase() {
  try {
    await prisma.$connect()
    console.log('📦 Connected to database')
  } catch (error) {
    console.error('❌ Database connection failed:', error)
    process.exit(1)
  }
}

// Database health check
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch {
    return false
  }
}

// Transaction helper
export async function withTransaction<T>(
  callback: (tx: PrismaClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(callback)
}

// Bulk operations helpers
export async function bulkCreate<T extends Record<string, unknown>>(
  model: keyof PrismaClient,
  data: T[]
): Promise<void> {
  const modelInstance = prisma[model] as any
  if (modelInstance?.createMany) {
    await modelInstance.createMany({
      data,
      skipDuplicates: true,
    })
  }
}

export async function bulkUpdate<T extends Record<string, unknown>>(
  model: keyof PrismaClient,
  where: Record<string, unknown>,
  data: Partial<T>
): Promise<number> {
  const modelInstance = prisma[model] as any
  if (modelInstance?.updateMany) {
    const result = await modelInstance.updateMany({
      where,
      data,
    })
    return result.count
  }
  return 0
}

export async function bulkDelete(
  model: keyof PrismaClient,
  where: Record<string, unknown>
): Promise<number> {
  const modelInstance = prisma[model] as any
  if (modelInstance?.deleteMany) {
    const result = await modelInstance.deleteMany({
      where,
    })
    return result.count
  }
  return 0
}