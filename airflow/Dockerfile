# ============================================================
#  MedDetect AI — image Apache Airflow (orchestration du pipeline)
# ============================================================
FROM apache/airflow:2.9.3-python3.11

# Dépendances nécessaires aux tâches du DAG (ETL + entraînement + MLflow)
COPY requirements.txt /tmp/airflow-requirements.txt
RUN pip install --no-cache-dir -r /tmp/airflow-requirements.txt
