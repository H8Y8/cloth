# Virtual Try-On MVP Project Overview

## Purpose
This is a Mobile Virtual Try-On MVP project designed to create a web-based virtual clothing try-on application for iOS devices. The project uses a hybrid architecture combining VTON (Virtual Try-On) engines with Google's Nano Banana API for high-quality, fast virtual try-on experiences.

## Core Goals
- **Performance**: Generate first try-on result within 8 seconds, continuous edits within 3 seconds (p95)
- **Quality**: Achieve LPIPS ≤ 0.30, SSIM ≥ 0.70, ArcFace cosine similarity ≥ 0.45
- **Cost Control**: Keep per try-on cost ≤ US$0.20 (3-4 output images)
- **Mobile-First**: Optimized for iOS Safari with PWA capabilities

## Tech Stack
- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind CSS + PWA
- **State Management**: Zustand + React Query  
- **Database**: PostgreSQL (metadata) + Redis (caching/queues) + R2/Supabase Storage (files)
- **AI Processing**: 
  - VTON Engine: OutfitAnyone/TryOnDiffusion
  - Post-processing: Google Nano Banana API (Gemini 2.5 Flash)
  - Image Segmentation: SAM2
  - Pose Detection: MediaPipe/BlazePose
- **Infrastructure**: Docker + Kubernetes deployment

## Processing Pipeline
1. **Pre-processing** (2-3s): SAM2 segmentation + MediaPipe pose detection
2. **VTON Processing** (4-6s): OutfitAnyone generates intermediate result
3. **Post-processing** (1-2s): Nano Banana API for face consistency and lighting

## Key Features
- Fast virtual try-on processing (under 8 seconds)
- High-quality output with face consistency
- Content moderation and security features
- Mobile-optimized PWA with offline capabilities
- Cost-effective processing pipeline
- Watermarking and privacy protection