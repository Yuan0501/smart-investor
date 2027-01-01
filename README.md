# SmartInvest

[![CI](https://github.com/Yuan0501/smart-investor/actions/workflows/ci.yml/badge.svg)](https://github.com/Yuan0501/smart-investor/actions/workflows/ci.yml)

A full-stack stock watchlist app: follow US stocks, see live prices, charts and news, and ask an AI assistant about them.

![Dashboard](assets/screenshots/dashboard.png)

| Stock detail | Watchlist with AI trend analysis |
| --- | --- |
| ![Stock detail](assets/screenshots/stock-detail.png) | ![Watchlist with AI trend analysis](assets/screenshots/watchlist-ai.png) |

## Features

- **Accounts**: register and log in; the API issues JWT access tokens and stores passwords as Argon2 hashes.
- **Watchlist**: search stocks by company name or ticker, then add or remove them.
- **Dashboard**: S&P 500, NASDAQ and Dow Jones at a glance, today's movers in your watchlist, and the latest news for your stocks.
- **Stock detail**: current and after-hours price, a price chart from 1 day to the full history, recent news, and an AI chat about that stock.
- **AI**: a daily market brief for your watchlist, a trend analysis of all the stocks you follow, and multi-turn chat with follow-up questions. Chat sessions are saved per user.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Recharts |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic Settings, Uvicorn |
| Database | PostgreSQL 18, schema migrations with Alembic |
| Cache | Redis 8 (quotes, charts and news; AI rate limit counters) |
| Auth | OAuth2 password flow, JWT (PyJWT), Argon2 password hashing (pwdlib) |
| Market data | yfinance (quotes, price history, news, search) |
| AI | OpenAI Responses API with web search |
| Infrastructure | Docker, Docker Compose (multi-stage web image, non-root containers, healthchecks) |

## Architecture

```mermaid
flowchart LR
    browser["Browser"]

    subgraph compose["Docker Compose"]
        web["web<br/>Next.js standalone<br/>:3000"]
        api["api<br/>FastAPI + Uvicorn<br/>:8000"]
        db[("db<br/>PostgreSQL 18<br/>volume: pgdata")]
        redis[("redis<br/>Redis 8<br/>cache")]
    end

    yf["yfinance<br/>(Yahoo Finance)"]
    openai["OpenAI API"]

    browser -- "pages" --> web
    browser -- "REST + JWT<br/>/api/*" --> api
    api -- "SQLAlchemy" --> db
    api -- "market data cache<br/>AI rate limits" --> redis
    api --> yf
    api --> openai
```

- The frontend runs entirely in the browser (client components). It calls the API directly at `http://localhost:8000/api` and keeps the JWT in `localStorage`.
- The backend is split into `routers/` (HTTP endpoints), `repositories/` (database access) and `services/` (dashboard and AI logic). `market_data.py` fetches quotes, price history and news from yfinance through the cache.
- Quotes and the 1-day chart are cached in Redis for 60 seconds, longer charts and news for 10 minutes. If Redis is down, the API calls yfinance directly. See the [load test results](loadtest/README.md#with-the-redis-cache).
- The AI chat and the AI brief are each limited to 10 requests per minute and 50 per 24 hours for every user, counted in Redis. Over the limit, the API returns `429` with a `Retry-After` header. If Redis is down, requests are allowed.
- On start, the `api` container runs `alembic upgrade head` and then Uvicorn. Compose starts `api` only after `db` is healthy, and `web` only after `api` is healthy (`GET /health` checks the database connection).

## Quick start (Docker)

Requirements: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with the Compose plugin) and an [OpenAI API key](https://platform.openai.com/api-keys).

```bash
git clone https://github.com/Yuan0501/smart-investor.git
cd smart-investor
cp .env.example .env
```

Open `.env` and set:

- `SECRET_KEY`: any long random string, for example the output of `openssl rand -hex 32`
- `OPENAI_API_KEY`: your OpenAI API key

Leave `DATABASE_URL` as it is: Compose overrides it so the API reaches the `db` container.

```bash
docker compose up --build
```

When all four containers are up:

| What | URL |
| --- | --- |
| Web app | http://localhost:3000 |
| API docs (Swagger UI) | http://localhost:8000/docs |
| API docs (ReDoc) | http://localhost:8000/redoc |
| Health check | http://localhost:8000/health |

Register an account on the web app, add a few tickers on the **Subscriptions** page, then open the **Dashboard**.

To stop the stack, run `docker compose down`. Your data stays in the `pgdata` volume. To delete it as well, run `docker compose down -v`.

> The database is published on host port **5433** (not 5432), so it doesn't clash with a Postgres already running on your machine. Connect with `psql postgresql://postgres:postgres@localhost:5433/smartinvest_db`.

## Production (Docker Compose behind Nginx)

`docker-compose.prod.yml` runs the same services behind Nginx. Only port 80 is published; Postgres, Redis, the API and the web app are reachable only inside the Docker network.

| Request path | Goes to |
| --- | --- |
| `/api/*` | `api:8000` |
| everything else | `web:3000` |

Besides the variables from the quick start, set `POSTGRES_PASSWORD` in `.env` (generate one with `openssl rand -hex 32`; it becomes part of a URL, so avoid special characters). Then:

```bash
docker compose -f docker-compose.prod.yml up -d --build --wait
```

The app is on http://localhost, or on the server's public address. It uses its own project name (`smartinvest-prod`), so its containers and database are separate from the development stack.

## Configuration

All backend settings are read from `.env` (see [`.env.example`](.env.example)).

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Overridden by Compose to `postgresql://postgres:postgres@db:5432/smartinvest_db`. |
| `REDIS_URL` | Redis used for the market data cache and the AI rate limits, default `redis://localhost:6379/0`. Overridden by Compose to `redis://redis:6379/0`. |
| `CORS_ORIGINS` | Origins allowed to call the API from a browser, comma-separated, default `http://localhost:3000`. Not needed behind Nginx, where the pages and the API share one origin. |
| `POSTGRES_PASSWORD` | Database password, used only by `docker-compose.prod.yml`. |
| `SECRET_KEY` | Secret used to sign JWTs. |
| `ALGORITHM` | JWT signing algorithm, default `HS256`. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime in minutes, default `30`. |
| `OPENAI_API_KEY` | Used by the AI brief, trend analysis and chat. |
| `AI_LIMIT_PER_MINUTE`, `AI_LIMIT_PER_DAY` | AI requests allowed per user, default `10` and `50`. The chat and the AI brief are counted separately. |

The frontend reads `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000/api`) at build time. The production build sets it to `/api`.

## API

FastAPI generates interactive docs at **http://localhost:8000/docs**. Click **Authorize** and log in with your email and password to try the protected endpoints.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/user/me`, `PATCH /api/user/me` |
| Watchlist | `GET /api/subscription/`, `POST /api/subscription/{ticker}`, `DELETE /api/subscription/{ticker}`, `GET /api/subscription/search` |
| Stocks | `GET /api/stocks/{symbol}/details`, `GET /api/stocks/{symbol}/history`, `GET /api/stocks/{symbol}/news` |
| Dashboard | `GET /api/dashboard/overview`, `GET /api/dashboard/news`, `GET /api/dashboard/ai-brief` |
| AI chat | `POST /api/ai-chat/send`, `GET /api/ai-chat/sessions`, `GET /api/ai-chat/sessions/{id}/messages`, `DELETE /api/ai-chat/sessions/{id}` |
| Ops | `GET /health` |

## Running without Docker

Requirements: Python 3.12, Node.js 22 and a local PostgreSQL. Redis is optional: without it, market data is not cached and AI requests are not limited.

```bash
# Backend (from the repo root)
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
createdb smartinvest_db            # then point DATABASE_URL in .env at it
alembic upgrade head
uvicorn api.app.main:app --reload  # http://localhost:8000
```

```bash
# Frontend (in a second terminal)
cd web
npm ci
npm run dev                        # http://localhost:3000
```

## Database migrations

The schema is managed by Alembic (`api/migrations/`). After changing `api/app/models.py`:

```bash
alembic revision --autogenerate -m "describe the change"
alembic upgrade head
```

With Docker, new migrations are applied automatically the next time the `api` container starts.

## Running tests

Tests run against a separate `smartinvest_test` database in the Compose Postgres (created automatically on the first run) and database 1 of the Compose Redis. yfinance and OpenAI are replaced with fakes, so no network access or API keys are needed.

```bash
docker compose up -d db redis
pip install -r requirements-dev.txt
pytest -v
pytest --cov=api.app --cov-report=term-missing   # with a coverage report
```

To use another Postgres server, set `TEST_DATABASE_URL`. The database name must end with `_test`, because the tests empty every table. To use another Redis, set `TEST_REDIS_URL`; the tests empty that Redis database too.

GitHub Actions runs the same tests with coverage on every pull request and every push to `main`, against Postgres 18 and Redis 8 service containers, and also checks that both Docker images build. The test job fails if coverage of `api.app` drops below 80%. See [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Project structure

```
.
├── .github/workflows/ci.yml   # CI: tests with coverage, Docker image builds
├── api/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, /health, router registration
│   │   ├── core/config.py     # Settings loaded from .env
│   │   ├── cache.py           # Redis cache helper
│   │   ├── rate_limit.py      # Per-user limits on the AI endpoints
│   │   ├── market_data.py     # Cached yfinance quotes, history and news
│   │   ├── routers/           # HTTP endpoints
│   │   ├── repositories/      # Database access
│   │   ├── services/          # Dashboard and AI logic
│   │   ├── models.py          # SQLAlchemy models
│   │   └── schemas*.py        # Pydantic request/response models
│   └── migrations/            # Alembic migrations
├── tests/
│   ├── conftest.py            # Test database, client and login fixtures
│   ├── fakes.py               # Fake yfinance and OpenAI client
│   └── test_*.py              # One file per area: auth, JWT, user, watchlist, stocks, search, dashboard, AI chat, cache, rate limit, health
├── web/
│   ├── app/                   # Next.js pages, components, API services, types
│   └── Dockerfile             # Multi-stage build, runs as a non-root user
├── Dockerfile                 # Backend image, runs as a non-root user
├── docker-compose.yml         # Development: db + redis + api + web
├── docker-compose.prod.yml    # Production: the same services behind Nginx
├── nginx/default.conf         # Reverse proxy: /api to api, the rest to web
├── alembic.ini
├── requirements.txt
├── requirements-dev.txt       # Test dependencies
├── pytest.ini
└── .env.example
```

## License

[MIT](LICENSE)

## Disclaimer

SmartInvest is a learning project. Market data comes from Yahoo Finance via yfinance and may be delayed or incomplete, and AI output can be wrong. Nothing in this app is investment advice.
