'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  ArrowLeftIcon, 
  MagnifyingGlassIcon, 
  FunnelIcon,
  TrashIcon,
  ShareIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline'
import { Button } from '../ui/button'
import { useTryOnSessions } from '../../stores/app-state'
import { cn, formatFileSize } from '../../lib/utils'

type FilterType = 'all' | 'completed' | 'failed' | 'recent'
type SortType = 'newest' | 'oldest' | 'quality'

export function Gallery() {
  const sessions = useTryOnSessions()
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [sort, setSort] = useState<SortType>('newest')
  const [selectedSessions, setSelectedSessions] = useState<string[]>([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)

  const filteredAndSortedSessions = sessions
    .filter(session => {
      // Apply filter
      switch (filter) {
        case 'completed':
          return session.status === 'completed'
        case 'failed':
          return session.status === 'failed'
        case 'recent':
          return Date.now() - session.createdAt.getTime() < 24 * 60 * 60 * 1000 // Last 24 hours
        default:
          return true
      }
    })
    .filter(session => {
      // Apply search
      if (!searchTerm) return true
      return session.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
             new Date(session.createdAt).toLocaleDateString().includes(searchTerm)
    })
    .sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return a.createdAt.getTime() - b.createdAt.getTime()
        case 'quality':
          return (b.result?.qualityScore || 0) - (a.result?.qualityScore || 0)
        default: // newest
          return b.createdAt.getTime() - a.createdAt.getTime()
      }
    })

  const handleSessionSelect = (sessionId: string) => {
    if (selectedSessions.includes(sessionId)) {
      setSelectedSessions(prev => prev.filter(id => id !== sessionId))
    } else {
      setSelectedSessions(prev => [...prev, sessionId])
    }
  }

  const handleSelectAll = () => {
    if (selectedSessions.length === filteredAndSortedSessions.length) {
      setSelectedSessions([])
    } else {
      setSelectedSessions(filteredAndSortedSessions.map(s => s.id))
    }
  }

  const handleDeleteSelected = async () => {
    // In production, this would call API to delete sessions
    console.log('Deleting sessions:', selectedSessions)
    setSelectedSessions([])
    setIsSelectionMode(false)
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Link href="/" className="flex items-center text-gray-600 hover:text-gray-900 mr-4">
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                Back
              </Link>
              <h1 className="text-xl font-semibold text-gray-900">
                My Gallery ({filteredAndSortedSessions.length})
              </h1>
            </div>
            
            <div className="flex items-center space-x-3">
              {isSelectionMode && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                  >
                    {selectedSessions.length === filteredAndSortedSessions.length ? 'Deselect All' : 'Select All'}
                  </Button>
                  {selectedSessions.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDeleteSelected}
                      className="flex items-center gap-2"
                    >
                      <TrashIcon className="w-4 h-4" />
                      Delete ({selectedSessions.length})
                    </Button>
                  )}
                </>
              )}
              
              <Button
                variant={isSelectionMode ? "outline" : "secondary"}
                size="sm"
                onClick={() => {
                  setIsSelectionMode(!isSelectionMode)
                  setSelectedSessions([])
                }}
              >
                {isSelectionMode ? 'Cancel' : 'Select'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Filters and Search */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-grow">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by date or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Filter */}
            <div className="flex items-center space-x-2">
              <FunnelIcon className="h-5 w-5 text-gray-400" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as FilterType)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="recent">Recent</option>
              </select>
            </div>

            {/* Sort */}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortType)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="quality">Best Quality</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        {filteredAndSortedSessions.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <PhotoIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {sessions.length === 0 ? 'No try-on sessions yet' : 'No results found'}
            </h3>
            <p className="text-gray-600 mb-6">
              {sessions.length === 0 
                ? 'Start your first virtual try-on session to see results here'
                : 'Try adjusting your search or filter criteria'
              }
            </p>
            {sessions.length === 0 && (
              <Link href="/tryon">
                <Button>Start Try-On</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAndSortedSessions.map((session) => (
              <GalleryItem
                key={session.id}
                session={session}
                isSelected={selectedSessions.includes(session.id)}
                isSelectionMode={isSelectionMode}
                onSelect={() => handleSessionSelect(session.id)}
                formatDate={formatDate}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

interface GalleryItemProps {
  session: any
  isSelected: boolean
  isSelectionMode: boolean
  onSelect: () => void
  formatDate: (date: Date) => string
}

function GalleryItem({ session, isSelected, isSelectionMode, onSelect, formatDate }: GalleryItemProps) {
  const [isHovered, setIsHovered] = useState(false)

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    processing: 'bg-blue-100 text-blue-800', 
    completed: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800'
  }

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation()
    // In production, trigger download of result image
    console.log('Downloading session:', session.id)
  }

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Virtual Try-On Result',
          text: 'Check out my virtual try-on result!',
          url: `/gallery/${session.id}`
        })
      } catch (error) {
        console.error('Share failed:', error)
      }
    }
  }

  return (
    <div
      className={cn(
        'relative bg-white rounded-xl overflow-hidden shadow-sm border-2 transition-all duration-200 cursor-pointer hover:shadow-lg',
        isSelected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200 hover:border-gray-300'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={isSelectionMode ? onSelect : undefined}
    >
      {/* Selection Checkbox */}
      {isSelectionMode && (
        <div className="absolute top-3 left-3 z-10">
          <div className={cn(
            'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
            isSelected 
              ? 'bg-blue-500 border-blue-500' 
              : 'bg-white border-gray-300'
          )}>
            {isSelected && (
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Status Badge */}
      <div className="absolute top-3 right-3 z-10">
        <span className={cn(
          'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
          statusColors[session.status]
        )}>
          {session.status}
        </span>
      </div>

      {/* Image */}
      <div className="aspect-[3/4] bg-gray-100 relative overflow-hidden">
        {session.status === 'completed' && session.result?.imageUrl ? (
          <img
            src={session.result.imageUrl}
            alt="Try-on result"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-2">
                <PhotoIcon className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-sm text-gray-500">
                {session.status === 'processing' ? 'Processing...' : 
                 session.status === 'failed' ? 'Processing failed' : 
                 'In progress'}
              </p>
            </div>
          </div>
        )}

        {/* Hover Actions */}
        {(isHovered || isSelectionMode) && session.status === 'completed' && !isSelectionMode && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center space-x-3">
            <button
              onClick={handleDownload}
              className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30 transition-colors backdrop-blur-sm"
            >
              <ArrowDownTrayIcon className="w-5 h-5" />
            </button>
            <button
              onClick={handleShare}
              className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30 transition-colors backdrop-blur-sm"
            >
              <ShareIcon className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <p className="text-sm font-medium text-gray-900">
            Session {session.id.slice(-6)}
          </p>
          {session.result?.qualityScore && (
            <span className="text-xs text-green-600 font-medium">
              {Math.round(session.result.qualityScore * 100)}%
            </span>
          )}
        </div>
        
        <p className="text-xs text-gray-500 mb-2">
          {formatDate(new Date(session.createdAt))}
        </p>

        {session.result?.processingTime && (
          <p className="text-xs text-gray-400">
            Processed in {session.result.processingTime / 1000}s
          </p>
        )}
      </div>
    </div>
  )
}

// Import PhotoIcon from Heroicons
import { PhotoIcon } from '@heroicons/react/24/outline'