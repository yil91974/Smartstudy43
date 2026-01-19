# SmartStudy PWA

## Overview

SmartStudy is an AI-powered Progressive Web App (PWA) designed for high school and college students who need a realistic, adaptive study planner. The app helps students manage tasks, track subjects, log grades, and receive AI-assisted task parsing for quick entry. It's built as an iPhone-installable PWA with an iOS-like, minimal design aesthetic. The "AI-powered" aspect uses rule-based OpenAI integration for natural language task parsing, not hype—providing practical utility for converting casual text descriptions into structured task data.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Bundler**: Vite with custom build script
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style variant)
- **Animations**: Framer Motion for iOS-like smooth transitions
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with TypeScript (tsx for development)
- **Framework**: Express 5 with standard middleware for JSON parsing
- **API Pattern**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for validation
- **Build Output**: esbuild bundles server to CommonJS for production deployment

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all table definitions using Drizzle's pgTable
- **Migrations**: Drizzle Kit with `db:push` command for schema synchronization
- **Tables**: users, tasks, subjects, settings, manualGrades

### AI Integration
- **Provider**: OpenAI API (gpt-4o-mini model)
- **Location**: Server-only at `server/ai/openai.ts`
- **Pattern**: JSON-only output with Zod validation and automatic retry on parse failure
- **Use Case**: Natural language task parsing (POST /api/ai/parse-task)

### Shared Code Pattern
- `shared/` directory contains code used by both client and server
- Route definitions with Zod schemas enable type-safe API contracts
- Schema types are exported for use across the codebase

### PWA Configuration
- Service worker at `client/public/sw.js` for offline caching
- Manifest at `client/public/manifest.json` for installability
- Standalone display mode for native app feel on iOS

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connected via `DATABASE_URL` environment variable
- **connect-pg-simple**: Session storage in PostgreSQL

### AI Services
- **OpenAI API**: Required for AI task parsing feature (`OPENAI_API_KEY` environment variable)
- Falls back gracefully if API key is missing—manual task entry still works

### Optional Integrations
- **Canvas LMS**: Optional integration for grade syncing (`CANVAS_CLIENT_ID`, `CANVAS_CLIENT_SECRET`, `CANVAS_REDIRECT_URI`)
- App functions fully with manual grades if Canvas credentials are not configured

### UI Component Libraries
- **Radix UI**: Headless accessible primitives for all interactive components
- **Lucide React**: Icon library
- **date-fns**: Date formatting and manipulation
- **react-day-picker**: Calendar/date picker component
- **embla-carousel-react**: Carousel component
- **vaul**: Drawer component for mobile
- **cmdk**: Command palette component