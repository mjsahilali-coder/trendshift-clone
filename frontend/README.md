# Trendshift Clone

A full-stack recreation of [Trendshift.io](https://trendshift.io): a React + Vite frontend backed by a Laravel REST API and MySQL, serving live GitHub repository trend data, topics, developers, mentions, Signal posts, charts, and repository detail insights.

The frontend and backend are independent applications. Run the Laravel API on port `8000` and the Vite dev server on port `5173`.

The project root contains only two folders: `frontend/` and `backend/`. This README lives at `frontend/README.md`. Commands below are run from the project root (the parent folder of both applications) unless noted otherwise.

## Folder Structure

```text
project-root/
├── frontend/
│   ├── README.md            # project documentation
│   ├── .env.example
│   ├── .gitignore
│   ├── .vscode/             # recommended editor extensions
│   ├── src/
│   │   ├── components/      # shell, cards, charts, modals, filters, auth
│   │   ├── pages/           # route-level page components
│   │   ├── services/        # HTTP client + Laravel API calls (api.ts, http.ts, github.ts)
│   │   ├── lib/             # hooks, formatting, avatar helpers
│   │   ├── types/           # shared TypeScript types
│   │   ├── App.tsx          # React Router routes
│   │   └── main.tsx
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   └── tsconfig.json
│
└── backend/
    ├── app/
    │   ├── Http/Controllers/Api/
    │   ├── Models/
    │   └── Services/TrendshiftService.php
    ├── routes/api.php
    ├── database/migrations/
    ├── config/cors.php
    ├── .env.example
    └── composer.json
```

## Tech Stack

- **Frontend:** React 19, Vite 7, TypeScript, React Router 7, Tailwind CSS 4, lucide-react
- **Backend:** Laravel 13, PHP 8.3+, REST/JSON API
- **Database:** MySQL / MariaDB
- **External data:** GitHub REST API, plus public Trendshift/Hacker News/star-history data sources with MySQL-backed caching

## Prerequisites

- Node.js 20+ and npm
- PHP 8.3+ with required Laravel extensions (`pdo_mysql`, `curl`, `mbstring`, `openssl`, `xml`, `zip`)
- Composer 2
- MySQL or MariaDB running locally
- Optional: a GitHub personal access token to raise GitHub API rate limits

## 1. Run the Backend (Laravel API)

Make sure MySQL is running, then create an empty database named `trendshift` (for example in phpMyAdmin or with `CREATE DATABASE trendshift;`).

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --force
php artisan serve --host=127.0.0.1 --port=8000
```

The API is now available at `http://127.0.0.1:8000/api`.

On Windows with XAMPP, if `php`/`composer` are not on your PATH, use the full executable paths, for example:

```powershell
C:\xampp\php\php.exe artisan key:generate
C:\xampp\php\php.exe artisan migrate --force
C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000
```

Verify connectivity:

```bash
curl http://127.0.0.1:8000/api/health
```

The health response reports the database connection and table counts.

### Backend Environment Variables

Configure these in `backend/.env` (copy from `backend/.env.example`):

| Variable | Description | Default |
| --- | --- | --- |
| `APP_URL` | Public URL of the Laravel app | `http://localhost:8000` |
| `DB_CONNECTION` | Database driver | `mysql` |
| `DB_HOST` | MySQL host | `127.0.0.1` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_DATABASE` | Database name | `trendshift` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | empty |
| `FRONTEND_URLS` | Comma-separated allowed frontend origins for CORS | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` |
| `GITHUB_TOKEN` | Optional GitHub token for higher rate limits | empty |
| `CACHE_STORE` | Laravel cache store used by API cache | `database` |

## 2. Run the Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://127.0.0.1:5173` (or `http://localhost:5173`).

### Frontend Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the Laravel API | `http://localhost:8000/api` |

If the backend runs on a different host or port, update `VITE_API_BASE_URL` and restart Vite.

### Production Build

```bash
cd frontend
npm run typecheck
npm run build
npm run preview
```

`npm run build` runs the TypeScript check and outputs the production bundle to `frontend/dist`.

## REST API Endpoints

All endpoints return JSON with CORS headers configured in `backend/config/cors.php`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API status and MySQL connectivity/counts |
| `GET` | `/api/trending?tier=daily` | Trending feed; supports `weekly`, `monthly`, `yearly`, `language`, `topic`, `period`, `fresh=1` |
| `GET` | `/api/topics` | Topic directory |
| `GET` | `/api/topics/{slug}` | Topic metadata and trending repositories |
| `GET` | `/api/repositories/{id}` | Repository detail, stats, charts, mentions, similar repos |
| `GET` | `/api/repositories/{id}/mentions?cursor=...` | Paginated repository mentions |
| `GET` | `/api/search?q=...` | Repository search |
| `POST` | `/api/submit` | Submit a repository (`{ "repo": "owner/name" }`); validates and looks up GitHub data |
| `GET` | `/api/signal-posts` | Signal posts list |
| `GET` | `/api/signal-posts/{slug}` | Signal post detail |
| `GET` | `/api/live-mentions` | Live mentions and cards |
| `GET` | `/api/live-mention-cards` | Mention cards |
| `GET` | `/api/developers` | Trending developers |
| `GET` | `/api/developers/{id}` | Developer detail and repositories |
| `GET` | `/api/github-trending-repositories` | GitHub trending history |
| `GET` | `/api/stats/languages` | Monthly/yearly stars and forks by language |

Validation errors return `422` with an `error` message and `errors` object. Repository submissions return `201` with `{ "repo": ... }`.

## Database

Migrations create:

- `repositories` — cached repository records
- `submitted_repositories` — user-submitted repositories
- `api_cache_entries` — MySQL-backed API response cache

Run `php artisan migrate --force` from `backend/` after configuring MySQL.

## Features Preserved

- Daily, weekly, monthly, and yearly trending feeds with language, star count, year, and custom star filters
- Repository detail modal (~90% viewport) and standalone `/repositories/:id` pages with charts, activity tables, mentions, similar repositories, likes and bookmarks
- Topics directory and topic detail pages
- GitHub trending history, live mentions, trending developers, developer detail pages
- Signal posts list/detail, insights, fragmentation index, stats/language charts
- Search modal, submit repository flow, theme toggle, responsive navigation, and persisted likes/bookmarks/submissions/auth state
- Sign-in page with email and Google demo flows

## CORS and Independent Execution

- CORS for `api/*` is handled by Laravel using the origins in `FRONTEND_URLS`. If you run the frontend on another origin, add it to `FRONTEND_URLS` in `backend/.env` and clear config cache if needed (`php artisan config:clear`).
- Start and stop each application independently; the frontend only depends on the API base URL configured in `VITE_API_BASE_URL`.
- Live external data sources may take several seconds on a cold cache. Responses are cached in MySQL to keep subsequent requests fast.
