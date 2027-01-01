from fastapi import FastAPI,Depends, Response, status
from sqlalchemy import text
from sqlalchemy.orm import Session
from .core.config import settings
from .database import get_db
from .routers import register, stocks, login, subscription, ai_chat,dashboard

from fastapi.middleware.cors import CORSMiddleware

# Database tables are managed by Alembic (api/migrations), not created here.
# After changing models.py, from the repo root:
#   alembic revision --autogenerate -m "describe the change"
#   alembic upgrade head

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get('/')
def read_root():
    return {"message": "Hello from Backend"}


@app.get("/health")
def health(response: Response, db: Session = Depends(get_db)):
    """Used by the Docker healthcheck: 200 if the database is reachable, otherwise 503."""
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "error", "database": "unreachable"}
    return {"status": "ok", "database": "ok"}

app.include_router(register.router)
app.include_router(login.router)
app.include_router(stocks.router)
app.include_router(subscription.router)
app.include_router(ai_chat.router)
app.include_router(dashboard.router)
