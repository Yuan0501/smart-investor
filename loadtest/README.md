# Load test

A [Locust](https://locust.io) load test for the API. Each simulated user logs in once, then opens the dashboard, stock pages and search, sending the same requests the web app sends for those pages.

## External services are mocked

Started with `MOCK_EXTERNAL_APIS=true`, the API replaces yfinance and OpenAI with the fakes in `api/app/mocks.py`. They return fixed data and wait a fixed time where the real libraries make a network call: 0.3 s per yfinance call, 1.5 s per OpenAI call. So a load test never gets rate-limited, costs nothing, gives repeatable numbers and measures this app rather than Yahoo or OpenAI.

`seed.py` and `locustfile.py` stop at once if the API is not in mock mode.

## Run it

Before you start, raise the AI rate limits in `.env`, or `ai-brief` soon answers `429` and the numbers are wrong. Restore them afterwards:

```
AI_LIMIT_PER_MINUTE=100000
AI_LIMIT_PER_DAY=100000
```

1. Start the API in mock mode and empty the cache, so no real prices are left in it:

   ```bash
   MOCK_EXTERNAL_APIS=true docker compose up -d --build --force-recreate --wait api
   docker compose exec redis redis-cli flushall
   docker compose exec redis redis-cli config resetstat   # reset the hit counters
   ```

2. Create the test accounts (once; safe to run again). This makes `loadtest001@example.com` to `loadtest100@example.com`, each subscribed to 4 of 8 tickers:

   ```bash
   python loadtest/seed.py
   ```

3. Run one load level. Repeat step 1 before each level so every run starts from the same state:

   ```bash
   locust -f loadtest/locustfile.py --headless -u 50 -r 5 -t 3m --reset-stats \
     --host http://localhost:8000 --only-summary \
     --csv loadtest/results/u50 --html loadtest/results/u50.html
   ```

   `--reset-stats` drops the ramp-up and the logins from the results. CSV and HTML reports go to `loadtest/results/`, which is git-ignored.

4. Read the cache hit rate, `hits / (hits + misses)`:

   ```bash
   docker compose exec redis redis-cli info stats | grep keyspace_
   ```

When you are done, start the API without `MOCK_EXTERNAL_APIS` and run `flushall` again, or the app shows mock prices until they expire.

## Scenario

| Page | Requests | Weight |
| --- | --- | --- |
| Dashboard | `overview`, `news?limit=8`, `ai-brief` | 2 |
| Stock page (random ticker) | `details`, `history?period=1d`, `news?limit=8` | 3 |
| Search | `search?q=...` | 1 |

Each user waits 1–3 s between pages.

## Baseline (no cache)

Commit `3f37ab3`. Apple M2 Pro, 16 GB; Docker with 10 CPUs and 7.7 GB; one uvicorn worker; Locust on the same machine. 3 minutes per level.

| Users | Spawn rate | RPS | p50 | p95 | Errors |
| --- | --- | --- | --- | --- | --- |
| 25 | 5/s | 13.7 | 960 ms | 2,500 ms | 0% |
| 50 | 5/s | 13.5 | 2,800 ms | 5,300 ms | 0% |
| 100 | 10/s | 3.9 | 9,400 ms | 59,000 ms | 12.4% |

At 100 users, 35 of 60 logins failed and those simulated users stopped, so fewer than 100 were active.

### What it shows

- **Throughput stops at about 14 RPS.** Going from 25 to 50 users leaves RPS flat and triples the latency. At 50 users even `details`, which makes one 0.3 s call, has a median of 2.7 s: the rest is queueing.
- **`GET /api/stocks/{symbol}/history` blocks the event loop.** It is `async def` but calls yfinance synchronously, so while it waits, the server can serve no other request.
- **Database connections run out at 100 users.** Each request holds a connection for its whole duration, including the wait for yfinance or OpenAI. With SQLAlchemy's default pool (5 + 10), requests wait 30 s for a connection and fail with `QueuePool limit ... reached`.

Both bugs are now fixed; the next section has the new numbers.

## After fixing the two bottlenecks (no cache)

Commit `2a8aeab`, same machine, settings and load levels as the baseline.

| Users | RPS | p50 | p95 | Errors |
| --- | --- | --- | --- | --- |
| 25 | 13.7 → 18.1 | 960 → 320 ms | 2,500 → 1,800 ms | 0% → 0% |
| 50 | 13.5 → 36.7 | 2,800 → 320 ms | 5,300 → 1,800 ms | 0% → 0% |
| 100 | 3.9 → 63.8 | 9,400 → 610 ms | 59,000 → 2,100 ms | 12.4% → 0% |

- **`history` is now a plain `def` endpoint**, so FastAPI runs it in a worker thread and the event loop stays free.
- **Requests return their database connection before calling yfinance or OpenAI**, so the pool no longer runs out.
- **At 25 and 50 users there is almost no queueing.** The p95 is `ai-brief`, which waits 1.8 s for the mocks.
- **At 100 users some queueing is back**: `details` has a median of 500 ms instead of 310 ms. About 52 requests are in progress on average, more than the 40 worker threads FastAPI uses by default, which is the likely cause.

## With the Redis cache

Commit `3b49825`, same machine, settings and load levels. Quotes, charts and news are cached; `ai-brief` and search are not. Each level started with an empty cache.

| Users | RPS | p50 | p95 | Errors | Cache hit rate |
| --- | --- | --- | --- | --- | --- |
| 25 | 18.1 → 25.8 | 320 → 9 ms | 1,800 → 1,500 ms | 0% → 0% | 99.4% |
| 50 | 36.7 → 51.7 | 320 → 8 ms | 1,800 → 1,500 ms | 0% → 0% | 99.6% |
| 100 | 63.8 → 104.2 | 610 → 8 ms | 2,100 → 1,500 ms | 0% → 0% | 99.7% |

- **Cached endpoints have a p95 of 10–36 ms at 100 users**, down from 700–1,300 ms.
- **The overall p95 is now `ai-brief`**, which waits 1.5 s for the mocked OpenAI call.
- **The hit rate is higher than real use would give**, because the test only has 8 tickers.
- **104 RPS is not the server's limit**: simulated users pause 1–3 s between pages.
