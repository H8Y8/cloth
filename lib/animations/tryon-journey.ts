/**
 * Virtual Try-On Journey Animations
 * 
 * Specialized animations that tell the story of the virtual try-on experience.
 * These animations map directly to user journey stages and create emotional
 * connections through visual storytelling.
 * 
 * Journey Stages:
 * 1. Welcome & Onboarding - Build confidence and set expectations
 * 2. Photo Capture - Guide through photo requirements  
 * 3. Product Selection - Showcase available garments
 * 4. Processing - Maintain engagement during 8-second wait
 * 5. Result Reveal - Celebrate the transformation
 * 6. Comparison & Export - Enable sharing and comparison
 */

import { Variants } from 'framer-motion';
import { ANIMATION_DURATION, SPRING_CONFIG, TRANSFORMS } from './core';

// =============================================================================
// WELCOME & ONBOARDING ANIMATIONS
// First impressions that build confidence
// =============================================================================

export const welcomeSequence: Variants = {
  initial: {
    opacity: 0,
    scale: 0.9,
    y: 30,
  },
  
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      damping: 25,
      stiffness: 200,
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

export const featureHighlight: Variants = {
  initial: {
    opacity: 0,
    x: -20,
    scale: 0.95,
  },
  
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      type: 'spring',
      damping: 25,
      stiffness: 200,
    },
  },
  
  hover: {
    scale: 1.02,
    x: 2,
    transition: {
      duration: ANIMATION_DURATION.FAST / 1000,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

// Confidence-building progress indicator
export const onboardingProgress: Variants = {
  initial: {
    scaleX: 0,
    opacity: 0,
  },
  
  animate: {
    scaleX: 1,
    opacity: 1,
    transition: {
      duration: 0.8,
      ease: [0.2, 0.8, 0.2, 1],
    },
  },
};

// =============================================================================
// PHOTO CAPTURE GUIDANCE ANIMATIONS
// Help users take the perfect photo
// =============================================================================

export const cameraFrame: Variants = {
  idle: {\n    scale: 1,\n    borderColor: 'var(--color-border)',\n    opacity: 0.8,\n  },\n  \n  active: {\n    scale: 1.02,\n    borderColor: 'var(--color-primary-500)',\n    opacity: 1,\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  capturing: {\n    scale: [1.02, 1.05, 1],\n    borderColor: 'var(--color-success-500)',\n    boxShadow: [\n      '0 0 0 0px rgba(34, 197, 94, 0.4)',\n      '0 0 0 8px rgba(34, 197, 94, 0.1)',\n      '0 0 0 0px rgba(34, 197, 94, 0)',\n    ],\n    transition: {\n      duration: 0.6,\n      times: [0, 0.5, 1],\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  error: {\n    borderColor: 'var(--color-danger-500)',\n    x: [-3, 3, -3, 3, 0],\n    transition: {\n      x: {\n        duration: 0.4,\n        ease: 'easeInOut',\n      },\n      borderColor: {\n        duration: ANIMATION_DURATION.FAST / 1000,\n      },\n    },\n  },\n};\n\n// Pose guidance overlay\nexport const poseGuide: Variants = {\n  initial: {\n    opacity: 0,\n    scale: 0.8,\n  },\n  \n  animate: {\n    opacity: [0, 1, 0.7],\n    scale: [0.8, 1.05, 1],\n    transition: {\n      duration: 1.2,\n      times: [0, 0.3, 1],\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  exit: {\n    opacity: 0,\n    scale: 0.9,\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Photo quality feedback\nexport const qualityIndicator: Variants = {\n  poor: {\n    backgroundColor: 'var(--color-danger-500)',\n    scale: [1, 1.1, 1],\n    transition: {\n      duration: 0.5,\n      repeat: 2,\n      ease: 'easeInOut',\n    },\n  },\n  \n  good: {\n    backgroundColor: 'var(--color-warning-500)',\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  excellent: {\n    backgroundColor: 'var(--color-success-500)',\n    scale: [1, 1.05, 1],\n    transition: {\n      duration: 0.4,\n      times: [0, 0.6, 1],\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// =============================================================================\n// PRODUCT SELECTION ANIMATIONS\n// Make garments feel tangible and appealing\n// =============================================================================\n\nexport const productCard: Variants = {\n  initial: {\n    opacity: 0,\n    y: 20,\n    scale: 0.95,\n  },\n  \n  animate: {\n    opacity: 1,\n    y: 0,\n    scale: 1,\n    transition: {\n      type: 'spring',\n      damping: 25,\n      stiffness: 200,\n    },\n  },\n  \n  hover: {\n    y: -8,\n    scale: 1.03,\n    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  selected: {\n    scale: 1.05,\n    borderColor: 'var(--color-primary-500)',\n    boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.2)',\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  exit: {\n    opacity: 0,\n    scale: 0.9,\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Product grid stagger animation\nexport const productGrid: Variants = {\n  animate: {\n    transition: {\n      staggerChildren: 0.1,\n      delayChildren: 0.2,\n    },\n  },\n};\n\n// Fabric swatch animation\nexport const fabricSwatch: Variants = {\n  idle: {\n    scale: 1,\n    rotate: 0,\n  },\n  \n  hover: {\n    scale: 1.1,\n    rotate: 3,\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  selected: {\n    scale: 1.05,\n    rotate: 0,\n    borderColor: 'var(--color-primary-500)',\n    boxShadow: '0 0 0 2px var(--color-primary-500)',\n  },\n};\n\n// =============================================================================\n// PROCESSING STAGE ANIMATIONS\n// Keep users engaged during the 8-second wait\n// =============================================================================\n\n// Main processing container with orchestrated animations\nexport const processingContainer: Variants = {\n  animate: {\n    transition: {\n      staggerChildren: 0.2,\n      delayChildren: 0.1,\n    },\n  },\n};\n\n// AI thinking visualization\nexport const aiThinking: Variants = {\n  animate: {\n    rotate: 360,\n    scale: [1, 1.1, 1],\n    opacity: [0.7, 1, 0.7],\n    transition: {\n      rotate: {\n        duration: 3,\n        repeat: Infinity,\n        ease: 'linear',\n      },\n      scale: {\n        duration: 2,\n        repeat: Infinity,\n        ease: 'easeInOut',\n      },\n      opacity: {\n        duration: 1.5,\n        repeat: Infinity,\n        ease: 'easeInOut',\n      },\n    },\n  },\n};\n\n// Processing stage indicator\nexport const stageIndicator: Variants = {\n  inactive: {\n    opacity: 0.3,\n    scale: 0.9,\n  },\n  \n  active: {\n    opacity: 1,\n    scale: 1,\n    boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  complete: {\n    opacity: 1,\n    scale: 1,\n    backgroundColor: 'var(--color-success-500)',\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Neural network visualization\nexport const neuralNode: Variants = {\n  animate: {\n    scale: [1, 1.2, 1],\n    opacity: [0.6, 1, 0.6],\n    transition: {\n      duration: 1.5,\n      repeat: Infinity,\n      ease: 'easeInOut',\n      delay: Math.random() * 2, // Random delay for organic feel\n    },\n  },\n};\n\n// =============================================================================\n// RESULT REVEAL ANIMATIONS\n// Celebrate the transformation with dramatic reveals\n// =============================================================================\n\n// Main result reveal with 3D effect\nexport const resultReveal: Variants = {\n  initial: {\n    ...TRANSFORMS.REVEAL_3D_ENTER,\n    borderRadius: '20px',\n  },\n  \n  animate: {\n    ...TRANSFORMS.REVEAL_3D_EXIT,\n    borderRadius: '12px',\n    transition: {\n      duration: 1.2,\n      ease: [0.2, 0.8, 0.2, 1],\n      scale: {\n        times: [0, 0.6, 0.8, 1],\n        values: [0.9, 1.05, 1.02, 1],\n      },\n      rotateY: {\n        times: [0, 0.4, 0.7, 1],\n        values: [-15, 8, -2, 0],\n      },\n      opacity: {\n        times: [0, 0.3, 0.6, 1],\n        values: [0, 0.6, 0.9, 1],\n      },\n      filter: {\n        times: [0, 0.5, 0.8, 1],\n      },\n    },\n  },\n};\n\n// Before/after comparison slider\nexport const comparisonSlider: Variants = {\n  initial: {\n    x: '50%',\n    opacity: 0,\n  },\n  \n  animate: {\n    x: '50%',\n    opacity: 1,\n    transition: {\n      duration: ANIMATION_DURATION.NORMAL / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n      delay: 0.5, // After result reveal\n    },\n  },\n  \n  dragging: {\n    scale: 1.1,\n    boxShadow: '0 8px 16px rgba(0, 0, 0, 0.2)',\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Success celebration\nexport const successCelebration: Variants = {\n  animate: {\n    scale: [1, 1.2, 1],\n    rotate: [0, 5, -5, 0],\n    transition: {\n      duration: 0.6,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Confetti particle\nexport const confettiParticle: Variants = {\n  initial: {\n    opacity: 1,\n    y: -50,\n    x: 0,\n    rotate: 0,\n  },\n  \n  animate: {\n    opacity: [1, 1, 0],\n    y: 200,\n    x: [-30, 30],\n    rotate: [0, 180, 360],\n    transition: {\n      duration: 2,\n      ease: [0.2, 0.8, 0.2, 1],\n      times: [0, 0.8, 1],\n    },\n  },\n};\n\n// =============================================================================\n// COMPARISON & SHARING ANIMATIONS\n// Enable social sharing with appealing presentations\n// =============================================================================\n\n// Split view transition\nexport const splitView: Variants = {\n  single: {\n    width: '100%',\n    x: 0,\n  },\n  \n  split: {\n    width: '50%',\n    x: 0,\n    transition: {\n      duration: ANIMATION_DURATION.MAJOR / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Share button with social media feel\nexport const shareButton: Variants = {\n  idle: {\n    scale: 1,\n    rotate: 0,\n  },\n  \n  hover: {\n    scale: 1.05,\n    rotate: 5,\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  tap: {\n    scale: 0.95,\n    rotate: 0,\n    transition: {\n      duration: ANIMATION_DURATION.INSTANT / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  shared: {\n    scale: [1, 1.3, 1],\n    backgroundColor: 'var(--color-success-500)',\n    transition: {\n      duration: 0.5,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// Export options menu\nexport const exportMenu: Variants = {\n  initial: {\n    opacity: 0,\n    scale: 0.9,\n    y: -10,\n  },\n  \n  animate: {\n    opacity: 1,\n    scale: 1,\n    y: 0,\n    transition: {\n      type: 'spring',\n      damping: 25,\n      stiffness: 200,\n      staggerChildren: 0.05,\n    },\n  },\n  \n  exit: {\n    opacity: 0,\n    scale: 0.9,\n    y: -5,\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n};\n\n// =============================================================================\n// ERROR RECOVERY ANIMATIONS\n// Helpful and encouraging error states\n// =============================================================================\n\nexport const errorRecovery: Variants = {\n  initial: {\n    opacity: 0,\n    y: 20,\n  },\n  \n  animate: {\n    opacity: 1,\n    y: 0,\n    transition: {\n      type: 'spring',\n      damping: 25,\n      stiffness: 200,\n    },\n  },\n  \n  shake: {\n    x: [-3, 3, -3, 3, 0],\n    transition: {\n      duration: 0.4,\n      ease: 'easeInOut',\n    },\n  },\n};\n\nexport const retryButton: Variants = {\n  idle: {\n    scale: 1,\n    opacity: 0.8,\n  },\n  \n  hover: {\n    scale: 1.05,\n    opacity: 1,\n    transition: {\n      duration: ANIMATION_DURATION.FAST / 1000,\n      ease: [0.2, 0.8, 0.2, 1],\n    },\n  },\n  \n  retrying: {\n    rotate: 360,\n    transition: {\n      duration: 1,\n      repeat: Infinity,\n      ease: 'linear',\n    },\n  },\n};\n\n// =============================================================================\n// JOURNEY ORCHESTRATION HELPERS\n// Coordinate complex multi-element animations\n// =============================================================================\n\nexport interface JourneyStage {\n  name: string;\n  duration: number;\n  animations: Variants[];\n}\n\nexport const JOURNEY_STAGES: Record<string, JourneyStage> = {\n  welcome: {\n    name: 'Welcome',\n    duration: 2000,\n    animations: [welcomeSequence, featureHighlight],\n  },\n  \n  capture: {\n    name: 'Photo Capture',\n    duration: 5000,\n    animations: [cameraFrame, poseGuide],\n  },\n  \n  selection: {\n    name: 'Product Selection',\n    duration: 3000,\n    animations: [productGrid, productCard],\n  },\n  \n  processing: {\n    name: 'AI Processing',\n    duration: 8000,\n    animations: [processingContainer, aiThinking, stageIndicator],\n  },\n  \n  reveal: {\n    name: 'Result Reveal',\n    duration: 2000,\n    animations: [resultReveal, successCelebration],\n  },\n  \n  sharing: {\n    name: 'Share & Export',\n    duration: 1000,\n    animations: [splitView, shareButton, exportMenu],\n  },\n};\n\n/**\n * Create a coordinated animation sequence for a journey stage\n */\nexport function createJourneySequence(stageName: keyof typeof JOURNEY_STAGES): Variants {\n  const stage = JOURNEY_STAGES[stageName];\n  \n  return {\n    initial: {\n      opacity: 0,\n    },\n    \n    animate: {\n      opacity: 1,\n      transition: {\n        duration: stage.duration / 1000,\n        staggerChildren: 0.1,\n        delayChildren: 0.2,\n      },\n    },\n    \n    exit: {\n      opacity: 0,\n      transition: {\n        duration: ANIMATION_DURATION.FAST / 1000,\n      },\n    },\n  };\n}"