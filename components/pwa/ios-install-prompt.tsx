'use client'

import { useState, useEffect } from 'react';
import { XMarkIcon, ShareIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Button } from '../ui/button';

interface IOSInstallPromptProps {
  onDismiss: () => void;
  onInstall?: () => void;
}

export function IOSInstallPrompt({ onDismiss, onInstall }: IOSInstallPromptProps) {
  const [step, setStep] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Auto-advance steps for demonstration
    const timer = setTimeout(() => {
      if (step < 4) {
        setIsAnimating(true);
        setTimeout(() => {
          setStep(step + 1);
          setIsAnimating(false);
        }, 300);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [step]);

  const handleInstall = () => {
    onInstall?.();
    onDismiss();
  };

  const steps = [
    {
      id: 1,
      title: 'Tap the Share button',
      description: 'Look for the share icon at the bottom of Safari',
      icon: <ShareIcon className="w-8 h-8 text-blue-500" />,
      position: 'bottom'
    },
    {
      id: 2,
      title: 'Find "Add to Home Screen"',
      description: 'Scroll down in the share menu',
      icon: <PlusIcon className="w-8 h-8 text-blue-500" />,
      position: 'middle'
    },
    {
      id: 3,
      title: 'Tap "Add"',
      description: 'Confirm installation to home screen',
      icon: <PlusIcon className="w-8 h-8 text-green-500" />,
      position: 'top'
    },
    {
      id: 4,
      title: 'All set!',
      description: 'VTON AI will appear on your home screen',
      icon: <div className="w-8 h-8 bg-blue-500 rounded-lg" />,
      position: 'home'
    }
  ];

  const currentStep = steps[step - 1];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50 p-4">
      <div className="bg-white rounded-t-3xl max-w-md w-full transform transition-all duration-300 ease-out">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900">
            Install VTON AI
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDismiss}
            className="p-2"
          >
            <XMarkIcon className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Step indicator */}
          <div className="flex items-center justify-between mb-6">
            {steps.map((s, index) => (
              <div
                key={s.id}
                className={`w-3 h-3 rounded-full transition-colors duration-300 ${
                  index + 1 <= step
                    ? 'bg-blue-500'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>

          {/* Step content */}
          <div
            className={`text-center transition-all duration-300 ${
              isAnimating ? 'opacity-0 transform translate-y-4' : 'opacity-100 transform translate-y-0'
            }`}
          >
            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                {currentStep.icon}
              </div>
            </div>

            {/* Title and description */}
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {currentStep.title}
            </h3>
            <p className="text-gray-600 mb-6">
              {currentStep.description}
            </p>
          </div>

          {/* Visual demonstration */}
          <div className="bg-gray-900 rounded-2xl p-4 mb-6 relative overflow-hidden">
            {/* Phone mockup */}
            <div className="bg-white rounded-xl p-2 mx-auto max-w-48">
              <div className="bg-gray-100 rounded-lg h-80 relative overflow-hidden">
                {/* Safari UI mockup */}
                <div className="bg-gray-200 h-12 flex items-center px-3 space-x-2">
                  <div className="flex-1 bg-white rounded-full px-3 py-1">
                    <div className="text-xs text-gray-500">vton.ai</div>
                  </div>
                </div>

                {/* App content */}
                <div className="p-4 flex-1">
                  <div className="text-xs font-semibold mb-2">VTON AI</div>
                  <div className="space-y-2">
                    <div className="bg-blue-100 rounded h-4" />
                    <div className="bg-gray-200 rounded h-4" />
                    <div className="bg-gray-200 rounded h-4 w-3/4" />
                  </div>
                </div>

                {/* Share button indicator */}
                {step === 1 && (
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                    <div className="bg-blue-500 rounded-full p-2 animate-pulse">
                      <ShareIcon className="w-4 h-4 text-white" />
                    </div>
                    <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2">
                      <div className="text-xs text-white bg-blue-500 rounded px-2 py-1">
                        Tap here
                      </div>
                    </div>
                  </div>
                )}

                {/* Add to Home Screen indicator */}
                {step === 2 && (
                  <div className="absolute bottom-16 left-4 right-4 bg-white rounded-lg shadow-lg">
                    <div className="p-2 space-y-2">
                      <div className="flex items-center space-x-2 p-2 hover:bg-gray-100 rounded">
                        <div className="w-4 h-4 bg-gray-300 rounded" />
                        <span className="text-xs">Copy</span>
                      </div>
                      <div className="flex items-center space-x-2 p-2 bg-blue-100 rounded animate-pulse">
                        <PlusIcon className="w-4 h-4 text-blue-500" />
                        <span className="text-xs font-semibold text-blue-700">Add to Home Screen</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Home screen preview */}
                {step === 4 && (
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                    <div className="grid grid-cols-4 gap-3 p-4">
                      {[...Array(12)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-8 h-8 rounded-xl ${
                            i === 4
                              ? 'bg-blue-600 shadow-lg transform scale-110'
                              : 'bg-white bg-opacity-30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3">
            {step === 4 ? (
              <Button
                onClick={handleInstall}
                className="w-full"
                variant="primary"
              >
                Great! I understand
              </Button>
            ) : (
              <Button
                onClick={() => setStep(Math.min(4, step + 1))}
                className="w-full"
                variant="primary"
              >
                Next step
              </Button>
            )}
            
            <Button
              onClick={onDismiss}
              className="w-full"
              variant="outline"
            >
              Maybe later
            </Button>
          </div>

          {/* Benefits */}
          <div className="mt-6 pt-6 border-t border-gray-100">
            <h4 className="text-sm font-medium text-gray-900 mb-3">
              Why install the app?
            </h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start space-x-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                <span>Faster access from your home screen</span>
              </li>
              <li className="flex items-start space-x-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                <span>Works offline with cached results</span>
              </li>
              <li className="flex items-start space-x-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                <span>Push notifications for completed try-ons</span>
              </li>
              <li className="flex items-start space-x-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                <span>Full-screen experience without browser UI</span>
              </li>
            </ul>
          </div>
        </div>

        {/* iOS safe area */}
        <div className="pb-safe" />
      </div>
    </div>
  );
}