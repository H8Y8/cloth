'use client'

import { useState } from 'react';
import { 
  WifiIcon, 
  CloudArrowDownIcon, 
  DevicePhoneMobileIcon,
  CogIcon,
  TrashIcon,
  ArrowPathIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { Button } from '../ui/button';
import { usePWA } from '../../hooks/usePWA';

interface PWAStatusProps {
  showAdvanced?: boolean;
  onClose?: () => void;
}

export function PWAStatus({ showAdvanced = false, onClose }: PWAStatusProps) {
  const {
    status,
    cacheStats,
    queueStats,
    install,
    applyUpdate,
    clearCache,
    clearAllCaches,
    processQueue,
    clearQueue,
    getCapabilities,
    refresh,
  } = usePWA();

  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [showCapabilities, setShowCapabilities] = useState(false);

  const capabilities = getCapabilities();

  const handleAction = async (action: string, fn: () => Promise<void>) => {
    setIsLoading(action);
    try {
      await fn();
      await refresh();
    } catch (error) {
      console.error(`Action ${action} failed:`, error);
    } finally {
      setIsLoading(null);
    }
  };

  const getStatusColor = (condition: boolean) => 
    condition ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100';

  const getStatusIcon = (condition: boolean) => 
    condition ? '✓' : '✗';

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-900">PWA Status</h2>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            ×
          </Button>
        )}
      </div>

      {/* Connection Status */}
      <div className="space-y-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-full ${getStatusColor(status.isOnline)}`}>
            <WifiIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="font-medium text-sm">Network Status</div>
            <div className="text-xs text-gray-600">
              {status.isOnline ? 'Online' : 'Offline'}
            </div>
          </div>
        </div>

        {/* PWA Installation Status */}
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-full ${getStatusColor(status.isInstalled)}`}>
            <DevicePhoneMobileIcon className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <div className="font-medium text-sm">PWA Installation</div>
            <div className="text-xs text-gray-600">
              {status.isInstalled ? 'Installed' : 'Not installed'}
              {status.isStandalone && ' (Standalone mode)'}
            </div>
          </div>
          {status.canInstall && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAction('install', install)}
              disabled={isLoading === 'install'}
            >
              {isLoading === 'install' ? 'Installing...' : 'Install'}
            </Button>
          )}
        </div>

        {/* Service Worker Status */}
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-full ${getStatusColor(status.hasServiceWorker)}`}>
            <CogIcon className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <div className="font-medium text-sm">Service Worker</div>
            <div className="text-xs text-gray-600">
              {status.hasServiceWorker ? 'Active' : 'Not active'}
            </div>
          </div>
          {status.updateAvailable && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleAction('update', applyUpdate)}
              disabled={isLoading === 'update'}
            >
              {isLoading === 'update' ? 'Updating...' : 'Update'}
            </Button>
          )}
        </div>
      </div>

      {/* Cache Statistics */}
      <div className="mt-6 pt-4 border-t border-gray-100">
        <h3 className="font-medium text-sm text-gray-900 mb-3">Cache Statistics</h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-gray-50 rounded p-2">
            <div className="font-medium">Static</div>
            <div className="text-gray-600">{cacheStats.static} items</div>
          </div>
          <div className="bg-gray-50 rounded p-2">
            <div className="font-medium">Images</div>
            <div className="text-gray-600">{cacheStats.images} items</div>
          </div>
          <div className="bg-gray-50 rounded p-2">
            <div className="font-medium">API</div>
            <div className="text-gray-600">{cacheStats.api} items</div>
          </div>
          <div className="bg-gray-50 rounded p-2">
            <div className="font-medium">Dynamic</div>
            <div className="text-gray-600">{cacheStats.dynamic} items</div>
          </div>
        </div>
      </div>

      {/* Queue Statistics */}
      {queueStats.total > 0 && (
        <div className="mt-4">
          <h3 className="font-medium text-sm text-gray-900 mb-3">Background Queue</h3>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-yellow-50 rounded p-2">
              <div className="font-medium text-yellow-800">Uploads</div>
              <div className="text-yellow-600">{queueStats.uploads}</div>
            </div>
            <div className="bg-blue-50 rounded p-2">
              <div className="font-medium text-blue-800">Try-ons</div>
              <div className="text-blue-600">{queueStats.tryons}</div>
            </div>
            <div className="bg-gray-50 rounded p-2">
              <div className="font-medium text-gray-800">Analytics</div>
              <div className="text-gray-600">{queueStats.analytics}</div>
            </div>
          </div>
          
          {status.isOnline && (
            <div className="mt-3 flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAction('processQueue', () => processQueue())}
                disabled={!!isLoading}
                className="flex-1"
              >
                <ArrowPathIcon className="w-3 h-3 mr-1" />
                Process Queue
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAction('clearQueue', () => clearQueue())}
                disabled={!!isLoading}
                className="flex-1"
              >
                <TrashIcon className="w-3 h-3 mr-1" />
                Clear Queue
              </Button>
            </div>
          )}
        </div>
      )}\n\n      {/* Advanced Options */}\n      {showAdvanced && (\n        <div className=\"mt-6 pt-4 border-t border-gray-100\">\n          <h3 className=\"font-medium text-sm text-gray-900 mb-3\">Advanced Options</h3>\n          \n          <div className=\"space-y-2\">\n            <Button\n              size=\"sm\"\n              variant=\"outline\"\n              onClick={() => setShowCapabilities(!showCapabilities)}\n              className=\"w-full justify-start\"\n            >\n              <InformationCircleIcon className=\"w-3 h-3 mr-2\" />\n              {showCapabilities ? 'Hide' : 'Show'} Device Capabilities\n            </Button>\n            \n            <div className=\"flex space-x-2\">\n              <Button\n                size=\"sm\"\n                variant=\"outline\"\n                onClick={() => handleAction('clearAllCaches', clearAllCaches)}\n                disabled={!!isLoading}\n                className=\"flex-1\"\n              >\n                <TrashIcon className=\"w-3 h-3 mr-1\" />\n                Clear All Cache\n              </Button>\n              \n              <Button\n                size=\"sm\"\n                variant=\"outline\"\n                onClick={() => handleAction('refresh', refresh)}\n                disabled={!!isLoading}\n                className=\"flex-1\"\n              >\n                <ArrowPathIcon className=\"w-3 h-3 mr-1\" />\n                Refresh Status\n              </Button>\n            </div>\n          </div>\n          \n          {/* Device Capabilities */}\n          {showCapabilities && (\n            <div className=\"mt-4 p-3 bg-gray-50 rounded\">\n              <h4 className=\"text-xs font-medium text-gray-900 mb-2\">Device Support</h4>\n              <div className=\"grid grid-cols-2 gap-1 text-xs\">\n                {Object.entries(capabilities).map(([key, supported]) => (\n                  <div key={key} className=\"flex items-center space-x-1\">\n                    <span className={`font-mono ${supported ? 'text-green-600' : 'text-red-600'}`}>\n                      {getStatusIcon(supported)}\n                    </span>\n                    <span className=\"capitalize text-gray-700\">\n                      {key.replace(/([A-Z])/g, ' $1').trim()}\n                    </span>\n                  </div>\n                ))}\n              </div>\n            </div>\n          )}\n        </div>\n      )}\n\n      {/* Device Info */}\n      <div className=\"mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500\">\n        <div className=\"flex justify-between\">\n          <span>iOS Device:</span>\n          <span>{status.isIOS ? 'Yes' : 'No'}</span>\n        </div>\n        <div className=\"flex justify-between\">\n          <span>Standalone Mode:</span>\n          <span>{status.isStandalone ? 'Yes' : 'No'}</span>\n        </div>\n        <div className=\"flex justify-between\">\n          <span>Total Cache Items:</span>\n          <span>{cacheStats.total}</span>\n        </div>\n        <div className=\"flex justify-between\">\n          <span>Queued Items:</span>\n          <span>{queueStats.total}</span>\n        </div>\n      </div>\n    </div>\n  );\n}"]}]