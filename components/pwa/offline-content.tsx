'use client'

import { useEffect, useState } from 'react';
import { WifiIcon, ExclamationTriangleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { useAppStore } from '../../stores/app-state';
import { useTryOnSessions } from '../../stores/app-state';
import { Button } from '../ui/button';
import Link from 'next/link';

export function OfflineContent() {
  const isOnline = useAppStore((state) => state.isOnline);
  const tryOnSessions = useTryOnSessions();
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  // Check for cached content
  const cachedSessions = tryOnSessions.filter(session => session.result);
  const pendingSessions = tryOnSessions.filter(session => 
    session.status === 'pending' || session.status === 'processing'
  );

  const handleRetryConnection = async () => {
    setIsRetrying(true);
    setRetryCount(prev => prev + 1);

    // Simulate network check delay
    setTimeout(() => {
      if (navigator.onLine) {
        window.location.reload();
      } else {
        setIsRetrying(false);
      }
    }, 2000);
  };

  useEffect(() => {
    // Listen for online event
    const handleOnline = () => {
      window.location.reload();
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center">
        {/* Offline Icon */}
        <div className="mb-6">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <WifiIcon className="w-8 h-8 text-red-600" />
          </div>
        </div>

        {/* Title and Description */}
        <h1 className="text-xl font-semibold text-gray-900 mb-2">
          You're offline
        </h1>
        <p className="text-gray-600 mb-6">
          Check your internet connection and try again. Some features may not be available offline.
        </p>

        {/* Connection Status */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-center space-x-2">
            <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
            <span className="text-sm font-medium text-red-800">
              {isOnline ? 'Connection restored!' : 'No internet connection'}
            </span>
          </div>
          {retryCount > 0 && (
            <p className="text-xs text-red-600 mt-1">
              Retry attempts: {retryCount}
            </p>
          )}
        </div>

        {/* Retry Button */}
        <Button
          onClick={handleRetryConnection}
          disabled={isRetrying}
          className="w-full mb-4"
          variant="primary"
        >
          {isRetrying ? (
            <div className="flex items-center justify-center space-x-2">
              <ArrowPathIcon className="w-4 h-4 animate-spin" />
              <span>Checking connection...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center space-x-2">
              <ArrowPathIcon className="w-4 h-4" />
              <span>Try again</span>
            </div>
          )}
        </Button>

        {/* Cached Content Section */}
        {cachedSessions.length > 0 && (
          <div className="border-t pt-4">
            <h2 className="text-sm font-medium text-gray-900 mb-3">
              Available offline
            </h2>
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-green-800">
                {cachedSessions.length} try-on result{cachedSessions.length !== 1 ? 's' : ''} available offline
              </p>
            </div>
            <Link href="/gallery" className="block">
              <Button variant="outline" className="w-full">
                View cached results
              </Button>
            </Link>
          </div>
        )}

        {/* Pending Sessions Alert */}
        {pendingSessions.length > 0 && (
          <div className="border-t pt-4 mt-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-start space-x-2">
                <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-yellow-800 font-medium">
                    Pending uploads
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    {pendingSessions.length} job{pendingSessions.length !== 1 ? 's' : ''} will continue when you're back online
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Offline Tips */}
        <div className="mt-6 pt-4 border-t">
          <h3 className="text-sm font-medium text-gray-900 mb-2">
            While offline, you can:
          </h3>
          <ul className="text-sm text-gray-600 space-y-1 text-left">
            <li>• View previously cached try-on results</li>
            <li>• Browse your gallery</li>
            <li>• Access app settings</li>
            <li>• Queue new jobs (will process when online)</li>
          </ul>
        </div>

        {/* Network Info */}
        <div className="mt-4 pt-4 border-t text-xs text-gray-500">
          <p>Network status: {navigator.onLine ? 'Online' : 'Offline'}</p>
          <p>Connection type: {(navigator as any).connection?.effectiveType || 'Unknown'}</p>
        </div>
      </div>

      {/* iOS PWA Safe Area */}
      <div className="pb-safe" />
    </div>
  );
}