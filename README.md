# Virtual Try-On MVP

A Next.js 14 application for mobile virtual clothing try-on using AI-powered image processing.

## Features

- **Fast Processing**: Generate try-on results in under 8 seconds
- **High Quality**: LPIPS ≤ 0.30, SSIM ≥ 0.70, ArcFace ≥ 0.45
- **Mobile Optimized**: PWA with iOS Safari optimization
- **Cost Effective**: Under $0.20 per try-on session
- **Secure**: Content moderation, watermarking, and privacy protection

## Tech Stack

- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind CSS
- **State**: Zustand + React Query
- **Database**: PostgreSQL + Prisma ORM
- **Cache/Queue**: Redis + Redis Streams
- **Storage**: R2/Supabase Storage
- **AI**: OutfitAnyone + Google Nano Banana API

## Getting Started

### Prerequisites

- Node.js 18+
- Docker and Docker Compose
- PostgreSQL 15+
- Redis 7+

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd virtual-tryon-mvp
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
# Edit .env.local with your configuration
```

4. Start development services:
```bash
docker-compose up -d
```

5. Set up the database:
```bash
npm run db:push
npm run db:seed
```

6. Start development server:
```bash
npm run dev
```

## Development Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Database
npm run db:push      # Push schema changes
npm run db:seed      # Seed database
npm run db:studio    # Open Prisma Studio

# Testing
npm test            # Run tests
npm run test:watch  # Run tests in watch mode
npm run test:coverage # Generate coverage report

# Code Quality
npm run lint        # Run ESLint
npm run lint:fix    # Fix ESLint issues
npm run type-check  # Check TypeScript types

# Docker
docker-compose up -d     # Start services
docker-compose down      # Stop services
docker-compose logs -f   # View logs
```

## Project Structure

```
├── app/                 # Next.js 14 App Router
│   ├── api/            # API routes
│   ├── (routes)/       # Page routes
│   └── globals.css     # Global styles
├── components/         # React components
│   ├── ui/            # Reusable UI components
│   ├── upload/        # File upload components
│   ├── processing/    # Processing status components
│   └── results/       # Result display components
├── lib/               # Utility libraries
│   ├── auth.ts        # Authentication utilities
│   ├── database.ts    # Database configuration
│   ├── storage.ts     # File storage utilities
│   └── validation.ts  # Input validation
├── services/          # Business logic services
│   ├── vton/          # Virtual try-on processing
│   ├── preprocessing/ # Image preprocessing
│   ├── queue/         # Job queue management
│   └── moderation/    # Content moderation
├── types/             # TypeScript type definitions
├── hooks/             # Custom React hooks
├── middleware.ts      # Next.js middleware
├── prisma/           # Database schema and migrations
└── tests/            # Test files
```

## API Endpoints

### File Upload
- `POST /api/upload` - Upload person photo or product image
- `GET /api/upload/[id]` - Get upload status

### Processing
- `POST /api/vton/prepare` - Prepare images for processing
- `POST /api/vton/process` - Start virtual try-on processing
- `GET /api/jobs/[id]` - Get job status (SSE)

### Results
- `GET /api/results/[id]` - Get processing results
- `POST /api/results/[id]/download` - Generate download URL

## Quality Standards

- **Visual Quality**: LPIPS ≤ 0.30, SSIM ≥ 0.70
- **Face Consistency**: ArcFace similarity ≥ 0.45
- **Processing Time**: ≤ 8s first result, ≤ 3s edits
- **Cost**: ≤ $0.20 per complete session
- **Uptime**: 99.5% availability target

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is proprietary and confidential.