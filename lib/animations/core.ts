/**
 * Animation & Interaction System - Core Utilities
 * 
 * Provides the foundational animation system for the Virtual Try-On MVP.
 * Optimized for iOS Safari with hardware acceleration and performance in mind.
 * 
 * Visual Storytelling Approach:
 * - Enter/Exit animations guide user attention
 * - Micro-interactions provide feedback and build trust
 * - Loading sequences maintain engagement during processing
 * - Success states celebrate achievements
 * - Error states provide helpful guidance
 */

import { Variants } from 'framer-motion';

// =============================================================================
// ANIMATION TIMING CONSTANTS
// Based on task requirements and iOS Human Interface Guidelines
// =============================================================================

export const ANIMATION_DURATION = {
  // Quick interactions (120-180ms)
  INSTANT: 75,   // For immediate feedback
  FAST: 120,     // Enter/Exit minimum
  QUICK: 150,    // Standard enter/exit
  EXIT: 180,     // Exit maximum
  
  // Major transitions (200-240ms)  
  NORMAL: 200,   // Standard transitions
  SMOOTH: 220,   // Smooth state changes
  MAJOR: 240,    // Major transition maximum
  
  // Extended sequences
  MODERATE: 300, // Complex transitions
  SLOW: 500,     // Dramatic reveals
  CELEBRATION: 800, // Success celebrations
} as const;

export const SPRING_CONFIG = {
  // iOS-like spring animation
  STANDARD: {
    type: 'spring' as const,
    damping: 30,
    stiffness: 200,
    mass: 0.8,
  },
  
  // Gentle entrance animations
  GENTLE: {
    type: 'spring' as const,
    damping: 25,
    stiffness: 120,
    mass: 1,
  },
  
  // Bouncy interactions
  BOUNCY: {
    type: 'spring' as const,
    damping: 20,
    stiffness: 300,
    mass: 0.5,
  },
  
  // Smooth tween (cubic-bezier from requirements)
  SMOOTH: {
    type: 'tween' as const,
    duration: ANIMATION_DURATION.SMOOTH / 1000,
    ease: [0.2, 0.8, 0.2, 1], // cubic-bezier(0.2, 0.8, 0.2, 1)
  },
} as const;

// =============================================================================
// TRANSFORM PRESETS
// Hardware-accelerated transforms for iOS Safari optimization
// =============================================================================

export const TRANSFORMS = {
  // Scale transforms
  SCALE_IN: { scale: 0.8, opacity: 0 },
  SCALE_OUT: { scale: 1.1, opacity: 0 },
  SCALE_NORMAL: { scale: 1, opacity: 1 },
  
  // Slide transforms (3D for hardware acceleration)
  SLIDE_UP: { y: 20, opacity: 0, rotateX: 5 },
  SLIDE_DOWN: { y: -20, opacity: 0, rotateX: -5 },
  SLIDE_LEFT: { x: 20, opacity: 0, rotateY: 5 },
  SLIDE_RIGHT: { x: -20, opacity: 0, rotateY: -5 },
  SLIDE_CENTER: { x: 0, y: 0, opacity: 1, rotateX: 0, rotateY: 0 },
  
  // 3D reveals for try-on results
  REVEAL_3D_ENTER: {
    scale: 0.9,
    rotateY: -15,
    opacity: 0,
    filter: 'blur(8px)',
    z: -100,
  },
  REVEAL_3D_MID: {
    scale: 1.02,
    rotateY: 5,
    opacity: 0.8,
    filter: 'blur(2px)',
    z: 0,
  },
  REVEAL_3D_EXIT: {
    scale: 1,
    rotateY: 0,
    opacity: 1,
    filter: 'blur(0px)',
    z: 0,
  },
} as const;

// =============================================================================
// CORE ANIMATION VARIANTS
// Framer Motion variants for consistent animations across components
// =============================================================================

export const fadeInOut: Variants = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
    transition: {
      duration: ANIMATION_DURATION.QUICK / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: ANIMATION_DURATION.EXIT / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

export const slideUp: Variants = {
  initial: TRANSFORMS.SLIDE_UP,
  animate: {
    ...TRANSFORMS.SLIDE_CENTER,
    transition: SPRING_CONFIG.STANDARD,
  },
  exit: {
    ...TRANSFORMS.SLIDE_UP,
    transition: {
      duration: ANIMATION_DURATION.EXIT / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

export const slideDown: Variants = {
  initial: TRANSFORMS.SLIDE_DOWN,
  animate: {
    ...TRANSFORMS.SLIDE_CENTER,
    transition: SPRING_CONFIG.STANDARD,
  },
  exit: {
    ...TRANSFORMS.SLIDE_DOWN,
    transition: {
      duration: ANIMATION_DURATION.EXIT / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

export const scaleInOut: Variants = {
  initial: TRANSFORMS.SCALE_IN,
  animate: {
    ...TRANSFORMS.SCALE_NORMAL,
    transition: SPRING_CONFIG.GENTLE,
  },
  exit: {
    ...TRANSFORMS.SCALE_OUT,
    transition: {
      duration: ANIMATION_DURATION.FAST / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

// =============================================================================
// SPECIALIZED VARIANTS FOR VIRTUAL TRY-ON USER JOURNEY
// =============================================================================

// Photo upload drag & drop animation
export const uploadZone: Variants = {
  idle: {
    scale: 1,
    borderColor: 'var(--color-border)',
    backgroundColor: 'var(--color-surface)',
  },
  dragActive: {
    scale: 1.02,
    borderColor: 'var(--color-primary-400)',
    backgroundColor: 'var(--color-primary-50)',
    transition: {
      duration: ANIMATION_DURATION.FAST / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
  success: {
    scale: 1,
    borderColor: 'var(--color-success-500)',
    backgroundColor: 'var(--color-success-500/10)',
    transition: {
      duration: ANIMATION_DURATION.NORMAL / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
  error: {
    scale: 1,
    borderColor: 'var(--color-danger-500)',
    backgroundColor: 'var(--color-danger-500/10)',
    x: [-2, 2, -2, 2, 0], // Shake animation
    transition: {
      duration: 0.4,
      ease: 'easeInOut',
    },
  },
};

// Try-on result reveal with 3D effect
export const tryOnReveal: Variants = {
  initial: TRANSFORMS.REVEAL_3D_ENTER,
  animate: {
    ...TRANSFORMS.REVEAL_3D_EXIT,
    transition: {
      duration: 0.8,
      ease: [0.2, 0.8, 0.2, 1],
      times: [0, 0.6, 1],
      scale: {
        duration: 0.8,
        times: [0, 0.6, 1],
        values: [0.9, 1.02, 1],
      },
      rotateY: {
        duration: 0.8,
        times: [0, 0.6, 1],
        values: [-15, 5, 0],
      },
      opacity: {
        duration: 0.8,
        times: [0, 0.4, 1],
        values: [0, 0.8, 1],
      },
      filter: {
        duration: 0.8,
        times: [0, 0.6, 1],
      },
    },
  },
};

// Button interaction states
export const buttonInteraction: Variants = {
  idle: {
    scale: 1,
    y: 0,
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  },
  hover: {
    scale: 1.02,
    y: -2,
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    transition: {
      duration: ANIMATION_DURATION.FAST / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
  tap: {
    scale: 0.98,
    y: 0,
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    transition: {
      duration: ANIMATION_DURATION.INSTANT / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

// =============================================================================
// ACCESSIBILITY & REDUCED MOTION SUPPORT
// =============================================================================

/**
 * Returns animation variants that respect user's motion preferences
 * Falls back to simple opacity changes when reduce motion is preferred
 */
export function createAccessibleVariants(variants: Variants): Variants {
  const reducedMotionVariants: Variants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  };
  
  // In a real implementation, we'd check prefers-reduced-motion
  // For now, we'll return the full variants and handle it with CSS
  return {
    ...variants,
    reducedMotion: reducedMotionVariants,
  };
}

/**
 * Creates staggered animation for child elements
 * Useful for lists and grid items appearing in sequence
 */
export function createStaggerVariants(
  baseVariants: Variants,
  staggerDelay: number = 0.1
): Variants {
  return {
    ...baseVariants,
    animate: {
      ...baseVariants.animate,
      transition: {
        ...baseVariants.animate?.transition,
        staggerChildren: staggerDelay,
        delayChildren: 0.1,
      },
    },
  };
}

/**
 * Hardware acceleration utilities
 * Forces GPU acceleration for smooth animations on iOS
 */
export const GPU_ACCELERATION = {
  willChange: 'transform, opacity',
  transform: 'translateZ(0)',
  backfaceVisibility: 'hidden',
  perspective: 1000,
} as const;

export type AnimationConfig = {
  duration?: number;
  ease?: number[] | string;
  delay?: number;
  stagger?: number;
};

/**
 * Creates consistent animation configuration
 */
export function createAnimationConfig(
  type: 'fast' | 'normal' | 'slow' = 'normal',
  customConfig?: Partial<AnimationConfig>
): AnimationConfig {
  const baseConfigs = {
    fast: {
      duration: ANIMATION_DURATION.FAST / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
    normal: {
      duration: ANIMATION_DURATION.NORMAL / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
    slow: {
      duration: ANIMATION_DURATION.SLOW / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  };
  
  return {
    ...baseConfigs[type],
    ...customConfig,
  };
}
