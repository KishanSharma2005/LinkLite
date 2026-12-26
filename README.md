# LinkLite

**Shorten Links. Share Smarter.**

LinkLite is a beginner-friendly, full-stack URL Shortener web application built with **React**, **Vite**, **Tailwind CSS**, **FastAPI**, **SQLAlchemy**, and **SQLite**. It turns long web addresses into clean, shareable short links with optional custom aliases, real-time click analytics, search, sorting, and light/dark theme support — all backed by a real SQLite database with zero mock data.

---

## Features

- **Fast URL Shortening** — Generates unique 7-character (fallback 8-character) alphanumeric short codes using Python's `secrets` module.
- **Custom Short Links** — Supports optional 3–40 character custom aliases (letters, numbers, and hyphens only; no leading/trailing hyphens; reserved words blocked).
- **Privacy-First Click Analytics** — Logs anonymized click events (timestamp, referrer, user agent) in SQLite and never stores visitor IP addresses.
- **Real-Time Dashboard** — Live stats (Total Links, Total Clicks, Active Links, Average Clicks), 14-day click activity chart, recent links, and popular links.
- **Full Link Management** — Search, sort by date or clicks (ascending/descending), copy short URLs, open originals, view URL-specific analytics, and delete with optional confirmation.
- **HTTP 302 Redirects** — Instant redirects that atomically increment `click_count` and log click analytics.
- **Basic Rate Limiting** — In-memory sliding-window rate limiter on `POST /api/shorten` (20 requests/minute per client).
- **Light / Dark Theme** — Toggleable in Settings and persisted in `localStorage`.

---

## Architecture Overview

```text
Browser (React + Vite + Tailwind CSS)
        │
        │  Axios REST API calls (VITE_API_BASE_URL)
        ▼
FastAPI Backend (Uvicorn)
   ├── Validation (Pydantic)
   ├── Rate Limiting (in-memory, 20 req/min on /api/shorten)
   ├── CORS Middleware (CORS_ORIGINS)
   └── SQLAlchemy ORM (parameterized queries)
        │
        ▼
SQLite Database (backend/linklite.db)
   ├── urls             (shortened link metadata + click_count)
   └── click_analytics  (FK -> urls.id, cascade delete, NO IP stored)
```

---

## Project Structure

```text
LinkLite/
├── backend/
│   ├── main.py              # FastAPI app, routes, CORS, rate limiter, error handlers
│   ├── database.py          # SQLite engine, PRAGMA foreign_keys=ON, session factory
│   ├── models.py            # SQLAlchemy models (urls, click_analytics)
│   ├── schemas.py           # Pydantic request/response schemas & URL/alias validation
│   ├── crud.py              # Database operations & analytics aggregations
│   ├── requirements.txt     # Python dependencies
│   ├── .env.example         # Backend environment variable template
│   └── .env                 # Local backend config (gitignored)
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env.example         # Frontend environment variable template
│   ├── .env                 # Local frontend config (gitignored)
│   └── src/
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── Footer.jsx
│       │   ├── ShortenerForm.jsx
│       │   ├── DashboardLayout.jsx
│       │   └── Toast.jsx
│       ├── pages/
│       │   ├── LandingPage.jsx
│       │   ├── OverviewPage.jsx
│       │   ├── MyLinksPage.jsx
│       │   ├── AnalyticsPage.jsx
│       │   └── SettingsPage.jsx
│       ├── services/
│       │   └── api.js       # Axios client and API helper functions
│       ├── App.jsx          # Router & persisted theme/delete-confirm context
│       ├── main.jsx
│       └── index.css
├── README.md
└── .gitignore
```

---

## Prerequisites (Windows)

- **Python 3.10+** (with `pip` and `venv`) — verify with `python --version`
- **Node.js 18+ (LTS)** (includes `npm`) — verify with `node --version` and `npm --version`

---

## Setup & Run Instructions (Windows PowerShell)

Open two PowerShell terminals: one for the **backend** and one for the **frontend**.

### 1. Backend Setup (Terminal 1)

```powershell
cd LinkLite\backend

# Copy environment file (skip if .env already exists)
Copy-Item .env.example .env

# Create and activate a Python virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# If PowerShell blocks script activation, run once for your current session:
# Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process

# Install Python dependencies
pip install -r requirements.txt

# Start the FastAPI backend server
uvicorn main:app --reload
```

- Backend API: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`
- The SQLite database file (`backend/linklite.db`) is created automatically on startup.

### 2. Frontend Setup (Terminal 2)

```powershell
cd LinkLite\frontend

# Copy environment file (skip if .env already exists)
Copy-Item .env.example .env

# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
```

- Frontend App: `http://localhost:5173`

### 3. Production Build Check (Frontend)

```powershell
cd LinkLite\frontend
npm run build
```

---

## Environment Variables

### `backend/.env`

| Variable | Default | Description |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:8000` | Public base URL used to construct returned `short_url` values. |
| `DATABASE_URL` | `sqlite:///./linklite.db` | SQLite database connection string (relative paths resolve inside `backend/`). |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated list of allowed frontend origins. |

### `frontend/.env`

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Base URL of the FastAPI backend consumed by Axios. |

---

## REST API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns API and database health status. |
| `POST` | `/api/shorten` | Shortens a valid `http://` or `https://` URL with an optional `custom_alias`. Rate limited to 20 req/min per client. Returns `201 Created`, `409 Conflict` for duplicate alias, `422` for validation errors, or `429` when rate limited. |
| `GET` | `/api/urls` | Lists shortened URLs. Query params: `search`, `sort_by=created_at\|clicks`, `order=asc\|desc`. |
| `GET` | `/api/urls/{id}` | Returns details for a single URL (`404` if not found). |
| `DELETE` | `/api/urls/{id}` | Deletes a URL and cascade-deletes its click analytics (`404` if not found). |
| `GET` | `/api/analytics/overview` | Returns `total_links`, `total_clicks`, `active_links`, `average_clicks`, `most_popular_url`, `recent_urls`, `popular_urls`, and `daily_clicks` (last 14 UTC days). |
| `GET` | `/api/analytics/{id}` | Returns URL metadata, 14-day `daily_clicks`, and latest 20 `recent_clicks`. |
| `GET` | `/api/analytics/{id}/clicks` | Returns full click history for the specified URL. |
| `GET` | `/{short_code}` | Issues an **HTTP 302** redirect to `original_url`, increments `click_count`, and logs an anonymized `ClickAnalytics` event (`404` if missing or inactive). |

### Example Request (`POST /api/shorten`)

```json
{
  "original_url": "https://fastapi.tiangolo.com/tutorial/",
  "custom_alias": "fastapi-docs"
}
```

### Example Response (`201 Created`)

```json
{
  "id": 1,
  "original_url": "https://fastapi.tiangolo.com/tutorial/",
  "short_code": "fastapi-docs",
  "short_url": "http://localhost:8000/fastapi-docs",
  "created_at": "2026-12-27T01:30:00Z",
  "click_count": 0,
  "is_active": true
}
```

### Validation Rules

- **URLs**: Must be non-empty, ≤ 2048 characters, no spaces/control characters, `http://` or `https://` scheme, and valid hostname/domain.
- **Custom Aliases**: Optional; 3–40 characters; letters, numbers, and hyphens only; cannot start or end with `-`.
- **Reserved Words Blocked**: `api`, `docs`, `redoc`, `openapi`, `dashboard`, `settings`, `analytics`, `my-links`.

---

## Screenshots

> *Add screenshots of your running application here.*

- **Landing Page (Hero & Shortener Form)** — _placeholder_
- **Dashboard Overview (Stats, Quick Shorten & 14-Day Chart)** — _placeholder_
- **My Links (Search, Sort, Pagination & Actions)** — _placeholder_
- **Analytics (Aggregate & URL-Specific Charts + Click History)** — _placeholder_
- **Settings (Dark Mode & Delete Confirmation Toggle)** — _placeholder_

---

## Troubleshooting

- **CORS error in browser**: Ensure `CORS_ORIGINS` in `backend/.env` matches the exact URL shown by Vite (for example, `http://localhost:5173`). Restart `uvicorn` after editing `.env`.
- **PowerShell activation script blocked**: Run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process` before `.\venv\Scripts\Activate.ps1`.
- **Backend unreachable from frontend**: Confirm `uvicorn main:app --reload` is running on port `8000` and matches `VITE_API_BASE_URL` in `frontend/.env`.

---

## Future Improvements

- Link expiration dates and click limits
- Toggle active/inactive status from the UI (soft-disable links)
- QR code generation and download for each short URL
- CSV/JSON export for link lists and click analytics
- User accounts and authentication (JWT / OAuth) for multi-user deployments
- PostgreSQL support and Redis-backed distributed rate limiting for production scale
