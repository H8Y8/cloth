'use client'

import { useState, useEffect } from 'react';
import { DevicePhoneMobileIcon, XMarkIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { Button } from '../ui/button';
import { IOSInstallPrompt } from './ios-install-prompt';
import { pwaService } from '../../lib/pwa/sw-registration';

interface InstallBannerProps {
  onInstall?: () => void;
  onDismiss?: () => void;
}

export function InstallBanner({ onInstall, onDismiss }: InstallBannerProps) {
  const [showBanner, setShowBanner] = useState(false);
  const [showIOSPrompt, setShowIOSPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [pwaStatus, setPwaStatus] = useState(pwaService.getStatus());

  useEffect(() => {
    // Check if we should show the install banner
    const shouldShow = () => {
      const status = pwaService.getStatus();
      setPwaStatus(status);

      // Don't show if already installed
      if (status.isInstalled || status.isStandalone) {
        return false;
      }

      // Don't show if dismissed recently
      const lastDismissed = localStorage.getItem('pwa-install-dismissed');
      if (lastDismissed) {
        const dismissedTime = parseInt(lastDismissed, 10);
        const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        if (dismissedTime > oneWeekAgo) {
          return false;
        }
      }

      // Show if install prompt is available or on iOS
      return pwaService.canInstall();
    };

    setShowBanner(shouldShow());

    // Listen for PWA status changes
    const interval = setInterval(() => {
      const newStatus = pwaService.getStatus();
      setPwaStatus(newStatus);
      
      if (newStatus.isInstalled) {
        setShowBanner(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    
    try {
      if (pwaStatus.isIOS) {
        // Show iOS install instructions
        setShowIOSPrompt(true);
      } else if (pwaStatus.installPromptEvent) {
        // Use native install prompt
        const success = await pwaService.showInstallPrompt();
        if (success) {
          onInstall?.();
          setShowBanner(false);
        }
      }
    } catch (error) {
      console.error('Install failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
    setShowBanner(false);
    onDismiss?.();
  };

  const handleIOSPromptDismiss = () => {
    setShowIOSPrompt(false);
    setIsInstalling(false);
  };

  const handleIOSInstall = () => {
    onInstall?.();
    setShowBanner(false);
  };

  if (!showBanner) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-4 left-4 right-4 z-40 max-w-md mx-auto">
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow-lg p-4 text-white">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <DevicePhoneMobileIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">
                  Install VTON AI
                </h3>
                <p className="text-xs text-blue-100">
                  Get the full app experience
                </p>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="p-1 text-white hover:bg-white hover:bg-opacity-20"
            >
              <XMarkIcon className="w-4 h-4" />
            </Button>
          </div>

          {/* Benefits */}
          <div className="space-y-1 mb-4 text-xs text-blue-100">
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-white rounded-full" />
              <span>Faster loading and better performance</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-white rounded-full" />
              <span>Works offline with cached results</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-white rounded-full" />
              <span>Push notifications for completed try-ons</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-2">
            <Button
              onClick={handleInstall}
              disabled={isInstalling}
              className="flex-1 bg-white text-blue-600 hover:bg-gray-100"
              size="sm"
            >
              {isInstalling ? (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 border border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span>Installing...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <ArrowDownTrayIcon className="w-4 h-4" />
                  <span>Install</span>
                </div>
              )}
            </Button>
            
            <Button
              onClick={handleDismiss}
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white hover:bg-opacity-20 px-4"
            >
              Not now
            </Button>
          </div>

          {/* Device-specific hint */}
          <div className="mt-3 pt-3 border-t border-white border-opacity-20 text-xs text-blue-100">
            {pwaStatus.isIOS ? (
              <span>Tap install to see step-by-step instructions</span>
            ) : (
              <span>Add to home screen for quick access</span>
            )}
          </div>
        </div>
      </div>

      {/* iOS Install Prompt Modal */}
      {showIOSPrompt && (
        <IOSInstallPrompt
          onDismiss={handleIOSPromptDismiss}
          onInstall={handleIOSInstall}
        />
      )}
    </>
  );
}

// Hook to manage install banner
export function useInstallBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [hasBeenDismissed, setHasBeenDismissed] = useState(false);

  useEffect(() => {
    // Check if banner should be shown based on various criteria
    const checkShouldShow = () => {
      const status = pwaService.getStatus();
      
      // Don't show if already installed
      if (status.isInstalled || status.isStandalone) {
        return false;
      }

      // Don't show if dismissed recently
      const lastDismissed = localStorage.getItem('pwa-install-dismissed');
      if (lastDismissed) {
        const dismissedTime = parseInt(lastDismissed, 10);
        const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        if (dismissedTime > oneWeekAgo) {
          setHasBeenDismissed(true);
          return false;
        }
      }

      // Show if can install and has been on site for at least 30 seconds
      return pwaService.canInstall();
    };

    // Initial check after a delay
    const initialTimer = setTimeout(() => {
      setShowBanner(checkShouldShow());
    }, 30000); // Wait 30 seconds before showing

    return () => clearTimeout(initialTimer);
  }, []);

  const handleInstall = () => {
    setShowBanner(false);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setHasBeenDismissed(true);
  };

  const BannerComponent = showBanner ? (
    <InstallBanner
      onInstall={handleInstall}
      onDismiss={handleDismiss}
    />
  ) : null;

  return {
    showBanner,
    hasBeenDismissed,
    BannerComponent,
    showInstallBanner: () => setShowBanner(true),
    hideInstallBanner: () => setShowBanner(false),
  };
}