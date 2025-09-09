'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { AppStateProvider } from '../stores/app-state'
// import { PWAProvider } from '../components/pwa/pwa-provider'
import { MemoryProvider } from '../hooks/useMemoryContext'
import { ToastProvider } from '../components/ui/toast'
import { StorageInitializer } from '../components/storage-initializer'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            cacheTime: 1000 * 60 * 10, // 10 minutes
            retry: (failureCount, error: any) => {
              // Don't retry on 4xx errors
              if (error?.status >= 400 && error?.status < 500) {
                return false
              }
              return failureCount < 3
            },
            refetchOnWindowFocus: false,
            refetchOnMount: false,
          },
          mutations: {
            retry: (failureCount, error: any) => {
              if (error?.status >= 400 && error?.status < 500) {
                return false
              }
              return failureCount < 2
            },
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <StorageInitializer />
      <ToastProvider>
        <MemoryProvider enableAutoCleanup={true} enableAlerts={true}>
          <AppStateProvider>
            {children}
          </AppStateProvider>
        </MemoryProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}