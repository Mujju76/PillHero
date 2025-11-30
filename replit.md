# PillHero - Gamified Medication Adherence App

## Overview

PillHero is a gamified medication tracking application designed to improve medication adherence through engaging game mechanics. Users can track their medications, earn points and badges for consistency, maintain streaks, and level up as they stay on track with their medication schedules. The application combines health management with motivational elements to encourage better health outcomes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Core Libraries**
- React with TypeScript for type-safe component development
- Vite for fast development and optimized production builds
- Wouter for lightweight client-side routing
- TanStack React Query for server state management and caching

**UI Component System**
- Radix UI primitives for accessible, unstyled component foundations
- shadcn/ui component library (New York style variant) for pre-built, customizable components
- Tailwind CSS with custom design tokens for styling
- Framer Motion for animations and transitions
- Custom theme with soft, medical-friendly color palette (vibrant blue-purple primary, soft teal secondary, energetic gold accent)

**State Management**
- React Context (AppProvider) for global user state
- LocalStorage persistence for user authentication state
- React Query for server-synchronized state (medications, logs)

**Key Frontend Features**
- Gamification stats display (streaks, points, levels, badges)
- Medication card components with category icons and color coding
- Browser-based notification system for medication reminders
- Form handling with React Hook Form and Zod validation
- Responsive design with mobile-first approach

### Backend Architecture

**Server Framework**
- Express.js for RESTful API endpoints
- HTTP server for serving both API and static files
- Development mode uses Vite middleware for HMR
- Production mode serves pre-built static assets

**API Design**
- RESTful endpoints under `/api` prefix
- User management: POST /api/users, GET /api/users/:id, PATCH /api/users/:id
- Medication management: GET/POST /api/medications, PATCH/DELETE /api/medications/:id
- Medication logging: POST /api/medication-logs, GET /api/medication-logs
- JSON request/response format with error handling

**Business Logic**
- Storage abstraction layer (IStorage interface) for database operations
- Automatic point and streak calculation when medications are logged
- User leveling system (100 points per level)
- Badge awarding system for achievements

### Data Architecture

**ORM & Database**
- Drizzle ORM for type-safe database queries
- PostgreSQL as primary database (Neon serverless)
- Schema-first approach with TypeScript types generated from Drizzle schema

**Database Schema**
- **Users**: id, name, email, level, points, streak, badges (JSONB), timestamps
- **Medications**: id, userId (FK), name, dosage, time, frequency, times (JSONB), category, color, start/end dates, notes, active status
- **Medication Logs**: id, userId (FK), medicationId (FK), date, time, timestamps

**Data Validation**
- Zod schemas generated from Drizzle schema using drizzle-zod
- Shared validation between client and server via shared/ directory
- Type safety across full stack using TypeScript

### Build & Deployment

**Development**
- Separate dev servers for client (Vite on port 5000) and server (tsx watch mode)
- Vite middleware integration for HMR in development
- Source maps for debugging

**Production Build**
- esbuild bundles server code with allowlisted dependencies to reduce cold starts
- Vite builds optimized client bundle
- Static file serving from dist/public
- Single compiled server file (dist/index.cjs)

**Code Organization**
- Monorepo structure: client/, server/, shared/, db/
- Path aliases: @/ for client, @shared/ for shared code, @assets/ for assets
- TypeScript with strict mode and module resolution bundler

## External Dependencies

### Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting (via @neondatabase/serverless)
- **WebSocket**: Connection management for Neon serverless (ws package)

### Frontend Libraries
- **Radix UI**: Comprehensive set of accessible UI primitives (@radix-ui/react-*)
- **TanStack React Query**: Server state management and caching
- **Framer Motion**: Animation library for smooth transitions
- **date-fns**: Date manipulation and formatting
- **Lucide React**: Icon library

### Development Tools
- **Drizzle Kit**: Database migrations and schema management
- **Replit Plugins**: Development environment integrations (vite-plugin-cartographer, vite-plugin-dev-banner, vite-plugin-runtime-error-modal)
- **TypeScript**: Type checking and code intelligence
- **ESBuild**: Fast JavaScript bundler for server code

### Build & Bundling
- **Vite**: Frontend build tool and dev server
- **Tailwind CSS**: Utility-first CSS framework
- **PostCSS**: CSS processing with Autoprefixer

### Validation & Forms
- **Zod**: Schema validation library
- **React Hook Form**: Form state management (@hookform/resolvers for Zod integration)

### Asset Management
- Custom Vite plugin (vite-plugin-meta-images) for OpenGraph image meta tag updates
- Static assets served from client/public/
- Generated images in attached_assets/generated_images/