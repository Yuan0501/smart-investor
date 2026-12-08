# SmartInvest web

The Next.js frontend for SmartInvest. See the [root README](../README.md) for the full project, architecture and the Docker quick start.

## Run the frontend on its own

The backend must be running on `http://localhost:8000` (with Docker or locally).

```bash
npm ci
npm run dev   # http://localhost:3000
```

The API base URL comes from `NEXT_PUBLIC_API_BASE_URL` and defaults to `http://localhost:8000/api`. To point at a different backend, set it in `web/.env.local`:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build (`output: "standalone"`, used by the Docker image) |
| `npm run start` | Serve a production build locally |
| `npm run lint` | ESLint |
