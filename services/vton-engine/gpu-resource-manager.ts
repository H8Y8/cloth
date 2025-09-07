import {
  IGPUResourceManager,
  GPUResource,
  GPUAllocation,
  GPURequirements,
  GPUHealthStatus,
  GPUConfig,
} from './types'

/**
 * GPU Resource Manager
 * 
 * Manages GPU resource allocation, monitoring, and load balancing for VTON processing.
 * In production, this would integrate with:
 * - NVIDIA Management Library (nvidia-ml-py)
 * - CUDA runtime APIs
 * - Docker container resource monitoring
 * - Kubernetes GPU device plugins
 */
export class GPUResourceManager implements IGPUResourceManager {
  private resources: Map<string, GPUResource> = new Map()
  private allocations: Map<string, GPUAllocation> = new Map()
  private config: GPUConfig
  private monitoringInterval?: NodeJS.Timeout

  constructor(config: GPUConfig) {
    this.config = config
    this.initializeResources()
    
    if (config.enableMonitoring) {
      this.startMonitoring()
    }
  }

  async getAllocatedResources(): Promise<GPUResource[]> {
    // Update resource status before returning
    if (this.config.autoDetect) {
      await this.updateResourceStatus()
    }
    
    return Array.from(this.resources.values())
  }

  async allocateResource(requirements: GPURequirements): Promise<GPUAllocation> {
    const availableResource = await this.findBestResource(requirements)
    
    if (!availableResource) {
      throw new Error('No suitable GPU resource available')
    }

    // Create allocation
    const allocation: GPUAllocation = {
      resourceId: availableResource.id,
      taskId: requirements.taskId,
      allocatedAt: new Date(),
      estimatedDurationMs: requirements.estimatedDurationMs,
      priority: requirements.priority,
    }

    // Update resource status
    availableResource.isAvailable = false
    availableResource.currentTask = requirements.taskId
    availableResource.memoryUsed += requirements.memoryMB
    availableResource.lastUsed = new Date()

    // Store allocation
    this.allocations.set(requirements.taskId, allocation)
    this.resources.set(availableResource.id, availableResource)

    console.log(`Allocated GPU ${availableResource.name} for task ${requirements.taskId}`)
    
    return allocation
  }

  async releaseResource(taskId: string): Promise<void> {
    const allocation = this.allocations.get(taskId)
    
    if (!allocation) {
      console.warn(`No allocation found for task ${taskId}`)
      return
    }

    const resource = this.resources.get(allocation.resourceId)
    if (resource) {
      // Free up the resource
      resource.isAvailable = true
      resource.currentTask = undefined
      resource.memoryUsed = Math.max(0, resource.memoryUsed - 1000) // Approximate cleanup
      
      this.resources.set(resource.id, resource)
      console.log(`Released GPU ${resource.name} from task ${taskId}`)
    }

    // Remove allocation
    this.allocations.delete(taskId)
  }

  async getResourceHealth(): Promise<GPUHealthStatus> {
    await this.updateResourceStatus()
    
    const resources = Array.from(this.resources.values())
    const issues: string[] = []
    const recommendations: string[] = []
    
    // Check for issues
    let healthyCount = 0
    let warningCount = 0
    let criticalCount = 0

    for (const resource of resources) {
      if (resource.temperature > 85) {
        criticalCount++
        issues.push(`GPU ${resource.name} temperature is critical (${resource.temperature}°C)`)
        recommendations.push(`Check cooling for GPU ${resource.name}`)
      } else if (resource.temperature > 75) {
        warningCount++
        issues.push(`GPU ${resource.name} temperature is high (${resource.temperature}°C)`)
      }

      if (resource.memoryUsed / resource.memoryTotal > 0.9) {
        warningCount++
        issues.push(`GPU ${resource.name} memory usage is high (${Math.round(resource.memoryUsed / resource.memoryTotal * 100)}%)`)
        recommendations.push(`Consider reducing batch size or concurrent tasks for GPU ${resource.name}`)
      }

      if (resource.utilization > 95) {
        warningCount++
        issues.push(`GPU ${resource.name} utilization is very high (${resource.utilization}%)`)
      }

      if (resource.isAvailable && resource.temperature < 80 && resource.memoryUsed / resource.memoryTotal < 0.8) {
        healthyCount++
      }
    }

    // Overall health assessment
    let overallHealth: 'healthy' | 'warning' | 'critical'
    if (criticalCount > 0) {
      overallHealth = 'critical'
    } else if (warningCount > resources.length / 2) {
      overallHealth = 'warning'
    } else {
      overallHealth = 'healthy'
    }

    return {
      overallHealth,
      resources,
      issues,
      recommendations,
    }
  }

  private initializeResources(): void {
    if (this.config.autoDetect) {
      // In production, this would detect GPUs automatically using nvidia-ml-py or similar
      this.detectGPUs()
    } else {
      // Use configured devices
      this.initializeConfiguredGPUs()
    }
  }

  private detectGPUs(): void {
    // Mock GPU detection - in production this would use nvidia-ml-py
    const mockGPUs = [
      {
        id: 'gpu-0',
        name: 'NVIDIA RTX 4090',
        memoryTotal: 24576, // 24GB
        computeCapability: '8.9',
        multiProcessors: 128,
      },
      {
        id: 'gpu-1', 
        name: 'NVIDIA RTX 4080',
        memoryTotal: 16384, // 16GB
        computeCapability: '8.9',
        multiProcessors: 76,
      },
    ]

    for (const gpu of mockGPUs) {
      if (this.config.devices.length === 0 || this.config.devices.includes(gpu.id)) {
        const resource: GPUResource = {
          id: gpu.id,
          name: gpu.name,
          memoryTotal: gpu.memoryTotal,
          memoryUsed: Math.floor(gpu.memoryTotal * 0.1), // 10% base usage
          memoryFree: gpu.memoryTotal - Math.floor(gpu.memoryTotal * 0.1),
          utilization: Math.floor(Math.random() * 20), // 0-20% idle utilization
          temperature: 45 + Math.floor(Math.random() * 15), // 45-60°C idle temp
          powerUsage: 50 + Math.floor(Math.random() * 50), // 50-100W idle
          isAvailable: true,
          lastUsed: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000), // Random last use
        }
        
        this.resources.set(resource.id, resource)
      }
    }

    console.log(`Detected ${this.resources.size} GPU(s)`)
  }

  private initializeConfiguredGPUs(): void {
    // Initialize specific GPU devices
    for (const deviceId of this.config.devices) {
      const resource: GPUResource = {
        id: deviceId,
        name: `GPU Device ${deviceId}`,
        memoryTotal: 16384, // Default 16GB
        memoryUsed: 1024, // 1GB base usage
        memoryFree: 15360,
        utilization: 0,
        temperature: 50,
        powerUsage: 75,
        isAvailable: true,
        lastUsed: new Date(),
      }
      
      this.resources.set(resource.id, resource)
    }
  }

  private async findBestResource(requirements: GPURequirements): Promise<GPUResource | null> {
    const availableResources = Array.from(this.resources.values())
      .filter(resource => 
        resource.isAvailable && 
        resource.memoryFree >= requirements.memoryMB
      )

    if (availableResources.length === 0) {
      return null
    }

    // Score resources based on suitability
    const scoredResources = availableResources.map(resource => ({
      resource,
      score: this.calculateResourceScore(resource, requirements),
    }))

    // Sort by score (higher is better) and return the best
    scoredResources.sort((a, b) => b.score - a.score)
    
    return scoredResources[0].resource
  }

  private calculateResourceScore(resource: GPUResource, requirements: GPURequirements): number {
    let score = 100

    // Memory efficiency (prefer GPUs with adequate but not excessive memory)
    const memoryRatio = requirements.memoryMB / resource.memoryTotal
    if (memoryRatio > 0.8) {
      score -= 30 // Heavy penalty for high memory usage
    } else if (memoryRatio < 0.3) {
      score -= 10 // Small penalty for underutilization
    }

    // Current utilization (prefer less utilized GPUs)
    score -= resource.utilization * 0.5

    // Temperature (prefer cooler GPUs)
    if (resource.temperature > 70) {
      score -= (resource.temperature - 70) * 2
    }

    // Recent usage (prefer recently used GPUs - they're likely still warm)
    const timeSinceLastUse = Date.now() - resource.lastUsed.getTime()
    if (timeSinceLastUse < 60000) { // Less than 1 minute
      score += 10
    }

    // Priority boost for high-priority tasks
    if (requirements.priority > 5) {
      score += requirements.priority * 2
    }

    return Math.max(0, score)
  }

  private startMonitoring(): void {
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.updateResourceStatus()
        await this.checkForStaleAllocations()
      } catch (error) {
        console.error('GPU monitoring error:', error)
      }
    }, this.config.healthCheckInterval)
  }

  private async updateResourceStatus(): Promise<void> {
    // In production, this would query actual GPU status using nvidia-ml-py
    for (const [id, resource] of this.resources) {
      // Simulate realistic GPU metrics
      if (!resource.currentTask) {
        // Idle state
        resource.utilization = Math.max(0, resource.utilization - 5 + Math.random() * 10)
        resource.temperature = Math.max(40, resource.temperature - 2 + Math.random() * 4)
        resource.powerUsage = Math.max(50, resource.powerUsage - 10 + Math.random() * 20)
      } else {
        // Active state
        resource.utilization = Math.min(100, 70 + Math.random() * 30)
        resource.temperature = Math.min(85, resource.temperature + Math.random() * 5)
        resource.powerUsage = Math.min(400, resource.powerUsage + Math.random() * 50)
      }

      // Update memory info
      resource.memoryFree = resource.memoryTotal - resource.memoryUsed
      
      this.resources.set(id, resource)
    }
  }

  private async checkForStaleAllocations(): Promise<void> {
    const now = Date.now()
    const staleThreshold = 10 * 60 * 1000 // 10 minutes

    for (const [taskId, allocation] of this.allocations) {
      const allocationAge = now - allocation.allocatedAt.getTime()
      
      if (allocationAge > allocation.estimatedDurationMs + staleThreshold) {
        console.warn(`Stale GPU allocation detected for task ${taskId}, releasing...`)
        await this.releaseResource(taskId)
      }
    }
  }

  // Public methods for resource management
  async forceReleaseResource(resourceId: string): Promise<void> {
    const resource = this.resources.get(resourceId)
    if (!resource) {
      throw new Error(`Resource ${resourceId} not found`)
    }

    // Find and remove allocation
    for (const [taskId, allocation] of this.allocations) {
      if (allocation.resourceId === resourceId) {
        await this.releaseResource(taskId)
        break
      }
    }
  }

  async getResourceUtilization(): Promise<{ [resourceId: string]: number }> {
    const utilization: { [resourceId: string]: number } = {}
    
    for (const [id, resource] of this.resources) {
      utilization[id] = resource.utilization
    }
    
    return utilization
  }

  async reserveMemory(resourceId: string, memoryMB: number): Promise<void> {
    const resource = this.resources.get(resourceId)
    if (!resource) {
      throw new Error(`Resource ${resourceId} not found`)
    }

    if (resource.memoryFree < memoryMB) {
      throw new Error(`Insufficient memory on resource ${resourceId}`)
    }

    resource.memoryUsed += memoryMB
    resource.memoryFree -= memoryMB
    this.resources.set(resourceId, resource)
  }

  stop(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval)
      this.monitoringInterval = undefined
    }
  }
}