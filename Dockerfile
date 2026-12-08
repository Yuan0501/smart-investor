# 1. Base image: official Python 3.12 slim, same version as the local .venv
FROM python:3.12-slim

# 2. Python runtime settings: don't write .pyc files; flush logs immediately
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 3. Working directory inside the container; later commands run here
WORKDIR /app

# 4. Unprivileged user that runs the backend (needs a home dir: yfinance caches to ~/.cache)
RUN useradd --create-home app

# 5. Copy only the dependency list first and install it (keeps the layer cached)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 6. Then copy the code and config needed at runtime
COPY alembic.ini .
COPY api ./api

# 7. The service listens on port 8000
EXPOSE 8000

# 8. From here on, run as the app user instead of root
USER app

# 9. On start: migrate the database to the latest schema, then start the API
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn api.app.main:app --host 0.0.0.0 --port 8000"]
