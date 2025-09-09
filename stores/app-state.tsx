'use client'

import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { createContext, useContext, useRef, ReactNode } from 'react'
import { useStore } from 'zustand'

// Types
interface UploadedImage {
  id: string
  file: File
  preview: string
  type: 'person' | 'product'
  uploadedAt: Date
  metadata?: {
    width: number
    height: number
    size: number
    format: string
  }
}

interface TryOnSession {
  id: string
  personImage: UploadedImage
  productImage: UploadedImage
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  result?: {
    imageUrl: string
    processingTime: number
    qualityScore: number
  }
  error?: string
  createdAt: Date
  completedAt?: Date
}

interface AppState {
  // UI State
  theme: 'light' | 'dark' | 'system'
  isOnline: boolean
  installPrompt: any | null
  
  // User State
  deviceId: string | null
  sessionId: string | null
  
  // Upload State
  uploadedImages: UploadedImage[]
  currentPersonImage: UploadedImage | null
  currentProductImage: UploadedImage | null
  
  // Try-On State
  tryOnSessions: TryOnSession[]
  currentSession: TryOnSession | null
  
  // Loading States
  isUploading: boolean
  isProcessing: boolean
  
  // Actions
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  setOnlineStatus: (isOnline: boolean) => void
  setInstallPrompt: (prompt: any) => void
  
  setDeviceId: (deviceId: string) => void
  setSessionId: (sessionId: string) => void
  
  addUploadedImage: (image: UploadedImage) => void
  removeUploadedImage: (id: string) => void
  setCurrentPersonImage: (image: UploadedImage | null) => void
  setCurrentProductImage: (image: UploadedImage | null) => void
  clearUploadedImages: () => void
  
  createTryOnSession: (personImage: UploadedImage, productImage: UploadedImage) => TryOnSession
  updateTryOnSession: (id: string, updates: Partial<TryOnSession>) => void
  setCurrentSession: (session: TryOnSession | null) => void
  
  setIsUploading: (isUploading: boolean) => void
  setIsProcessing: (isProcessing: boolean) => void
  
  // Storage management
  safeUpdate: (updates: Partial<AppState>) => void
  
  // Cleanup actions
  clearSession: () => void
  reset: () => void
}

type AppStore = ReturnType<typeof createAppStore>

const createAppStore = () =>
  create<AppState>()(
    devtools(
      persist(
        (set, get) => ({
          // Initial state
          theme: 'system',
          isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
          installPrompt: null,
          
          deviceId: null,
          sessionId: null,
          
          uploadedImages: [],
          currentPersonImage: null,
          currentProductImage: null,
          
          tryOnSessions: [],
          currentSession: null,
          
          isUploading: false,
          isProcessing: false,
          
          // Actions
          setTheme: (theme) => set({ theme }),
          setOnlineStatus: (isOnline) => set({ isOnline }),
          setInstallPrompt: (installPrompt) => set({ installPrompt }),
          
          setDeviceId: (deviceId) => set({ deviceId }),
          setSessionId: (sessionId) => set({ sessionId }),
          
          addUploadedImage: (image) =>
            set((state) => ({
              uploadedImages: [...state.uploadedImages, image],
            })),
            
          removeUploadedImage: (id) =>
            set((state) => ({
              uploadedImages: state.uploadedImages.filter((img) => img.id !== id),
              currentPersonImage:
                state.currentPersonImage?.id === id ? null : state.currentPersonImage,
              currentProductImage:
                state.currentProductImage?.id === id ? null : state.currentProductImage,
            })),
            
          setCurrentPersonImage: (image) => set({ currentPersonImage: image }),
          setCurrentProductImage: (image) => set({ currentProductImage: image }),
          
          clearUploadedImages: () =>
            set({
              uploadedImages: [],
              currentPersonImage: null,
              currentProductImage: null,
            }),
            
          createTryOnSession: (personImage, productImage) => {
            const session: TryOnSession = {
              id: Date.now().toString(),
              personImage,
              productImage,
              status: 'pending',
              progress: 0,
              createdAt: new Date(),
            }
            
            set((state) => ({
              tryOnSessions: [...state.tryOnSessions, session],
              currentSession: session,
            }))
            
            return session
          },
          
          updateTryOnSession: (id, updates) =>
            set((state) => ({
              tryOnSessions: state.tryOnSessions.map((session) =>
                session.id === id ? { ...session, ...updates } : session
              ),
              currentSession:
                state.currentSession?.id === id
                  ? { ...state.currentSession, ...updates }
                  : state.currentSession,
            })),
            
          setCurrentSession: (session) => set({ currentSession: session }),
          
          setIsUploading: (isUploading) => set({ isUploading }),
          setIsProcessing: (isProcessing) => set({ isProcessing }),
          
          // Safe storage update with quota management
          safeUpdate: (updates: Partial<AppState>) => {
            try {
              set(updates)
            } catch (error) {
              if (error instanceof Error && error.name === 'QuotaExceededError') {
                console.warn('Storage quota exceeded, clearing old data...')
                // Clear old sessions and try again
                const state = get()
                const recentSessions = state.tryOnSessions.slice(-2) // Keep only 2 most recent
                set({ 
                  ...updates,
                  tryOnSessions: recentSessions,
                  uploadedImages: [] // Clear uploaded images cache
                })
              } else {
                console.error('State update failed:', error)
                throw error
              }
            }
          },
          
          clearSession: () => {
            const { safeUpdate } = get()
            safeUpdate({
              currentPersonImage: null,
              currentProductImage: null,
              currentSession: null,
            })
          },
            
          reset: () =>
            set({
              uploadedImages: [],
              currentPersonImage: null,
              currentProductImage: null,
              tryOnSessions: [],
              currentSession: null,
              isUploading: false,
              isProcessing: false,
            }),
        }),
        {
          name: 'vton-app-state',
          partialize: (state) => {
            // Only keep last 5 sessions to prevent storage quota issues
            const recentSessions = state.tryOnSessions
              .slice(-5)
              .map(session => ({
                ...session,
                // Remove File objects and preview URLs (not serializable)
                personImage: {
                  ...session.personImage,
                  file: undefined as any,
                  preview: undefined as any,
                },
                productImage: {
                  ...session.productImage,
                  file: undefined as any,
                  preview: undefined as any,
                },
              }))

            return {
              theme: state.theme,
              deviceId: state.deviceId,
              tryOnSessions: recentSessions,
            }
          },
          // Add storage error handling
          onRehydrateStorage: () => (state, error) => {
            if (error) {
              console.error('Storage rehydration failed:', error)
              // Clear corrupted storage
              try {
                localStorage.removeItem('vton-app-state')
              } catch (e) {
                console.error('Failed to clear storage:', e)
              }
            }
          },
        }
      ),
      { name: 'vton-app-store' }
    )
  )

// Context setup
const AppStoreContext = createContext<AppStore | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore>()
  
  if (!storeRef.current) {
    storeRef.current = createAppStore()
  }

  return (
    <AppStoreContext.Provider value={storeRef.current}>
      {children}
    </AppStoreContext.Provider>
  )
}

export function useAppStore<T>(selector: (state: AppState) => T): T {
  const store = useContext(AppStoreContext)
  if (!store) {
    throw new Error('useAppStore must be used within AppStateProvider')
  }
  return useStore(store, selector)
}

// Selector hooks for common use cases
export const useTheme = () => useAppStore((state) => state.theme)
export const useOnlineStatus = () => useAppStore((state) => state.isOnline)
export const useUploadedImages = () => useAppStore((state) => state.uploadedImages)
export const useCurrentImages = () => useAppStore((state) => ({
  personImage: state.currentPersonImage,
  productImage: state.currentProductImage,
}))
export const useCurrentSession = () => useAppStore((state) => state.currentSession)
export const useTryOnSessions = () => useAppStore((state) => state.tryOnSessions)
export const useLoadingStates = () => useAppStore((state) => ({
  isUploading: state.isUploading,
  isProcessing: state.isProcessing,
}))