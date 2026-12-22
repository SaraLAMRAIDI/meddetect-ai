"""
MedDetect AI — DAG Apache Airflow : pipeline médaillon orchestré
================================================================

Enchaîne 5 tâches :

    bronze_layer → silver_layer → gold_layer → train_model → validate

- bronze_layer : ingestion brute du CSV source
- silver_layer : nettoyage / encodage
- gold_layer   : feature engineering
- train_model  : entraînement du Random Forest (+ suivi MLflow)
- validate     : contrôle du seuil d'accuracy du modèle

Monté dans le conteneur Airflow via docker-compose :
    ./dags      -> /opt/airflow/dags
    ./notebooks -> /opt/airflow/notebooks   (contient pipeline_etl.py & retrain_final.py)
    ./data      -> /opt/airflow/data
    ./models    -> /opt/airflow/models
"""
import os
import sys
from datetime import datetime, timedelta

from airflow import DAG
from airflow.operators.python import PythonOperator

# Rendre les modules du projet importables
NOTEBOOKS_DIR = os.getenv("MEDDETECT_NOTEBOOKS", "/opt/airflow/notebooks")
if NOTEBOOKS_DIR not in sys.path:
    sys.path.insert(0, NOTEBOOKS_DIR)

from pipeline_etl import run_bronze, run_silver, run_gold  # noqa: E402
from retrain_final import train_model, validate_model      # noqa: E402


def _train_model():
    """Entraîne le modèle en journalisant l'expérience dans MLflow (si configuré)."""
    return train_model(mlflow_tracking_uri=os.getenv("MLFLOW_TRACKING_URI"))


def _validate_model():
    """Valide le modèle (seuil d'accuracy configurable)."""
    min_acc = float(os.getenv("MIN_ACCURACY", "0.30"))
    return validate_model(min_accuracy=min_acc)


default_args = {
    "owner": "meddetect",
    "depends_on_past": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=2),
    "email_on_failure": False,
}

with DAG(
    dag_id="meddetect_medallion_pipeline",
    description="Pipeline ETL médaillon + entraînement du modèle MedDetect AI",
    default_args=default_args,
    schedule="@daily",
    start_date=datetime(2025, 1, 1),
    catchup=False,
    max_active_runs=1,
    tags=["meddetect", "etl", "medallion", "ml"],
) as dag:

    bronze_layer = PythonOperator(
        task_id="bronze_layer",
        python_callable=run_bronze,
    )

    silver_layer = PythonOperator(
        task_id="silver_layer",
        python_callable=run_silver,
    )

    gold_layer = PythonOperator(
        task_id="gold_layer",
        python_callable=run_gold,
    )

    train_model_task = PythonOperator(
        task_id="train_model",
        python_callable=_train_model,
    )

    validate_task = PythonOperator(
        task_id="validate",
        python_callable=_validate_model,
    )

    bronze_layer >> silver_layer >> gold_layer >> train_model_task >> validate_task
