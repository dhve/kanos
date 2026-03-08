# PriceWise AI - AI-Powered Pricing Consultant

## Overview
An AI-powered pricing optimization tool for small businesses. Users paste a product URL or name, optionally upload internal business data, and receive a comprehensive pricing recommendation report within minutes.

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **AI**: MiniMax M2.5 via Compute Community endpoint (primary analysis), Replit AI Integrations OpenAI (vision fallback for image uploads)
- **Charts**: Recharts for profit simulation and competitor comparison
- **File Upload**: Multer for handling multi-file uploads

## Key Features
- Minimal input: just a product URL or name
- Optional internal data upload (Excel, CSV, PDF, Word, PowerPoint, images)
- AI-powered competitor discovery and market analysis
- Profit simulation with optimal price calculation
- Comprehensive one-page pricing report
- Analysis history with previous reports

## Project Structure
```
client/src/
  pages/home.tsx          - Main single-page app
  components/
    analysis-form.tsx     - Product input + file upload form
    analysis-progress.tsx - Real-time analysis progress indicator
    analysis-report.tsx   - Full pricing report with charts
    analysis-history.tsx  - Sidebar list of past analyses
server/
  index.ts               - Express server setup
  routes.ts              - API routes + AI analysis logic
  storage.ts             - Database CRUD operations
  openai.ts              - OpenAI client setup
  db.ts                  - Database connection
  seed.ts                - Sample data seeding
shared/
  schema.ts              - Drizzle schema + TypeScript types
```

## Data Model
- `analyses` table: stores product input, analysis results (competitors, demand signals, price simulation, optimal price, recommendations), and status

## API Endpoints
- `GET /api/analyses` - List all analyses
- `GET /api/analyses/:id` - Get single analysis
- `POST /api/analyses` - Create new analysis (multipart form data)
- `DELETE /api/analyses/:id` - Delete analysis
- `GET /api/analyses/:id/stream` - SSE stream for analysis progress

## Environment
- DATABASE_URL: PostgreSQL connection
- COMPUTE_COMMUNITY_API_KEY: API key for MiniMax M2.5 model on Compute Community
- COMPUTE_COMMUNITY_BASE_URL: Endpoint URL (https://computecommunity.com/sundai-server/v1)
- AI_INTEGRATIONS_OPENAI_API_KEY / AI_INTEGRATIONS_OPENAI_BASE_URL: Replit AI Integrations (used for vision/image tasks)
- SESSION_SECRET: Session management
