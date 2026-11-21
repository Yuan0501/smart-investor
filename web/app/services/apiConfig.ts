// Single place that decides where the backend lives.
// Set NEXT_PUBLIC_API_BASE_URL (e.g. in web/.env.local) to point somewhere else;
// otherwise local development uses the FastAPI server on port 8000.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api";
