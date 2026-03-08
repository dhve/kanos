# PriceWise AI - AI-Powered Pricing Consultant

## Overview
An AI-powered pricing optimization tool for small businesses. Users paste a product URL or name, optionally upload internal business data, and receive a comprehensive pricing recommendation report within minutes. Includes Shopify integration for direct price updates.

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **AI**: Replit AI Integrations (`gpt-5.2` via `replicAI` client) for all text analysis and image vision
- **Charts**: Recharts for profit simulation and competitor comparison
- **File Upload**: Multer for handling multi-file uploads
- **Shopify**: Direct integration with Shopify Admin REST API (2024-01) for real price updates

## Key Features
- Minimal input: just a product URL or name
- Optional internal data upload (Excel, CSV, PDF, Word, PowerPoint, images)
- AI-powered competitor discovery and market analysis
- Customer persona generation
- Profit simulation with optimal price calculation
- Comprehensive one-page pricing report
- Analysis history with previous reports
- **Shopify integration**: Connect your store, pick a product, and push the recommended price directly

## Project Structure
```
client/src/
  pages/home.tsx              - Main single-page app
  components/
    analysis-form.tsx         - Product input + file upload form
    analysis-progress.tsx     - Real-time analysis progress indicator
    analysis-report.tsx       - Full pricing report with charts + Shopify price push
    analysis-history.tsx      - Sidebar list of past analyses
    shopify-connect.tsx       - Shopify store connection panel
server/
  index.ts                   - Express server setup
  routes.ts                  - API routes + AI analysis logic + Shopify endpoints
  storage.ts                 - Database CRUD operations
  openai.ts                  - OpenAI client setup
  shopify.ts                 - Shopify Admin API helpers (test connection, list products, update price)
  db.ts                      - Database connection
  seed.ts                    - Sample data seeding
shared/
  schema.ts                  - Drizzle schema + TypeScript types
```

## Data Model
- `analyses` table: stores product input, analysis results (competitors, demand signals, price simulation, customer persona, optimal price, recommendations), and status
- `shopify_settings` table: stores Shopify store credentials (store name, access token, shop domain)

## API Endpoints
- `GET /api/analyses` - List all analyses
- `GET /api/analyses/:id` - Get single analysis
- `POST /api/analyses` - Create new analysis (multipart form data)
- `DELETE /api/analyses/:id` - Delete analysis
- `GET /api/analyses/:id/stream` - SSE stream for analysis progress
- `GET /api/shopify/status` - Check if Shopify is connected
- `POST /api/shopify/connect` - Connect Shopify store (store name + access token)
- `DELETE /api/shopify/disconnect` - Disconnect Shopify store
- `GET /api/shopify/products` - List Shopify products (optional ?search= query)
- `POST /api/shopify/update-price` - Update a product variant's price on Shopify

## Environment
- DATABASE_URL: PostgreSQL connection
- SESSION_SECRET: Session management
- AI Integrations: Replit-managed OpenAI-compatible endpoint (gpt-5.2)
- SHOPIFY_API_KEY: Shopify app API key (for OAuth login flow)
- SHOPIFY_API_SECRET: Shopify app API secret (for OAuth login flow)

## Shopify Integration
- **OAuth flow** (preferred): User enters store name → clicks "Log in to Shopify" → redirects to Shopify OAuth → approves scopes → callback saves token. Requires SHOPIFY_API_KEY and SHOPIFY_API_SECRET.
- **Manual token flow** (fallback): User enters store name + access token from a Shopify custom app. Always available.
- OAuth callback URL: `https://{your-domain}/api/shopify/callback` — must be added to your Shopify app's allowed redirect URLs
- Required Shopify API scopes: `read_products`, `write_products`

## Notes
- `apiRequest(method, url, data)` — note parameter order
- Do NOT use `temperature` with gpt-5+ models
- Schema changes require `npm run db:push`
