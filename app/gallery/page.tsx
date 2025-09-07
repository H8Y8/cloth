import { Suspense } from 'react'
import { Metadata } from 'next'
import { Gallery } from '../../components/gallery/gallery'
import { LoadingSpinner } from '../../components/ui/loading-spinner'

export const metadata: Metadata = {
  title: 'Gallery | VTON AI',
  description: 'View your virtual try-on results and history',
  robots: { index: false }, // Don't index user galleries
}

export default function GalleryPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={<LoadingSpinner />}>
        <Gallery />
      </Suspense>
    </div>
  )
}