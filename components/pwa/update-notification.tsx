'use client'

import { useState, useEffect } from 'react';
import { ArrowDownTrayIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Button } from '../ui/button';
import { pwaService } from '../../lib/pwa/sw-registration';

interface UpdateNotificationProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

export function UpdateNotification({ onUpdate, onDismiss }: UpdateNotificationProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);

  const handleUpdate = async () => {
    setIsUpdating(true);
    
    try {
      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setUpdateProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      await pwaService.applyUpdate();
      
      // Complete progress
      clearInterval(progressInterval);
      setUpdateProgress(100);
      
      // Small delay to show completion
      setTimeout(() => {
        onUpdate();
      }, 500);
    } catch (error) {
      console.error('Update failed:', error);
      setIsUpdating(false);
      setUpdateProgress(0);
    }
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto">
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <ArrowDownTrayIcon className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                Update available
              </h3>
              <p className="text-xs text-gray-600">
                New features and improvements
              </p>
            </div>
          </div>
          
          {!isUpdating && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDismiss}
              className="p-1"
            >
              <XMarkIcon className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Progress bar */}
        {isUpdating && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
              <span>Updating app...</span>
              <span>{updateProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${updateProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Update details */}
        <div className="space-y-2 mb-4">
          <div className="text-xs text-gray-600">
            What's new:
          </div>
          <ul className="text-xs text-gray-600 space-y-1 pl-3">
            <li className="flex items-start space-x-1">
              <span className="text-green-500 font-bold">•</span>
              <span>Improved try-on processing speed</span>
            </li>
            <li className="flex items-start space-x-1">
              <span className="text-green-500 font-bold">•</span>
              <span>Better offline functionality</span>
            </li>
            <li className="flex items-start space-x-1">
              <span className="text-green-500 font-bold">•</span>
              <span>Enhanced image quality</span>
            </li>
            <li className="flex items-start space-x-1">
              <span className="text-green-500 font-bold">•</span>
              <span>Bug fixes and performance improvements</span>
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex space-x-2">
          <Button
            onClick={handleUpdate}
            disabled={isUpdating}
            className="flex-1"
            variant="primary"
            size="sm"
          >
            {isUpdating ? (
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                <span>Updating...</span>
              </div>
            ) : (
              'Update now'
            )}
          </Button>
          
          {!isUpdating && (
            <Button
              onClick={onDismiss}
              variant="outline"
              size="sm"
              className="px-4"
            >
              Later
            </Button>
          )}
        </div>

        {/* Update size and time info */}
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span>Update size: ~2.5 MB</span>
          <span>Est. time: 10 seconds</span>
        </div>
      </div>
    </div>
  );
}

// Hook to manage update notifications
export function useUpdateNotification() {
  const [showNotification, setShowNotification] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const unsubscribe = pwaService.onUpdateAvailable((reg) => {
      setRegistration(reg);
      setShowNotification(true);
    });

    return unsubscribe;
  }, []);

  const handleUpdate = () => {
    setShowNotification(false);
    // Page will reload automatically after update
  };

  const handleDismiss = () => {
    setShowNotification(false);
    
    // Show again after 30 minutes
    setTimeout(() => {
      setShowNotification(true);
    }, 30 * 60 * 1000);
  };

  const NotificationComponent = showNotification ? (
    <UpdateNotification
      onUpdate={handleUpdate}
      onDismiss={handleDismiss}
    />
  ) : null;

  return {
    showNotification,
    registration,
    NotificationComponent,
    dismissNotification: handleDismiss,
  };
}