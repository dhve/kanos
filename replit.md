# Kanos - AI Pricing Consultant

## Overview
An AI-powered pricing optimization tool for small businesses. Users paste a product URL or name, optionally upload internal business data, and receive a comprehensive pricing recommendation report within minutes. Supports both **online/e-commerce** and **in-person/local** businesses with location-aware competitor analysis. Includes Shopify integration for direct price updates and scheduled monitoring for continuous autonomous re-analysis.

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Google OAuth 2.0 via Passport.js with express-session (connect-pg-simple for session store)
- **AI**: Replit AI Integrations (`gpt-5.2` via `replicAI` client) for all text analysis, image vision, market research, and local competitor analysis
- **Charts**: Recharts for profit simulation and competitor comparison
- **File Upload**: Multer for handling multi-file uploads
- **Shopify**: Direct integration with Shopify Admin REST API (2024-01) for real price updates
- **Scheduler**: Background interval-based scheduler for recurring analyses
- **Web Research**: Multi-step autonomous AI pipeline with URL page fetching and deep market/local research

## Key Features
- Minimal input: just a product URL, name, or business description
- **Current price input**: User provides their current price (required) or marks as "new product" for launch pricing
- **Business type selection**: Online (e-commerce) or In-Person (local/physical business)
- **Location-aware analysis**: For in-person businesses, enter a city/neighborhood and get nearby competitor data with real addresses, distances, ratings, review counts
- Multi-step autonomous AI research pipeline (page fetching, market research, local research, final analysis)
- **Pricing framework engine**: AI selects between Value-Based, Competitive, Cost-Plus, or Psychological pricing with explicit rationale
- **Competitor reviews**: Ratings and review counts gathered for all competitors (Google, Yelp, Amazon)
- Optional internal data upload (Excel, CSV, PDF, Word, PowerPoint, images)
- AI-powered competitor discovery and market analysis
- Customer persona generation
- Profit simulation with optimal price calculation
- Comprehensive one-page pricing report
- Analysis history with previous reports
- **Scheduled monitoring**: Set products to be re-analyzed daily, weekly, or monthly
- **Shopify integration**: Connect your store, pick a product, and push the recommended price directly

## Project Structure
```
client/src/
  pages/home.tsx              - Main single-page app
  components/
    analysis-form.tsx         - Product input with business type, location, run-once/monitor toggle
    analysis-progress.tsx     - Real-time analysis progress (shows web research + local research steps)
    analysis-report.tsx       - Full pricing report with charts, local competitors, Shopify price push
    analysis-history.tsx      - Sidebar list of past analyses
    schedule-list.tsx         - Active monitors list with pause/resume/delete
    shopify-connect.tsx       - Shopify store connection panel (token-based)
server/
  index.ts                   - Express server setup
  routes.ts                  - API routes + AI analysis logic + Shopify + schedule endpoints
  storage.ts                 - Database CRUD operations
  scheduler.ts               - Background scheduler for recurring analyses
  web-research.ts            - Autonomous web research: URL fetching, deep market research, local competitor research
  openai.ts                  - OpenAI client setup
  shopify.ts                 - Shopify Admin API helpers (test connection, list products, update price)
  db.ts                      - Database connection
  seed.ts                    - Sample data seeding
shared/
  schema.ts                  - Drizzle schema + TypeScript types
```

## Data Model
- `users` table: Google OAuth users (googleId, email, name, picture)
- `analyses` table: stores product input, business type, business location, analysis results (competitors, local competitors, demand signals, price simulation, customer persona, optimal price, recommendations, web research summary), status, and userId (owner)
- `scheduled_analyses` table: stores scheduled monitoring jobs (product input, frequency, next run time, enabled/disabled, last analysis id, userId)
- `shopify_settings` table: stores Shopify store credentials (store name, access token, shop domain)

## API Endpoints
### Auth
- `GET /api/auth/google` - Initiate Google OAuth flow
- `GET /api/auth/google/callback` - Google OAuth callback
- `GET /api/auth/me` - Get current authenticated user (returns 401 if not logged in)
- `POST /api/auth/logout` - Log out

### Data (all require authentication)
- `GET /api/analyses` - List user's analyses
- `GET /api/analyses/:id` - Get single analysis
- `POST /api/analyses` - Create new analysis (multipart form data with businessType, businessLocation, currentPrice or isNewProduct=true)
- `DELETE /api/analyses/:id` - Delete analysis
- `GET /api/analyses/:id/stream` - SSE stream for analysis progress
- `GET /api/schedules` - List all scheduled monitors
- `POST /api/schedules` - Create a new scheduled monitor (productInput + frequency)
- `PATCH /api/schedules/:id` - Toggle enabled/disabled (requires `{ enabled: boolean }`)
- `DELETE /api/schedules/:id` - Delete a scheduled monitor
- `GET /api/shopify/status` - Check if Shopify is connected
- `POST /api/shopify/connect` - Connect Shopify store (store name + access token)
- `DELETE /api/shopify/disconnect` - Disconnect Shopify store
- `GET /api/shopify/products` - List Shopify products (optional ?search= query)
- `POST /api/shopify/update-price` - Update a product variant's price on Shopify

## Analysis Pipeline (Multi-step)
1. **Extract internal data** (if files uploaded) — uses vision AI for images, text extraction for docs
2. **Deep market research** — if URL, fetches actual page content; uses AI to research real competitors, pricing, market data
3. **Local competitor research** (if in-person with location) — AI researches nearby businesses with addresses, distances, ratings
4. **Final analysis** — comprehensive AI prompt combining all gathered data to produce structured pricing report

## Environment
- DATABASE_URL: PostgreSQL connection
- SESSION_SECRET: Session management
- GOOGLE_OAUTH_CLIENT_ID: Google OAuth client ID
- GOOGLE_OAUTH_CLIENT_SECRET: Google OAuth client secret
- AI Integrations: Replit-managed OpenAI-compatible endpoint (gpt-5.2)
- SHOPIFY_API_KEY: Shopify app API key
- SHOPIFY_API_SECRET: Shopify app API secret

## Notes
- `apiRequest(method, url, data)` — note parameter order
- Do NOT use `temperature` with gpt-5+ models
- Schema changes require `npm run db:push`
- The scheduler runs every 60 seconds checking for due scheduled analyses
- Analysis pipeline makes 2-3 AI calls for online, 3-4 for in-person businesses
