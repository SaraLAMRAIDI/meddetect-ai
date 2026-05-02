import joblib
import pandas as pd
import numpy as np
import sys
sys.path.insert(0, '.')
from pipeline_etl import compute_engineered_features

model = joblib.load("../models/disease_model.pkl")
features = joblib.load("../models/features_list.pkl")
metadata = joblib.load("../models/etl_metadata.pkl")

symptom_cols = metadata['symptom_cols']

print("Model loaded ✔")
print("Number of features:", len(features))
print("Classes:", len(model.classes_))

def predict(symptoms_dict, age=30, gender_enc=1, skin_type_enc=0,
            severity_enc=1, body_area_enc=0, duration=7, family_enc=0):
    row = {s: 0 for s in symptom_cols}
    for k, v in symptoms_dict.items():
        if k in row:
            row[k] = v
    row['Age'] = age
    row['Gender_enc'] = gender_enc
    row['Skin_Type_enc'] = skin_type_enc
    row['Severity_enc'] = severity_enc
    row['Body_Area_enc'] = body_area_enc
    row['Duration_Days'] = duration
    row['Family_History_enc'] = family_enc
    row = compute_engineered_features(row, symptom_cols)
    df = pd.DataFrame([row]).reindex(columns=features, fill_value=0)
    proba = model.predict_proba(df)[0]
    top3 = np.argsort(proba)[::-1][:3]
    print(f"  Symptômes : {[k for k,v in symptoms_dict.items() if v==1]}")
    for i, idx in enumerate(top3):
        print(f"  Top {i+1}: {model.classes_[idx]} ({proba[idx]*100:.1f}%)")
    print()

print("\n--- Tests manuels ---")

print("Cas 1 — Acné (Redness + Pus + Rash, jeune, peau grasse) :")
predict({'Redness': 1, 'Pus': 1, 'Rash': 1}, age=18, skin_type_enc=2)

print("Cas 2 — Eczéma (Itching + Dry_Skin + Scaling) :")
predict({'Itching': 1, 'Dry_Skin': 1, 'Scaling': 1}, age=30, skin_type_enc=1)

print("Cas 3 — Psoriasis (Scaling + Redness + Itching) :")
predict({'Scaling': 1, 'Redness': 1, 'Itching': 1}, age=45, severity_enc=2)

print("Cas 4 — Shingles (Blisters + Pain + Burning) :")
predict({'Blisters': 1, 'Pain': 1, 'Burning': 1}, age=60, severity_enc=2)

print("Cas 5 — Melanoma (Pigment_Change + sévère + antécédents) :")
predict({'Pigment_Change': 1}, age=55, severity_enc=2, family_enc=1)