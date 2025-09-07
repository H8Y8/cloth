# Tech Stack and Architecture

## Core Technologies
- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Prisma ORM** with PostgreSQL
- **Redis** for caching and job queues
- **Zustand** for state management
- **React Query** for data fetching
- **Sharp** for image processing

## Key Dependencies
- `@supabase/supabase-js` - Storage backend
- `@aws-sdk/client-s3` - S3 storage integration
- `@headlessui/react` - Accessible UI components
- `@heroicons/react` - Icon library
- `ioredis` - Redis client
- `react-dropzone` - File upload handling
- `zod` - Schema validation
- `multer` - File upload middleware
- `jsonwebtoken` - JWT authentication
- `bcryptjs` - Password hashing

## Project Structure
```
├── app/                 # Next.js 14 App Router
│   ├── api/            # API routes
│   ├── tryon/          # Try-on pages
│   ├── gallery/        # Gallery pages
│   └── offline/        # PWA offline page
├── components/         # React components
│   ├── ui/            # Reusable UI components
│   ├── upload/        # File upload components
│   ├── processing/    # Processing status components
│   ├── pwa/           # PWA-specific components
│   └── tryon/         # Try-on interface components
├── lib/               # Utility libraries
├── services/          # Business logic services
├── types/             # TypeScript type definitions
├── hooks/             # Custom React hooks
├── stores/            # Zustand stores
├── middleware/        # API middleware
├── prisma/           # Database schema
└── tests/            # Test files
```

## API Structure
- File upload: `/api/upload/*`
- Processing: `/api/vton/*`, `/api/preprocessing/*`
- Jobs/Tasks: `/api/jobs/*`, `/api/tasks/*`
- Queue management: `/api/queue/*`
- Health checks: `/api/health`
- Content moderation: `/api/moderate`
- Statistics: `/api/stats`