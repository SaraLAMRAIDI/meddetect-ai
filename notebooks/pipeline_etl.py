import pandas as pd
import numpy as np
import joblib
import json
from datetime import datetime

def bronze_layer(path):
    df = pd.read_csv(path)
    df.columns = df.columns.str.strip()
    print(f"[BRONZE] {df.shape}")
    return df

def silver_layer(df):
    meta_cols = [
        'Age', 'Gender_enc', 'Skin_Type_enc',
        'Severity_enc', 'Body_Area_enc',
        'Duration_Days', 'Family_History_enc'
    ]
    symptom_cols = [c for c in df.columns if c not in meta_cols + ['Disease']]
    df[symptom_cols] = df[symptom_cols].fillna(0).astype(int)
    df[meta_cols] = df[meta_cols].astype(int)
    df['Disease'] = df['Disease'].astype(str).str.strip()
    return df, symptom_cols, meta_cols

def gold_layer(df, symptom_cols, meta_cols):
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
    """Calcule les features engineered pour un nouveau patient — utilisé dans l'API"""
    symptom_sum = sum(row_dict.get(s, 0) for s in symptom_cols)
    duration = row_dict.get('Duration_Days', 7)
    severity = row_dict.get('Severity_enc', 1)
    age = row_dict.get('Age', 30)
    body_area = row_dict.get('Body_Area_enc', 0)
    row_dict['symptom_sum'] = symptom_sum
    row_dict['risk_score'] = symptom_sum * duration
    row_dict['symptom_intensity'] = symptom_sum + severity
    row_dict['age_risk'] = age * symptom_sum
    row_dict['severity_duration'] = severity * duration
    row_dict['body_risk'] = body_area * symptom_sum
    return row_dict

def run_pipeline(path):
    print("\n===== ETL START =====")
    df = bronze_layer(path)
    df, symptom_cols, meta_cols = silver_layer(df)
    X = gold_layer(df, symptom_cols, meta_cols)

    metadata = {
        "symptom_cols": symptom_cols,
        "meta_cols": meta_cols,
        "features": X.columns.tolist(),
        "timestamp": datetime.now().isoformat()
    }

    import os
    os.makedirs("../models", exist_ok=True)
    joblib.dump(metadata, "../models/etl_metadata.pkl")
    X.to_csv("../data/dataset_processed.csv", index=False)
    joblib.dump(df["Disease"], "../data/labels.pkl")

    print("\n===== ETL DONE =====")
    print(json.dumps(metadata, indent=2))
    return X, df["Disease"]

if __name__ == "__main__":
    run_pipeline("../data/dermatology_dataset_50_diseases_PERFECT.csv")