# Shopwell — Omnichannel Price Comparison & Price Intelligence Platform

Shopwell is an India-first product discovery, cross-retailer price comparison, and price intelligence platform. It helps buyers make informed purchasing decisions by neutrally comparing prices across major Indian online marketplaces, branded retail chains, and independent local shops alongside historical price trends and Buy Now / Wait guidance.

---

## Key Capabilities

- **Neutral Omnichannel Comparison:** Compare identical products across online marketplaces (Amazon.in, Flipkart, Myntra, Meesho Mall, Tata CLiQ, Croma Online, Reliance Digital, Vijay Sales) and nearby physical stores—ranked strictly by total landed price, availability, or distance with no sponsored placements.
- **Hyperlocal Store Discovery (`/stores`):** Switch between Indian metro hubs (Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune, Chennai) or enter a 6-digit PIN code to inspect nearby retail chains and independent local shops.
- **Price History & 30-Day Forecasts (`/products/:slug`):** Interactive Recharts visualizations with `30D`, `90D`, `6M`, and `1Y` historical series, nearby vs. online lows, a 30-day projected forecast band, and transparent **Buy Now / Wait / Fair Price** rationale.
- **Product Discovery (`/search`):** URL-synchronized search with category pills, availability channel toggles, budget filters, timing signals, brand filters, and neutral sorting.
- **Watchlist & Target Price Alerts (`/watchlist`):** Track saved products with price delta since saving and configurable target price thresholds (stored locally via Zustand in Phase 1).
- **Side-by-Side Comparison (`/compare`):** Compare up to 3 product models across lowest online/nearby prices, savings vs. MRP, 90-day averages, 1-year lows, and specifications.

> **Current Data Mode:** The frontend currently runs in demonstration mode (`VITE_USE_MOCK_API=true`) using structured Indian mock catalog data, store inventories, and forecast curves without scraping external retailers.

---

## Tech Stack

### Frontend (`frontend/`)
- **Core:** React 19, TypeScript, Vite 8
- **Routing & Data:** React Router v7, TanStack Query, Zod
- **State:** Zustand (persisted watchlist, compare tray, and active location)
- **Styling & UI:** Tailwind CSS v4, Radix UI primitives, Lucide React
- **Charts:** Recharts
- **Tooling & Tests:** Oxlint, Vitest, Testing Library

### Backend & Database (`backend/` & `compose.yaml`)
- **API Framework:** FastAPI, Uvicorn, Pydantic v2
- **ORM & Driver:** SQLAlchemy 2, Psycopg 3 (`psycopg-binary`), `python-dotenv`
- **Database:** PostgreSQL 19 (Docker Compose)

---

## Project Structure

```text
Shopwell/
├── compose.yaml                     # PostgreSQL 19 Docker service (host port 5434)
├── .gitignore
├── Readme.md
├── backend/                         # FastAPI + PostgreSQL foundation
│   ├── requirements.txt
│   └── app/
│       ├── main.py                  # FastAPI app (/ and /db-health endpoints)
│       └── database/
│           └── connection.py        # SQLAlchemy engine & SessionLocal setup
└── frontend/                        # React + TypeScript + Vite SPA
    ├── .env.example                 # VITE_USE_MOCK_API & VITE_API_BASE_URL
    ├── public/
    │   ├── placeholders/            # Category fallback SVGs
    │   └── products/                # Studio product images
    └── src/
        ├── App.tsx                  # Route definitions & QueryClientProvider
        ├── components/
        │   ├── common/              # LocationPill, LocationPickerModal, ProductImage, VerdictBadge, PageHeader
        │   └── ui/                  # Reusable UI primitives (Button, Badge, Card, Dialog, Tabs, Input, Skeleton)
        ├── features/
        │   ├── comparison/          # OnlineComparisonTable, NearbyStoresComparison
        │   ├── intelligence/        # BuyWaitVerdictCard, PriceHistoryChart
        │   └── products/            # ProductCard
        ├── hooks/                   # TanStack Query hooks
        ├── layouts/                 # MainLayout (navbar, compare bar, footer)
        ├── mocks/                   # Structured Indian catalog, stores & price series
        ├── pages/                   # Home, SearchResults, ProductDetail, NearbyStores, Watchlist, Compare
        ├── schemas/                 # Zod validation schemas
        ├── services/api/            # ShopwellApiClient interface, mockClient & httpClient
        ├── stores/                  # Zustand stores (location, watchlist, compare)
        ├── types/                   # Shared TypeScript domain interfaces
        └── utils/                   # INR currency, discount & date formatting
```

---

## Getting Started

### Prerequisites
- **Node.js** (v22+) and **npm**
- **Python** (3.13+)
- **Docker** (for the local PostgreSQL container)

### 1. Run the Frontend (Demo Mode)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

To configure environment variables explicitly, copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_USE_MOCK_API=true
VITE_API_BASE_URL=http://localhost:8000
```

#### Frontend Scripts
```powershell
npm run dev      # Start local dev server at http://localhost:5173/
npm run lint     # Run Oxlint across frontend/src
npm test       # Run Vitest unit tests
```

### 2. Start PostgreSQL & Run the Backend Starter

From the repository root (`Shopwell/`), start the PostgreSQL 19 container (mapped to `localhost:5434`):

```powershell
docker compose up -d
```

Then configure `backend/.env` with your `DATABASE_URL`:

```env
DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5434/shopwell
```

Install dependencies and launch the FastAPI server:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Available backend endpoints right now:
- `GET http://localhost:8000/` — API welcome response
- `GET http://localhost:8000/db-health` — Verifies PostgreSQL connectivity (`SELECT 1`)
- `GET http://localhost:8000/docs` — Interactive OpenAPI documentation

---

## Development Roadmap

- **Phase 1 (Complete):** Frontend design system, omnichannel product discovery, online & nearby store comparison, historical/forecast price charts, watchlist, and side-by-side comparison backed by `mockClient`.
- **Phase 2 (In Progress):** FastAPI REST endpoints (`/api/v1/products`, `/api/v1/stores/nearby`, `/api/v1/watchlist`), PostgreSQL schema & migrations, and live integration by switching `VITE_USE_MOCK_API=false` to activate `httpClient`.
