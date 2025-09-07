import { Suspense } from 'react'
import { Metadata } from 'next'
import { TryOnInterface } from '../components/tryon/tryon-interface'
import { LoadingSpinner } from '../components/ui/loading-spinner'

export const metadata: Metadata = {
  title: 'Virtual Try-On | VTON AI',
  description: 'Try on clothes virtually with AI-powered technology',
  robots: { index: true }, // Index the main page
}

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={<LoadingSpinner />}>
        <TryOnInterface />
      </Suspense>
    </div>
  )
}
