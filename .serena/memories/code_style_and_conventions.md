# Code Style and Conventions

## TypeScript Configuration
- Strict mode enabled
- No explicit any warnings
- Explicit function return types disabled for flexibility
- ES2022 target with ESNext modules
- Path mapping: `@/*` points to project root

## ESLint Configuration
- Extends Next.js core web vitals and TypeScript recommended
- Key rules:
  - `@typescript-eslint/no-unused-vars`: error
  - `@typescript-eslint/no-explicit-any`: warn
  - `prefer-const`: error
  - `no-var`: error

## Prettier Configuration
- No semicolons (`"semi": false`)
- Single quotes (`"singleQuote": true`)
- 2-space indentation (`"tabWidth": 2`)
- 80 character line width
- ES5 trailing commas
- JSX single quotes
- LF line endings

## Naming Conventions
- Files: kebab-case (e.g., `touch-image-upload.tsx`)
- Components: PascalCase (e.g., `TouchImageUpload`)
- Variables/functions: camelCase
- Constants: UPPER_SNAKE_CASE
- Types/Interfaces: PascalCase

## Component Organization
- UI components in `components/ui/`
- Feature-specific components in dedicated folders
- Touch-optimized variants for mobile components
- PWA-specific components in `components/pwa/`

## Import Style
- Use `@/*` path mapping for internal imports
- Group imports: external libraries first, then internal modules
- Use named exports for components and utilities