FROM python:3.11-slim

# Ensure consistent and verbose Python output
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONIOENCODING=utf-8

WORKDIR /app

# Install system deps first (pymongo can need build tooling on slim images)
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY backend/ ./backend
WORKDIR /app/backend

# Expose Flask default port
EXPOSE 5000

# Allow overriding Mongo URI at runtime
ENV MONGODB_URI=mongodb://host.docker.internal:27017/jewelry_store

CMD ["python", "run.py"]

