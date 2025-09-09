'use client'

import { useEffect } from 'react'
import { autoCleanupStorage, checkStorageQuota } from '../lib/storage-cleanup'

export function StorageInitializer() {
  useEffect(() => {
    const initializeStorage = async () => {
      try {
        // Check and cleanup storage on app start
        console.log('🔧 Initializing storage...')
        
        // Auto cleanup if needed
        const cleaned = autoCleanupStorage()
        if (cleaned) {
          console.log('✅ Storage cleaned up automatically')
        }
        
        // Check quota
        const quota = await checkStorageQuota()
        if (quota && quota.isNearLimit) {
          console.warn('⚠️ Storage quota is near limit:', quota)
        }
        
      } catch (error) {
        console.error('❌ Storage initialization failed:', error)
        
        // Emergency cleanup if there's an error
        try {
          localStorage.removeItem('vton-app-state')
          console.log('🆘 Emergency storage cleanup completed')
        } catch (cleanupError) {
          console.error('❌ Emergency cleanup failed:', cleanupError)
        }
      }
    }

    initializeStorage()
  }, [])

  return null // This component doesn't render anything
}