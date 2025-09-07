'use client';

import React, { useState } from 'react';
import { AlertTriangle, Zap, Info, X, Trash2, Activity } from 'lucide-react';
import { useMemoryMonitor } from '@/hooks/useMemoryMonitor';
import { MemoryAlert } from '@/types';

interface MemoryMonitorProps {
  showDetailedInfo?: boolean;
  autoHideAlerts?: boolean;
  className?: string;
}

const MemoryMonitor: React.FC<MemoryMonitorProps> = ({
  showDetailedInfo = false,
  autoHideAlerts = true,
  className = ''
}) => {
  const {
    memoryInfo,
    currentAlert,
    memoryPatterns,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    performCleanup,
    clearAlerts,
    getMemoryReport,
    isIOSSafari,
    estimatedDeviceMemoryLimit
  } = useMemoryMonitor();

  const [showDetails, setShowDetails] = useState(false);
  const [cleanupInProgress, setCleanupInProgress] = useState(false);

  const handleCleanup = async () => {
    setCleanupInProgress(true);
    try {
      await performCleanup();
    } finally {
      setCleanupInProgress(false);
    }
  };

  const getAlertIcon = (level: MemoryAlert['level']) => {
    switch (level) {
      case 'emergency':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'critical':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getAlertColors = (level: MemoryAlert['level']) => {
    switch (level) {
      case 'emergency':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'critical':
        return 'bg-red-50 border-red-200 text-red-700';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  const formatMemorySize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)}MB`;
  };

  const getMemoryStatusColor = (usedPercent: number): string => {
    if (usedPercent >= 95) return 'text-red-600';
    if (usedPercent >= 85) return 'text-red-500';
    if (usedPercent >= 70) return 'text-yellow-500';
    return 'text-green-600';
  };

  // Don't render on non-iOS Safari unless explicitly showing detailed info
  if (!isIOSSafari && !showDetailedInfo) {
    return null;
  }

  return (
    <div className={`memory-monitor ${className}`}>
      {/* Memory Status Bar */}
      {memoryInfo && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">
                Memory Usage
              </span>
              {isIOSSafari && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                  iOS Safari
                </span>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              <span className={`text-sm font-mono ${getMemoryStatusColor(memoryInfo.usedPercent)}`}>
                {memoryInfo.usedPercent.toFixed(1)}%
              </span>
              
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                {showDetails ? 'Hide' : 'Details'}
              </button>
            </div>
          </div>
          
          {/* Memory Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                memoryInfo.usedPercent >= 95 ? 'bg-red-600' :
                memoryInfo.usedPercent >= 85 ? 'bg-red-500' :
                memoryInfo.usedPercent >= 70 ? 'bg-yellow-500' :
                'bg-green-500'
              }`}
              style={{ width: `${Math.min(memoryInfo.usedPercent, 100)}%` }}
            />
          </div>
          
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{formatMemorySize(memoryInfo.usedJSHeapSize)} used</span>
            <span>{formatMemorySize(memoryInfo.availableMemory)} available</span>
          </div>
        </div>
      )}

      {/* Memory Alert */}
      {currentAlert && (
        <div className={`border rounded-lg p-4 mb-4 ${getAlertColors(currentAlert.level)}`}>
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              {getAlertIcon(currentAlert.level)}
              <div className="flex-1">
                <h4 className="font-medium text-sm mb-1">
                  Memory Alert - {currentAlert.level.charAt(0).toUpperCase() + currentAlert.level.slice(1)}
                </h4>
                <p className="text-sm mb-3">{currentAlert.message}</p>
                
                {currentAlert.suggestions.length > 0 && (
                  <div className="text-xs">
                    <strong>Suggestions:</strong>
                    <ul className="mt-1 list-disc list-inside space-y-1">
                      {currentAlert.suggestions.map((suggestion, index) => (
                        <li key={index}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                <div className="flex items-center space-x-4 mt-3">
                  <button
                    onClick={handleCleanup}
                    disabled={cleanupInProgress}
                    className="flex items-center space-x-1 text-xs bg-white bg-opacity-50 hover:bg-opacity-75 px-3 py-1 rounded border disabled:opacity-50"
                  >
                    {cleanupInProgress ? (
                      <>
                        <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                        <span>Cleaning...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3 h-3" />
                        <span>Clean Up Memory</span>
                      </>
                    )}
                  </button>
                  
                  {currentAlert.level === 'emergency' && (
                    <button
                      onClick={() => window.location.reload()}
                      className="text-xs bg-red-600 text-white hover:bg-red-700 px-3 py-1 rounded"
                    >
                      Restart App
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <button
              onClick={clearAlerts}
              className="text-gray-400 hover:text-gray-600 ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Detailed Information */}
      {showDetails && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-sm text-gray-700 mb-3">Memory Details</h4>
          
          {memoryInfo && (
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-500">Used Memory:</span>
                <div className="font-mono">{formatMemorySize(memoryInfo.usedJSHeapSize)}</div>
              </div>
              
              <div>
                <span className="text-gray-500">Total Available:</span>
                <div className="font-mono">{formatMemorySize(memoryInfo.jsHeapSizeLimit)}</div>
              </div>
              
              <div>
                <span className="text-gray-500">Usage Percentage:</span>
                <div className={`font-mono ${getMemoryStatusColor(memoryInfo.usedPercent)}`}>
                  {memoryInfo.usedPercent.toFixed(2)}%
                </div>
              </div>
              
              <div>
                <span className="text-gray-500">Available:</span>
                <div className="font-mono">{formatMemorySize(memoryInfo.availableMemory)}</div>
              </div>
            </div>
          )}
          
          {/* Memory Patterns */}
          {memoryPatterns.length > 0 && (
            <div className="mt-4">
              <h5 className="font-medium text-xs text-gray-600 mb-2">Recent Patterns</h5>
              <div className="space-y-1">
                {memoryPatterns.slice(-3).map((pattern, index) => (
                  <div key={index} className="flex justify-between text-xs text-gray-500">
                    <span>{pattern.timestamp.toLocaleTimeString()}</span>
                    <div className="flex items-center space-x-2">
                      <span>{formatMemorySize(pattern.usedMemory)}</span>
                      <span className={`
                        px-1 rounded text-xs
                        ${pattern.trend === 'increasing' ? 'bg-red-100 text-red-600' :
                          pattern.trend === 'decreasing' ? 'bg-green-100 text-green-600' :
                          'bg-gray-100 text-gray-600'}
                      `}>
                        {pattern.trend}
                      </span>
                      {pattern.leakDetected && (
                        <span className="bg-red-100 text-red-600 px-1 rounded text-xs">
                          LEAK
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Controls */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-200">
            <div className="flex items-center space-x-2">
              {!isMonitoring ? (
                <button
                  onClick={startMonitoring}
                  className="flex items-center space-x-1 text-xs bg-green-100 text-green-700 hover:bg-green-200 px-3 py-1 rounded"
                >
                  <Zap className="w-3 h-3" />
                  <span>Start Monitoring</span>
                </button>
              ) : (
                <button
                  onClick={stopMonitoring}
                  className="flex items-center space-x-1 text-xs bg-red-100 text-red-700 hover:bg-red-200 px-3 py-1 rounded"
                >
                  <span>Stop Monitoring</span>
                </button>
              )}
              
              <button
                onClick={handleCleanup}
                disabled={cleanupInProgress}
                className="flex items-center space-x-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 px-3 py-1 rounded disabled:opacity-50"
              >
                {cleanupInProgress ? (
                  <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3 h-3" />
                )}
                <span>Cleanup</span>
              </button>
            </div>
            
            <button
              onClick={() => {
                const report = getMemoryReport();
                console.info(report);
                // Could also copy to clipboard or download as file
              }}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Export Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemoryMonitor;