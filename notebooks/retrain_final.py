"""
MedDetect AI — Entraînement du modèle Random Forest (symptômes)
==============================================================

- Entraîne un RandomForestClassifier sur les features issues du pipeline ETL (couche Gold).
- Journalise paramètres, métriques, importances et modèle dans **MLflow**.
- Expose des fonctions réutilisables par Apache Airflow (train / validate).

Usage CLI :
    python retrain_final.py

Racine du projet configurable via MEDDETECT_ROOT.
"""
import os
import json
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.metrics import accuracy_score, f1_score, classification_report

PROJECT_ROOT = os.getenv(
    "MEDDETECT_ROOT",
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)
DATA_DIR = os.path.join(PROJECT_ROOT, "data")
MODELS_DIR = os.path.join(PROJECT_ROOT, "models")
PROCESSED_CSV = os.path.join(DATA_DIR, "dataset_processed.csv")
LABELS_PKL = os.path.join(DATA_DIR, "labels.pkl")
MODEL_PATH = os.path.join(MODELS_DIR, "disease_model.pkl")
FEATURES_PATH = os.path.join(MODELS_DIR, "features_list.pkl")
DISEASES_PATH = os.path.join(MODELS_DIR, "diseases_list.pkl")
METRICS_PATH = os.path.join(MODELS_DIR, "model_metrics.json")

EXPERIMENT_NAME = "meddetect-symptom-classifier"

# Hyperparamètres du modèle
PARAMS = dict(
    n_estimators=500,
    max_depth=25,
    min_samples_split=4,
    min_samples_leaf=2,
    max_features="sqrt",
    class_weight="balanced_subsample",
    bootstrap=True,
    n_jobs=-1,
    random_state=42,
)


def _get_mlflow():
    """Retourne le module mlflow si disponible, sinon None."""
    try:
        import mlflow  # noqa: F401
        return mlflow
    except ImportError:
        print("[MLFLOW] non installé — suivi d'expériences désactivé.")
        return None


def train_model(data_dir=DATA_DIR, models_dir=MODELS_DIR, mlflow_tracking_uri=None):
    """Entraîne le modèle, journalise l'expérience dans MLflow et sauvegarde les artefacts."""
    processed_csv = os.path.join(data_dir, "dataset_processed.csv")
    labels_pkl = os.path.join(data_dir, "labels.pkl")
    os.makedirs(models_dir, exist_ok=True)

    X = pd.read_csv(processed_csv)
    y = joblib.load(labels_pkl)
    print(f"[TRAIN] Dataset: {X.shape} | Classes: {len(y.unique())}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(**PARAMS)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred, average="weighted")
    print(f"[TRAIN] Accuracy: {acc:.4f} ({acc*100:.2f}%) | F1: {f1:.4f}")

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(model, X_train, y_train, cv=cv, scoring="accuracy", n_jobs=-1)
    print(f"[TRAIN] CV Accuracy: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    feat_imp = pd.DataFrame({
        "feature": X.columns,
        "importance": model.feature_importances_,
    }).sort_values(by="importance", ascending=False)

    metrics = {
        "accuracy": round(float(acc), 4),
        "f1_weighted": round(float(f1), 4),
        "cv_accuracy_mean": round(float(cv_scores.mean()), 4),
        "cv_accuracy_std": round(float(cv_scores.std()), 4),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
        "n_features": int(X.shape[1]),
        "n_classes": int(len(y.unique())),
    }

    # ── Sauvegarde des artefacts ──────────────────────────
    joblib.dump(model, os.path.join(models_dir, "disease_model.pkl"))
    joblib.dump(X.columns.tolist(), os.path.join(models_dir, "features_list.pkl"))
    joblib.dump(list(y.unique()), os.path.join(models_dir, "diseases_list.pkl"))
    with open(os.path.join(models_dir, "model_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2, ensure_ascii=False)
    print(f"[TRAIN] Modèle sauvegardé -> {os.path.join(models_dir, 'disease_model.pkl')}")

    # ── Suivi d'expériences MLflow ────────────────────────
    mlflow = _get_mlflow()
    if mlflow is not None:
        if mlflow_tracking_uri:
            mlflow.set_tracking_uri(mlflow_tracking_uri)
        mlflow.set_experiment(EXPERIMENT_NAME)
        with mlflow.start_run(run_name="random_forest"):
            mlflow.log_params(PARAMS)
            mlflow.log_metrics(metrics)
            mlflow.log_text(feat_imp.to_string(index=False), "feature_importances.txt")
            try:
                mlflow.sklearn.log_model(model, "model")
            except Exception as e:
                print(f"[MLFLOW] log_model ignoré : {e}")
        print(f"[MLFLOW] Expérience '{EXPERIMENT_NAME}' journalisée -> {mlflow.get_tracking_uri() or 'local'}")

    return metrics


def validate_model(models_dir=MODELS_DIR, data_dir=DATA_DIR, min_accuracy=0.30):
    """Vérifie que le modèle existe et atteint un seuil d'accuracy minimal."""
    model_path = os.path.join(models_dir, "disease_model.pkl")
    metrics_path = os.path.join(models_dir, "model_metrics.json")

    if not os.path.exists(model_path) or not os.path.exists(metrics_path):
        raise FileNotFoundError("Modèle ou métriques introuvables — entraînement requis.")

    with open(metrics_path, encoding="utf-8") as f:
        metrics = json.load(f)

    acc = metrics.get("accuracy", 0.0)
    if acc < min_accuracy:
        raise ValueError(f"Accuracy {acc} < seuil {min_accuracy}")

    print(f"[VALIDATE] OK — accuracy={acc} (seuil={min_accuracy})")
    return metrics


if __name__ == "__main__":
    train_model()
    validate_model()
