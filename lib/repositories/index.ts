// Repository exports
export { BaseRepository, type IBaseRepository } from './base.repository'
export { UserRepository, type IUserRepository } from './user.repository'
export { FileRepository, type IFileRepository } from './file.repository'
export { JobRepository, type IJobRepository } from './job.repository'

// Repository factory
import { UserRepository } from './user.repository'
import { FileRepository } from './file.repository'
import { JobRepository } from './job.repository'

export class RepositoryFactory {
  private static userRepository: UserRepository
  private static fileRepository: FileRepository
  private static jobRepository: JobRepository

  static getUserRepository(): UserRepository {
    if (!this.userRepository) {
      this.userRepository = new UserRepository()
    }
    return this.userRepository
  }

  static getFileRepository(): FileRepository {
    if (!this.fileRepository) {
      this.fileRepository = new FileRepository()
    }
    return this.fileRepository
  }

  static getJobRepository(): JobRepository {
    if (!this.jobRepository) {
      this.jobRepository = new JobRepository()
    }
    return this.jobRepository
  }

  // Get all repositories
  static getRepositories() {
    return {
      users: this.getUserRepository(),
      files: this.getFileRepository(),
      jobs: this.getJobRepository(),
    }
  }

  // Cleanup method for testing
  static reset(): void {
    this.userRepository = null as any
    this.fileRepository = null as any
    this.jobRepository = null as any
  }
}

// Convenience exports
export const repositories = RepositoryFactory.getRepositories()