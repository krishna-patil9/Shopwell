# ShopWell — Online Marketplace Price Comparison, Price Intelligence & AI Shopping Copilot

ShopWell is an India-focused **online marketplace** price comparison, historical price tracking, and AI Shopping Copilot platform. It helps users compare identical products neutrally across Indian online marketplaces (Amazon.in, Flipkart, Myntra, Meesho Mall, Croma Online, Reliance Digital, Tata CLiQ, Vijay Sales), inspect 1-year price history and 30-day trend forecasts, and prepare safe Human-in-the-Loop purchase handoffs.

---

## Core Capabilities

- **Neutral Online Marketplace Comparison:** Compare identical products across major Indian e-commerce portals ranked strictly by total landed price (listing + shipping) with zero paid rankings.
- **Smart Search & URL Lookup (`/search`):** Search by product name, brand, category, or paste a marketplace URL, with filters for category, marketplace, brand, budget, Buy/Wait signal, and in-stock status.
- **Product Detail, Image Gallery & Deal Scanner (`/products/:slug`):** Primary product studio photography + marketplace listing thumbnails stored by URL & metadata in PostgreSQL (`product_images`), Deal Score gauge, 30D/90D/6M/1Y price history charts, and 30-day projected range.
- **AI Shopping Copilot & Safe Order Handoff (`/api/v1/copilot/chat`, `/api/v1/order-intents`):** PostgreSQL-grounded Copilot (with optional Gemini API synthesis via `GEMINI_API_KEY`) that compares budgets, sets watchlist target alerts, and prepares explicit **Human-in-the-Loop (HITL)** checkout handoff drafts (`pending_confirmation` → `confirmed_handoff`) without automating payment or bypassing merchant checkout.
- **Watchlist & Side-by-Side Comparison (`/watchlist`, `/compare`):** Track price deltas against target thresholds (persisted in PostgreSQL `watchlist_items`) and compare up to 3 models side by side.
- **Chrome Extension Companion (`extension/` & `/extension`):** Manifest V3 popup & tab context reader matching active marketplace pages against FastAPI `/api/v1/extension/match`.

> **Data Mode:** Toggle between demonstration mode (`VITE_USE_MOCK_API=true`) and live FastAPI + PostgreSQL (`VITE_USE_MOCK_API=false`) in `frontend/.env`. All catalog offers and ratings follow strict anti-fabrication rules (no synthetic ratings/reviews).

---

## Tech Stack

- **Frontend (`frontend/`):** React 19, TypeScript, Vite 8, React Router v7, TanStack Query, Zustand, Tailwind CSS v4, Radix UI, Recharts, Lucide React, Zod, Vitest, Oxlint
- **Backend (`backend/`):** Python 3.13, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2, Alembic, Psycopg 3, `httpx`, `pytest`
- **Database (`compose.yaml`):** PostgreSQL 19 (`shopwell_db` mapped to `localhost:5434`)
- **AI & Browser Extension:** Grounded tool-pipeline + optional Gemini API (`GEMINI_API_KEY`), Chrome Extension Manifest V3 (`extension/`)

---

## Project Structure

```text
Shopwell/
├── compose.yaml                  # PostgreSQL 19 service + optional fullstack containers
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic/versions/         # Schema migrations (online-only catalog + order_intents)
│   ├── tests/test_api.py         # FastAPI & PostgreSQL integration tests
│   └── app/
│       ├── main.py               # FastAPI app, CORS, static asset mounts (/products, /placeholders)
│       ├── api/v1/routes.py      # /api/v1/categories, products, watchlist, copilot, extension, order-intents
│       ├── database/             # SQLAlchemy connection & idempotent seed script
│       ├── models/catalog.py     # Category, Product, ProductImage, OnlineOffer, PriceHistory, PriceIntelligence, WatchlistItem, OrderIntent
│       ├── schemas/catalog.py    # Pydantic v2 request/response contracts
│       └── services/             # catalog_service, copilot_service, image_acquisition
├── frontend/
│   ├── Dockerfile
│   ├── public/products/          # 12 studio product images + category SVG fallbacks
│   └── src/
│       ├── pages/                # Home, SearchResults, ProductDetail, Watchlist, Compare, Extension
│       ├── features/             # ProductCard, OnlineComparisonTable, PriceHistoryChart, BuyWaitVerdictCard, CopilotDrawer
│       ├── services/api/         # ShopwellApiClient (mockClient & httpClient)
│       ├── stores/               # watchlistStore, compareStore, copilotStore
│       ├── schemas/              # Zod API response validation
│       └── types/                # TypeScript domain contracts
└── extension/                    # Chrome Extension Manifest V3 (manifest.json, popup.html/js/css, content.js)
```

---

## Getting Started (Localhost Development)

### 1. Start PostgreSQL & Migrate Backend

Start Docker Desktop, then start PostgreSQL on `localhost:5434`:

```powershell
docker compose up -d
```

Ensure `backend/.env` is configured:

```env
DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5434/shopwell
# Optional external integrations:
# GEMINI_API_KEY=
# AMAZON_PAAPI_ACCESS_KEY=
# AMAZON_PAAPI_SECRET_KEY=
# FLIPKART_AFFILIATE_ID=
# FLIPKART_AFFILIATE_TOKEN=
```

Apply Alembic migrations, seed PostgreSQL, and launch FastAPI:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
python -m app.database.seed
uvicorn app.main:app --reload
```

### 2. Start Frontend (`http://localhost:5173`)

```powershell
cd frontend
npm install
npm run dev
```

To connect the frontend directly to FastAPI + PostgreSQL, set `VITE_USE_MOCK_API=false` in `frontend/.env`.

### Verification Commands

```powershell
# Frontend (from frontend/)
npx tsc -b
npm run lint
npm test
npm run build

# Backend (from backend/)
pytest -v
```

### 3. Load Chrome Extension
1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select `D:\Shopwell\extension`.
3. Preview extension matching interactively in the web app at `http://localhost:5173/extension`.
