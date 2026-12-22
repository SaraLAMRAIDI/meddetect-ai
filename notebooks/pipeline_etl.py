"""
MedDetect AI — Pipeline ETL « médaillon » (Bronze → Silver → Gold)
==================================================================

Chaque couche produit un artefact sur disque, ce qui permet de l'orchestrer
avec Apache Airflow (voir dags/meddetect_pipeline_dag.py) tout en restant
utilisable en ligne de commande :

    python pipeline_etl.py

Racine du projet configurable via la variable d'environnement MEDDETECT_ROOT
(défaut : le dossier parent de ce fichier).
"""
import os
import json
import joblib
import pandas as pd
from datetime import datetime

# ── Chemins ────────────────────────────────────────────────
PROJECT_ROOT = os.getenv(
    "MEDDETECT_ROOT",
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)
DATA_DIR = os.path.join(PROJECT_ROOT, "data")
MODELS_DIR = os.path.join(PROJECT_ROOT, "models")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

RAW_CSV = os.path.join(DATA_DIR, "dermatology_dataset_50_diseases_PERFECT.csv")
BRONZE_CSV = os.path.join(DATA_DIR, "bronze_dermatology.csv")
SILVER_CSV = os.path.join(DATA_DIR, "silver_dermatology.csv")
PROCESSED_CSV = os.path.join(DATA_DIR, "dataset_processed.csv")
LABELS_PKL = os.path.join(DATA_DIR, "labels.pkl")
ETL_METADATA = os.path.join(MODELS_DIR, "etl_metadata.pkl")

META_COLS = [
    "Age", "Gender_enc", "Skin_Type_enc",
    "Severity_enc", "Body_Area_enc",
    "Duration_Days", "Family_History_enc",
]


# ── Couche BRONZE : ingestion brute ────────────────────────
def bronze_layer(path=RAW_CSV):
    """Lecture brute du CSV source, sans transformation métier."""
    df = pd.read_csv(path)
    df.columns = df.columns.str.strip()
    print(f"[BRONZE] {df.shape} <- {path}")
    return df


# ── Couche SILVER : nettoyage & encodage ───────────────────
def silver_layer(df):
    """Nettoyage, gestion des valeurs manquantes et typage."""
    symptom_cols = [c for c in df.columns if c not in META_COLS + ["Disease"]]
    df = df.drop_duplicates()
    df[symptom_cols] = df[symptom_cols].fillna(0).astype(int)
    df[META_COLS] = df[META_COLS].astype(int)
    df["Disease"] = df["Disease"].astype(str).str.strip()
    print(f"[SILVER] {df.shape} | {len(symptom_cols)} symptômes")
    return df, symptom_cols, META_COLS


# ── Couche GOLD : feature engineering ──────────────────────
def gold_layer(df, symptom_cols, meta_cols=META_COLS):
    """Construction des features finales pour l'entraînement."""
    X = df[symptom_cols + meta_cols].copy()
    X["symptom_sum"] = df[symptom_cols].sum(axis=1)
    X["risk_score"] = X["symptom_sum"] * df["Duration_Days"]
    X["symptom_intensity"] = X["symptom_sum"] + df["Severity_enc"]
    X["age_risk"] = df["Age"] * X["symptom_sum"]
    X["severity_duration"] = df["Severity_enc"] * df["Duration_Days"]
    X["body_risk"] = df["Body_Area_enc"] * X["symptom_sum"]
    print(f"[GOLD] {X.shape}")
    return X


def compute_engineered_features(row_dict, symptom_cols):
    """Calcule les features engineered pour un nouveau patient — utilisé dans l'API."""
    symptom_sum = sum(row_dict.get(s, 0) for s in symptom_cols)
    duration = row_dict.get("Duration_Days", 7)
    severity = row_dict.get("Severity_enc", 1)
    age = row_dict.get("Age", 30)
    body_area = row_dict.get("Body_Area_enc", 0)
    row_dict["symptom_sum"] = symptom_sum
    row_dict["risk_score"] = symptom_sum * duration
    row_dict["symptom_intensity"] = symptom_sum + severity
    row_dict["age_risk"] = age * symptom_sum
    row_dict["severity_duration"] = severity * duration
    row_dict["body_risk"] = body_area * symptom_sum
    return row_dict


# ── Tâches orchestrées (utilisées par Airflow) ─────────────
def run_bronze(raw_path=RAW_CSV, out_path=BRONZE_CSV):
    """Tâche 1 — Ingestion brute et persistance de la couche Bronze."""
    df = bronze_layer(raw_path)
    df.to_csv(out_path, index=False)
    print(f"[BRONZE] sauvegardé -> {out_path}")
    return out_path


def run_silver(bronze_path=BRONZE_CSV, out_path=SILVER_CSV):
    """Tâche 2 — Nettoyage / encodage et persistance de la couche Silver."""
    df = bronze_layer(bronze_path)
    df, _, _ = silver_layer(df)
    df.to_csv(out_path, index=False)
    print(f"[SILVER] sauvegardé -> {out_path}")
    return out_path


def run_gold(silver_path=SILVER_CSV):
    """Tâche 3 — Feature engineering et persistance de la couche Gold."""
    df = bronze_layer(silver_path)
    symptom_cols = [c for c in df.columns if c not in META_COLS + ["Disease"]]
    X = gold_layer(df, symptom_cols, META_COLS)

    X.to_csv(PROCESSED_CSV, index=False)
    joblib.dump(df["Disease"], LABELS_PKL)

    metadata = {
        "symptom_cols": symptom_cols,
        "meta_cols": META_COLS,
        "features": X.columns.tolist(),
        "n_samples": int(X.shape[0]),
        "n_features": int(X.shape[1]),
        "timestamp": datetime.now().isoformat(),
    }
    joblib.dump(metadata, ETL_METADATA)
    print(f"[GOLD] sauvegardé -> {PROCESSED_CSV} ({X.shape})")
    return PROCESSED_CSV


def run_pipeline(path=RAW_CSV):
    """Exécution complète Bronze → Silver → Gold (mode CLI / local)."""
    print("\n===== ETL START =====")
    df = bronze_layer(path)
    df, symptom_cols, meta_cols = silver_layer(df)
    X = gold_layer(df, symptom_cols, meta_cols)

    metadata = {
        "symptom_cols": symptom_cols,
        "meta_cols": meta_cols,
        "features": X.columns.tolist(),
        "timestamp": datetime.now().isoformat(),
    }
    joblib.dump(metadata, ETL_METADATA)
    X.to_csv(PROCESSED_CSV, index=False)
    joblib.dump(df["Disease"], LABELS_PKL)

    print("\n===== ETL DONE =====")
    print(json.dumps(metadata, indent=2))
    return X, df["Disease"]


if __name__ == "__main__":
    run_pipeline(RAW_CSV)
