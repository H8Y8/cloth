'use client'

import React, { useState, useCallback, useRef, createContext, useContext } from 'react'

interface EditingHistoryItem {
  id: string
  timestamp: Date
  description: string
  imageUrl: string
  config: any
  qualityMetrics?: {
    lpips: number
    ssim: number
    arcface: number
    overallScore: number
  }
  processingTime: number
  cost: number
}

interface UseEditingHistoryOptions {
  maxHistorySize?: number
  autoSave?: boolean
  storageKey?: string
}

interface UseEditingHistoryReturn {
  history: EditingHistoryItem[]
  currentIndex: number
  canUndo: boolean
  canRedo: boolean
  addToHistory: (item: Omit<EditingHistoryItem, 'id' | 'timestamp'>) => void
  undo: () => EditingHistoryItem | null
  redo: () => EditingHistoryItem | null
  goToHistoryItem: (index: number) => EditingHistoryItem | null
  clearHistory: () => void
  removeHistoryItem: (id: string) => void
  getCurrentItem: () => EditingHistoryItem | null
  getTotalCost: () => number
  getAverageQuality: () => number | null
}

export const useEditingHistory = (
  options: UseEditingHistoryOptions = {}
): UseEditingHistoryReturn => {
  const {
    maxHistorySize = 20,
    autoSave = true,
    storageKey = 'editing-history'
  } = options

  // Load from localStorage on first render
  const loadFromStorage = useCallback(() => {
    if (typeof window === 'undefined' || !autoSave) return []
    
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        return parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        }))
      }
    } catch (error) {
      console.error('Failed to load editing history from storage:', error)
    }
    return []
  }, [storageKey, autoSave])

  const [history, setHistory] = useState<EditingHistoryItem[]>(loadFromStorage)
  const [currentIndex, setCurrentIndex] = useState(history.length - 1)

  // Save to localStorage whenever history changes
  const saveToStorage = useCallback((newHistory: EditingHistoryItem[]) => {
    if (typeof window === 'undefined' || !autoSave) return
    
    try {
      localStorage.setItem(storageKey, JSON.stringify(newHistory))
    } catch (error) {
      console.error('Failed to save editing history to storage:', error)
    }
  }, [storageKey, autoSave])

  const addToHistory = useCallback((item: Omit<EditingHistoryItem, 'id' | 'timestamp'>) => {
    const newItem: EditingHistoryItem = {
      ...item,
      id: `edit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date()
    }

    setHistory(prev => {
      // If we're not at the end of history, remove items after current index
      const truncatedHistory = prev.slice(0, currentIndex + 1)
      const newHistory = [...truncatedHistory, newItem]
      
      // Enforce max history size
      const finalHistory = newHistory.slice(-maxHistorySize)
      
      saveToStorage(finalHistory)
      return finalHistory
    })

    setCurrentIndex(prev => {
      const newIndex = Math.min(prev + 1, maxHistorySize - 1)
      return Math.max(0, newIndex)
    })
  }, [currentIndex, maxHistorySize, saveToStorage])

  const undo = useCallback((): EditingHistoryItem | null => {
    if (currentIndex <= 0) return null
    
    const newIndex = currentIndex - 1
    setCurrentIndex(newIndex)
    return history[newIndex]
  }, [currentIndex, history])

  const redo = useCallback((): EditingHistoryItem | null => {
    if (currentIndex >= history.length - 1) return null
    
    const newIndex = currentIndex + 1
    setCurrentIndex(newIndex)
    return history[newIndex]
  }, [currentIndex, history])

  const goToHistoryItem = useCallback((index: number): EditingHistoryItem | null => {
    if (index < 0 || index >= history.length) return null
    
    setCurrentIndex(index)
    return history[index]
  }, [history])

  const clearHistory = useCallback(() => {
    setHistory([])
    setCurrentIndex(-1)
    if (autoSave) {
      localStorage.removeItem(storageKey)
    }
  }, [autoSave, storageKey])

  const removeHistoryItem = useCallback((id: string) => {
    setHistory(prev => {
      const newHistory = prev.filter(item => item.id !== id)
      const removedIndex = prev.findIndex(item => item.id === id)
      
      saveToStorage(newHistory)
      
      // Adjust current index if needed
      if (removedIndex <= currentIndex) {
        setCurrentIndex(prevIndex => Math.max(0, prevIndex - 1))
      }
      
      return newHistory
    })
  }, [currentIndex, saveToStorage])

  const getCurrentItem = useCallback((): EditingHistoryItem | null => {
    if (currentIndex < 0 || currentIndex >= history.length) return null
    return history[currentIndex]
  }, [currentIndex, history])

  const getTotalCost = useCallback((): number => {
    return history.reduce((total, item) => total + item.cost, 0)
  }, [history])

  const getAverageQuality = useCallback((): number | null => {
    const itemsWithQuality = history.filter(item => item.qualityMetrics)
    if (itemsWithQuality.length === 0) return null
    
    const totalScore = itemsWithQuality.reduce(
      (sum, item) => sum + (item.qualityMetrics?.overallScore || 0), 
      0
    )
    return totalScore / itemsWithQuality.length
  }, [history])

  return {
    history,
    currentIndex,
    canUndo: currentIndex > 0,
    canRedo: currentIndex < history.length - 1,
    addToHistory,
    undo,
    redo,
    goToHistoryItem,
    clearHistory,
    removeHistoryItem,
    getCurrentItem,
    getTotalCost,
    getAverageQuality
  }
}

// Context provider for editing history

const EditingHistoryContext = createContext<UseEditingHistoryReturn | null>(null)

interface EditingHistoryProviderProps {
  children: React.ReactNode
  options?: UseEditingHistoryOptions
}

export const EditingHistoryProvider: React.FC<EditingHistoryProviderProps> = ({
  children,
  options
}) => {
  const historyState = useEditingHistory(options)
  
  return (
    <EditingHistoryContext.Provider value={historyState}>
      {children}
    </EditingHistoryContext.Provider>
  )
}

export const useEditingHistoryContext = () => {
  const context = useContext(EditingHistoryContext)
  if (!context) {
    throw new Error('useEditingHistoryContext must be used within EditingHistoryProvider')
  }
  return context
}