/**
 * Loading Animation System
 * 
 * Sophisticated loading sequences that maintain user engagement during the 8-second
 * virtual try-on processing time. Creates compelling visual narratives that build
 * anticipation and trust while providing clear progress feedback.
 * 
 * Visual Storytelling Elements:
 * - Skeleton screens that preview content structure
 * - Particle flows that suggest AI processing
 * - Progress indicators that show concrete advancement
 * - Breathing animations that feel alive and responsive
 */

import { Variants, Transition } from 'framer-motion';
import { ANIMATION_DURATION, SPRING_CONFIG } from './core';

// =============================================================================
// SKELETON SCREEN ANIMATIONS
// Create preview layouts that shimmer while content loads
// =============================================================================

export const skeletonPulse: Variants = {
  loading: {
    opacity: [0.6, 1, 0.6],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
  loaded: {
    opacity: 1,
    transition: {
      duration: ANIMATION_DURATION.NORMAL / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

export const skeletonShimmer: Variants = {
  loading: {
    backgroundPosition: ['200% 0', '-200% 0'],
    transition: {
      duration: 1.8,
      repeat: Infinity,
      ease: 'linear',
    },
  },
  loaded: {
    backgroundPosition: '0% 0',
    transition: {
      duration: 0.3,
    },
  },
};

// =============================================================================
// PROGRESS INDICATORS
// Visual progress that maps to actual processing stages
// =============================================================================

export const progressBar: Variants = {
  initial: {
    scaleX: 0,
    originX: 0,
  },
  loading: {
    scaleX: 1,
    transition: {
      duration: 8, // Match 8-second processing time
      ease: [0.4, 0, 0.2, 1], // Faster start, slower end
    },
  },
  complete: {
    scaleX: 1,
    backgroundColor: 'var(--color-success-500)',
    transition: {
      duration: ANIMATION_DURATION.NORMAL / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

// Indeterminate progress for unknown durations
export const progressIndeterminate: Variants = {
  loading: {
    x: ['-100%', '200%'],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// =============================================================================
// PARTICLE FLOW ANIMATIONS
// Suggest AI processing with flowing particle effects
// =============================================================================

export const particleFlow: Variants = {
  initial: {
    opacity: 0,
    scale: 0.8,
  },
  animate: {
    opacity: [0, 1, 1, 0],
    scale: [0.8, 1, 1.1, 0.9],
    x: [0, 100, 200, 300],
    y: [0, -10, 5, -5],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: 'easeInOut',
      times: [0, 0.2, 0.8, 1],
    },
  },
};

// Staggered particles for organic flow
export const particleSystem: Variants = {
  animate: {
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.1,
    },
  },
};

// =============================================================================
// BREATHING ANIMATIONS
// Subtle life-like animations that feel responsive
// =============================================================================

export const breathingGlow: Variants = {
  animate: {
    boxShadow: [
      '0 0 20px rgba(59, 130, 246, 0.3)',
      '0 0 40px rgba(59, 130, 246, 0.6)',
      '0 0 20px rgba(59, 130, 246, 0.3)',
    ],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

export const breathingScale: Variants = {
  animate: {
    scale: [1, 1.05, 1],
    transition: {
      duration: 2.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// =============================================================================
// PROCESSING STAGE ANIMATIONS
// Map to actual VTON pipeline stages
// =============================================================================

export const processingStages: Variants = {
  'preprocessing': {
    rotate: 360,
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'linear',
    },
  },
  'segmentation': {
    scale: [1, 1.2, 1],
    rotate: [0, 180, 360],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
  'vton-processing': {
    rotateY: [0, 180, 360],
    scale: [1, 1.1, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
  'post-processing': {
    opacity: [0.5, 1, 0.5],
    filter: ['blur(0px)', 'blur(2px)', 'blur(0px)'],
    transition: {
      duration: 1.8,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// =============================================================================
// LOADING SEQUENCE ORCHESTRATION
// Coordinate multiple loading animations for cohesive experience
// =============================================================================

export interface LoadingSequenceConfig {
  stage: 'preprocessing' | 'segmentation' | 'vton-processing' | 'post-processing';
  progress: number; // 0-1
  message?: string;
}

export function createLoadingSequence(config: LoadingSequenceConfig): {
  container: Variants;
  indicator: Variants;
  message: Variants;
} {
  const { stage, progress } = config;
  
  return {
    container: {
      animate: {
        transition: {
          staggerChildren: 0.1,
          delayChildren: 0.2,
        },
      },
    },
    
    indicator: {
      animate: {
        ...processingStages[stage],
      },
    },
    
    message: {
      initial: { opacity: 0, y: 10 },
      animate: {
        opacity: 1,
        y: 0,
        transition: {
          duration: ANIMATION_DURATION.NORMAL / 1000,
          ease: [0.2, 0.8, 0.2, 1],
        },
      },
      exit: {
        opacity: 0,
        y: -10,
        transition: {
          duration: ANIMATION_DURATION.FAST / 1000,
          ease: [0.2, 0.8, 0.2, 1],
        },
      },
    },
  };
}

// =============================================================================
// SMART LOADING STATES
// Adapt based on connection speed and processing context
// =============================================================================

export interface SmartLoadingConfig {
  estimatedDuration: number; // seconds
  connectionSpeed: 'fast' | 'medium' | 'slow';
  context: 'upload' | 'processing' | 'generating';
}

export function createSmartLoadingAnimation(config: SmartLoadingConfig): Variants {
  const { estimatedDuration, connectionSpeed, context } = config;
  
  // Adjust animation intensity based on connection speed
  const intensityMultiplier = {
    fast: 1.2,
    medium: 1.0,
    slow: 0.8,
  }[connectionSpeed];
  
  // Context-specific animations
  const contextAnimations = {
    upload: {
      y: [0, -5, 0],
      scale: [1, 1.05, 1],
    },
    processing: {
      rotate: [0, 360],
      scale: [1, 1.1, 1],
    },
    generating: {
      opacity: [0.7, 1, 0.7],
      filter: ['blur(0px)', 'blur(1px)', 'blur(0px)'],
    },
  };
  
  return {
    animate: {
      ...contextAnimations[context],
      transition: {
        duration: 2 / intensityMultiplier,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
  };
}

// =============================================================================
// SUCCESS TRANSITION ANIMATIONS
// Celebrate completion with satisfying reveals
// =============================================================================

export const successReveal: Variants = {
  initial: {
    scale: 0.8,
    opacity: 0,
    filter: 'blur(8px)',
  },
  animate: {
    scale: [0.8, 1.05, 1],
    opacity: [0, 0.8, 1],
    filter: ['blur(8px)', 'blur(2px)', 'blur(0px)'],
    transition: {
      duration: 0.8,
      times: [0, 0.6, 1],
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

export const successGlow: Variants = {
  animate: {
    boxShadow: [
      '0 0 0px rgba(34, 197, 94, 0)',
      '0 0 30px rgba(34, 197, 94, 0.6)',
      '0 0 0px rgba(34, 197, 94, 0)',
    ],
    transition: {
      duration: 1.5,
      times: [0, 0.5, 1],
      ease: 'easeOut',
    },
  },
};

// =============================================================================
// ERROR STATE ANIMATIONS
// Helpful and non-threatening error feedback
// =============================================================================

export const errorShake: Variants = {
  animate: {
    x: [-2, 2, -2, 2, 0],
    transition: {
      duration: 0.4,
      ease: 'easeInOut',
    },
  },
};

export const errorPulse: Variants = {
  animate: {
    borderColor: [
      'var(--color-border)',
      'var(--color-danger-400)',
      'var(--color-border)',
    ],
    transition: {
      duration: 1,
      repeat: 3,
      ease: 'easeInOut',
    },
  },
};

// =============================================================================
// LOADING COMPONENT HELPERS
// Utilities for implementing loading states in components
// =============================================================================

export const LOADING_MESSAGES = {
  preprocessing: 'Analyzing your photo...',
  segmentation: 'Identifying person and pose...',
  'vton-processing': 'Trying on the garment...',
  'post-processing': 'Adding finishing touches...',
  complete: 'Ready to view your new look!',
} as const;

export type LoadingStage = keyof typeof LOADING_MESSAGES;

/**
 * Calculate progress based on stage and elapsed time
 */
export function calculateProgress(
  stage: LoadingStage,
  elapsedTime: number,
  totalEstimatedTime: number = 8000
): number {
  const stageWeights = {
    preprocessing: 0.2,    // 20% of total time
    segmentation: 0.25,    // 25% of total time  
    'vton-processing': 0.4, // 40% of total time
    'post-processing': 0.15, // 15% of total time
    complete: 1.0,
  };
  
  const stageCumulativeWeights = {
    preprocessing: 0,
    segmentation: 0.2,
    'vton-processing': 0.45,
    'post-processing': 0.85,
    complete: 1,
  };
  
  const stageProgress = Math.min(1, elapsedTime / (totalEstimatedTime * stageWeights[stage]));
  const baseProgress = stageCumulativeWeights[stage];
  
  return Math.min(1, baseProgress + (stageProgress * stageWeights[stage]));
}

/**
 * Create loading animation that matches actual processing pipeline
 */
export function createProcessingAnimation(
  stage: LoadingStage,
  progress: number
): {
  variants: Variants;
  message: string;
  shouldShowProgress: boolean;
} {
  const message = LOADING_MESSAGES[stage];
  const shouldShowProgress = stage !== 'complete';
  
  const variants = stage === 'complete' ? successReveal : processingStages[stage] || skeletonPulse;
  
  return {
    variants,
    message,
    shouldShowProgress,
  };
}