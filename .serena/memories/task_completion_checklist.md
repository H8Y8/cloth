# Task Completion Checklist

## Required Steps After Completing Any Task

### 1. Code Quality Checks (MANDATORY)
```bash
npm run lint             # Check for linting issues
npm run lint:fix         # Auto-fix linting issues
npm run type-check       # Verify TypeScript types
```

### 2. Testing (MANDATORY)
```bash
npm test                 # Run all tests
npm run test:coverage    # Check test coverage if needed
```

### 3. Build Verification (For significant changes)
```bash
npm run build            # Ensure production build works
```

### 4. Database Operations (If schema changes made)
```bash
npm run db:push          # Apply Prisma schema changes
npm run db:generate      # Regenerate Prisma client if needed
```

### 5. Manual Testing (For UI/UX changes)
- Test on different screen sizes
- Verify touch interactions work properly
- Check iOS Safari compatibility
- Test PWA functionality if applicable

### 6. Performance Checks (For optimization tasks)
- Memory usage monitoring
- Image loading performance
- Touch response times
- Network request efficiency

## Quality Standards to Verify
- **Visual Quality**: LPIPS ≤ 0.30, SSIM ≥ 0.70
- **Face Consistency**: ArcFace similarity ≥ 0.45  
- **Processing Time**: ≤ 8s first result, ≤ 3s edits
- **Cost**: ≤ $0.20 per complete session
- **Mobile Performance**: Smooth 60fps interactions

## Pre-commit Checklist
- [ ] All linting issues resolved
- [ ] TypeScript compilation successful
- [ ] All tests passing
- [ ] Manual testing completed
- [ ] Performance benchmarks met (if applicable)
- [ ] Security considerations addressed
- [ ] Documentation updated (if needed)