# Suggested Development Commands

## Development Workflow
```bash
# Start development
npm run dev              # Start Next.js dev server
docker-compose up -d     # Start Redis + PostgreSQL services

# Database operations
npm run db:push          # Push schema changes to database
npm run db:seed          # Seed database with test data
npm run db:studio        # Open Prisma Studio GUI
npm run db:migrate       # Create and apply migrations
npm run db:reset         # Reset database (careful!)

# Code Quality (ALWAYS run after making changes)
npm run lint             # Check ESLint issues
npm run lint:fix         # Auto-fix ESLint issues
npm run type-check       # Check TypeScript types

# Testing
npm test                 # Run Jest tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate test coverage report

# Background Workers
npm run worker           # Start task worker (production)
npm run worker:dev       # Start worker with concurrency=2 (dev)

# Production
npm run build            # Build for production
npm run start            # Start production server
```

## Docker Commands
```bash
docker-compose up -d         # Start all services in background
docker-compose down          # Stop all services
docker-compose logs -f       # Follow service logs
docker-compose ps            # Show running services
```

## System Commands (Darwin/macOS)
```bash
# Standard Unix commands work on Darwin
ls -la                   # List files with details
grep -r "pattern" .      # Search for pattern recursively
find . -name "*.ts"      # Find TypeScript files
ps aux | grep node       # Find running Node processes
lsof -ti:3000           # Find process using port 3000
```

## Git Workflow
```bash
git status               # Check working directory status
git add .                # Stage all changes
git commit -m "message"  # Commit with message
git push origin main     # Push to main branch
```