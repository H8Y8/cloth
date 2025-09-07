# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Mobile Virtual Try-On MVP** project designed to create a web-based virtual clothing try-on application for iOS devices. The project uses a hybrid architecture combining VTON (Virtual Try-On) engines with Google's Nano Banana API for high-quality, fast virtual try-on experiences.

### Core Goals
- **Performance**: Generate first try-on result within 8 seconds, continuous edits within 3 seconds (p95)
- **Quality**: Achieve LPIPS ≤ 0.30, SSIM ≥ 0.70, ArcFace cosine similarity ≥ 0.45
- **Cost Control**: Keep per try-on cost ≤ US$0.20 (3-4 output images)
- **Mobile-First**: Optimized for iOS Safari with PWA capabilities

## Technical Architecture

### Tech Stack
- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind CSS + PWA
- **State Management**: Zustand + React Query
- **Database**: PostgreSQL (metadata) + Redis (caching/queues) + R2/Supabase Storage (files)
- **AI Processing**: 
  - VTON Engine: OutfitAnyone/TryOnDiffusion
  - Post-processing: Google Nano Banana API (Gemini 2.5 Flash)
  - Image Segmentation: SAM2
  - Pose Detection: MediaPipe/BlazePose
- **Infrastructure**: Docker + Kubernetes deployment

### Processing Pipeline
1. **Pre-processing** (2-3s): SAM2 segmentation + MediaPipe pose detection
2. **VTON Processing** (4-6s): OutfitAnyone generates intermediate result
3. **Post-processing** (1-2s): Nano Banana API for face consistency and lighting

### Key Components
- **Upload Service**: Handles file uploads with signed URLs, encryption, auto-cleanup
- **Pre-processing Service**: Image quality checks, pose detection, product segmentation
- **VTON Engine Service**: Core virtual try-on processing with GPU resource management
- **Nano Banana Integration**: Face consistency and lighting adjustment
- **Content Moderation**: NSFW detection, age estimation, celebrity detection
- **Task Queue System**: Redis Stream-based job management with real-time status updates

## Development Commands

### Setup
```bash
npm install                    # Install dependencies
npm run dev                   # Start development server
npm run build                 # Build for production
npm run start                 # Start production server
npm run lint                  # Run ESLint
npm run lint:fix              # Fix ESLint issues
```

### Docker Development
```bash
docker-compose up -d          # Start Redis + PostgreSQL
docker-compose down           # Stop services
```

### Testing
```bash
npm test                      # Run tests
npm run test:watch            # Run tests in watch mode
npm run test:coverage         # Generate coverage report
```

### Quality Evaluation
```bash
python evaluate_quality.py \
  --test_dataset ./test_data/standard_50_pairs \
  --output_dir ./evaluation_results \
  --metrics lpips,ssim,arcface \
  --threshold_lpips 0.30 \
  --threshold_ssim 0.70 \
  --threshold_arcface 0.45
```

## Project Structure
```
├── app/                      # Next.js 14 App Router
├── components/               # Reusable UI components
├── lib/                      # Utility functions and configurations
├── services/                 # API services and business logic
├── types/                    # TypeScript type definitions
├── prisma/                   # Database schema and migrations
├── docker-compose.yml        # Development services
├── Dockerfile               # Production container
└── .kiro/specs/             # Project specifications
```

## Quality Standards
- **Visual Quality**: LPIPS ≤ 0.30, SSIM ≥ 0.70 for realistic output
- **Face Consistency**: ArcFace similarity ≥ 0.45 to maintain person identity
- **Processing Time**: 8 seconds for first result, 3 seconds for edits
- **Cost Efficiency**: Maximum US$0.20 per complete try-on session

## iOS Safari Optimizations
- Front-end image compression (max 1280px, WebP/JPEG quality tuning)
- EXIF rotation handling
- Memory usage monitoring and cleanup
- Offline-capable PWA with service workers
- Touch-friendly UI with proper gesture support

## Security & Compliance
- **Content Moderation**: Multi-stage filtering (NSFW, minors, celebrities)
- **Watermarking**: Visible + invisible (SynthID) watermarks on all outputs
- **Data Privacy**: AES-256 encryption, automatic cleanup (24h originals, 7d results)
- **Access Control**: JWT-based authentication with rate limiting

## MVP Scope Limitations
- Single person photos only
- Single clothing item (upper garments)
- Single input image processing
- 1024×1024 resolution output
- White background product images only
- No complex accessories (scarves, necklaces)
- No video or animation features (marked for V1.5)
- 參考 openrouter-nano-banana-quickstart.md 文件
- 不要執行npm run dev 我要自己手動執行