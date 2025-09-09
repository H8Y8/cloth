// Storage cleanup utility for managing localStorage quota
export function clearVtonStorage() {
  try {
    // Clear the main app state
    localStorage.removeItem('vton-app-state')
    console.log('✅ Cleared VTON app state from localStorage')
    
    // Clear any other VTON-related keys
    const keys = Object.keys(localStorage)
    const vtonKeys = keys.filter(key => key.toLowerCase().includes('vton'))
    
    vtonKeys.forEach(key => {
      localStorage.removeItem(key)
      console.log(`✅ Cleared ${key} from localStorage`)
    })
    
    return true
  } catch (error) {
    console.error('❌ Failed to clear storage:', error)
    return false
  }
}

export function getStorageInfo() {
  try {
    let totalSize = 0
    const items: { key: string; size: number }[] = []
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        const value = localStorage.getItem(key) || ''
        const size = new Blob([value]).size
        totalSize += size
        items.push({ key, size })
      }
    }
    
    return {
      totalSize,
      totalSizeKB: Math.round(totalSize / 1024),
      totalSizeMB: Math.round(totalSize / 1024 / 1024 * 100) / 100,
      itemCount: items.length,
      items: items.sort((a, b) => b.size - a.size)
    }
  } catch (error) {
    console.error('Failed to get storage info:', error)
    return null
  }
}

export function checkStorageQuota() {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    return navigator.storage.estimate().then(estimate => {
      const usage = estimate.usage || 0
      const quota = estimate.quota || 0
      const usagePercent = quota > 0 ? Math.round((usage / quota) * 100) : 0
      
      console.log(`Storage usage: ${Math.round(usage / 1024 / 1024)}MB / ${Math.round(quota / 1024 / 1024)}MB (${usagePercent}%)`)
      
      return {
        usage,
        quota,
        usagePercent,
        available: quota - usage,
        isNearLimit: usagePercent > 80
      }
    })
  }
  
  return Promise.resolve(null)
}

// Auto-cleanup function to prevent quota issues
export function autoCleanupStorage() {
  const info = getStorageInfo()
  
  if (info && info.totalSizeMB > 5) { // If localStorage > 5MB
    console.warn('⚠️ Large localStorage detected, performing cleanup...')
    clearVtonStorage()
    return true
  }
  
  return false
}