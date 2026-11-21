from fastapi import FastAPI
from .routers import register, stocks, login, subscription, ai_analysis, ai_chat,dashboard

from fastapi.middleware.cors import CORSMiddleware

# Database tables are managed by Alembic (api/migrations), not created here.
# After changing models.py, from the repo root:
#   alembic revision --autogenerate -m "describe the change"
#   alembic upgrade head

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get('/')
def read_root():
    return {"message": "Hello from Backend"}

app.include_router(register.router)
app.include_router(login.router)
app.include_router(stocks.router)
app.include_router(subscription.router)
app.include_router(ai_analysis.router)
app.include_router(ai_chat.router)
app.include_router(dashboard.router)