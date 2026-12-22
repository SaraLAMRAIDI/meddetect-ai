# ============================================================
#  MedDetect AI — image du backend FastAPI
# ============================================================
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Dépendances Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Code du projet
COPY api/ ./api/
COPY notebooks/ ./notebooks/
COPY data/ ./data/

# Le dossier des modèles est monté en volume (models/ non versionné)
RUN mkdir -p /app/models

EXPOSE 8000

WORKDIR /app/api
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
