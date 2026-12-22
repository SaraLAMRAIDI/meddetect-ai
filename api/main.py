from chatbot_service import chatbot as chatbot_service

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, validator
from typing import List, Optional
import joblib
import numpy as np
import pandas as pd
import json
import io as io_module
import hashlib
import jwt
import re
import sys
import os
from dotenv import load_dotenv
from datetime import datetime, timedelta, timezone

load_dotenv()
from database import SessionLocal, Prediction, User, create_tables, is_valid_email
from pdf_generator import generate_report

# Ajouter le dossier notebooks au path pour importer compute_engineered_features
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'notebooks'))
from pipeline_etl import compute_engineered_features

app = FastAPI(title="MedDetect Dermatologie API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = os.getenv("SECRET_KEY", "change-me-in-dotenv")
ALGORITHM = "HS256"
security = HTTPBearer(auto_error=False)

# ── Chemins projet (indépendants du dossier de lancement) ──
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)
MODELS_DIR = os.path.join(PROJECT_ROOT, 'models')

# ── Chargement modèle ─────────────────────────────────────
model = joblib.load(os.path.join(MODELS_DIR, 'disease_model.pkl'))
features_list = joblib.load(os.path.join(MODELS_DIR, 'features_list.pkl'))
etl_metadata = joblib.load(os.path.join(MODELS_DIR, 'etl_metadata.pkl'))
symptom_cols = etl_metadata['symptom_cols']

# ── Chargement CNN ────────────────────────────────────────
CNN_AVAILABLE = False
cnn_model_instance = None
cnn_classes_list = None
cnn_transform = None

try:
    from torchvision import models as tv_models, transforms
    from PIL import Image
    import torch
    import torch.nn as nn

    cnn_classes_list = joblib.load(os.path.join(MODELS_DIR, 'cnn_classes.pkl'))

    cnn_model_instance = tv_models.resnet18(pretrained=False)
    cnn_model_instance.fc = nn.Sequential(
        nn.Linear(cnn_model_instance.fc.in_features, 256),
        nn.ReLU(),
        nn.Dropout(0.3),
        nn.Linear(256, len(cnn_classes_list))
    )
    cnn_model_instance.load_state_dict(
        torch.load(os.path.join(MODELS_DIR, 'cnn_model.pt'), map_location='cpu')
    )
    cnn_model_instance.eval()
    cnn_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    CNN_AVAILABLE = True
    print(f"CNN chargé ! ({len(cnn_classes_list)} classes)")
except Exception as e:
    print(f"CNN simulation activée : {e}")

# ── Explicabilité SHAP (interprétation des prédictions) ───
SHAP_AVAILABLE = False
shap_explainer = None

try:
    import shap

    shap_explainer = shap.TreeExplainer(model)
    SHAP_AVAILABLE = True
    print("SHAP TreeExplainer prêt (interprétation des prédictions).")
except Exception as e:
    print(f"SHAP indisponible : {e}")


def _shap_values_for_class(shap_values, class_index, n_features):
    """Extrait le vecteur SHAP d'une classe pour un échantillon unique.

    Compatible avec les différentes versions de SHAP :
      - liste de longueur n_classes, chaque entrée de forme (1, n_features) ;
      - tableau (n_samples, n_features, n_classes) ;
      - tableau (n_classes, n_samples, n_features).
    """
    if isinstance(shap_values, list):
        return np.array(shap_values[class_index])[0]
    arr = np.array(shap_values)
    if arr.ndim == 3:
        if arr.shape[0] == n_features:          # (n_features, n_samples, n_classes)
            return arr[:, 0, class_index]
        return arr[0, :, class_index]           # (n_samples, n_features, n_classes)
    return arr[0]                                # (n_samples, n_features)

# ── Recommandations ───────────────────────────────────────
RECOMMENDATIONS = {
    "Acne": ["Nettoyage doux matin et soir", "Éviter de toucher les boutons", "Produits non comédogènes", "Dermatologue si sévère"],
    "Abscess": ["Compresses chaudes", "Ne pas percer soi-même", "Antibiotiques prescrits par médecin", "Urgences si fièvre élevée"],
    "Actinic_Keratosis": ["Dermatologue urgent", "SPF50+ quotidien", "Cryothérapie possible", "Surveillance cancer possible"],
    "Alopecia": ["Dermatologue requis", "Corticoïdes locaux", "Gestion du stress", "Traitements immunomodulateurs"],
    "Basal_Cell_Carcinoma": ["Consultation urgente", "Examen histologique", "Éviter UV", "Traitement chirurgical possible"],
    "Boils": ["Compresses chaudes", "Antibiotiques si fièvre", "Ne pas percer soi-même", "Médecin si volumineux"],
    "Bruise": ["Glace dans les premières 48h", "Élévation du membre", "Paracétamol si douleur", "Médecin si persiste"],
    "Burn": ["Eau froide courante 10-15 min", "Pansement stérile", "Urgences si brûlure étendue", "Ne pas percer les cloques"],
    "Callus": ["Pierre ponce douce", "Crème kératolytique", "Chaussures adaptées", "Podologue si douloureux"],
    "Cellulitis": ["Antibiotiques prescrits", "Surélever membre", "Repos", "Urgences si fièvre élevée"],
    "Cold_Sore": ["Aciclovir topique dès premiers signes", "Éviter contact buccal", "Antiviraux oraux si sévère"],
    "Contact_Dermatitis": ["Supprimer irritant", "Corticoïde topique léger", "Hydrater"],
    "Corn": ["Podologue", "Coussin protecteur", "Acide salicylique", "Chaussures adaptées"],
    "Dermatofibroma": ["Bénin — surveillance", "Exérèse si gênant", "Dermatologue si doute"],
    "Eczema": ["Crème émolliente quotidienne", "Éviter allergènes et irritants", "Vêtements en coton", "Consulter dermatologue"],
    "Folliculitis": ["Nettoyage antiseptique", "Antibiotique topique", "Éviter rasage zone"],
    "Frostbite": ["Réchauffement progressif", "Ne pas frotter", "Urgences si sévère", "Hydratation de la zone"],
    "Herpes": ["Antiviraux sur prescription", "Éviter contact lésions actives", "Réduire stress"],
    "Hidradenitis": ["Dermatologue spécialisé", "Antibiotiques long terme", "Hygiène rigoureuse"],
    "Hives": ["Antihistaminiques", "Identifier allergène", "Consulter allergologue", "Éviter grattage"],
    "Hyperpigmentation": ["SPF50+ quotidien", "Patience 6-12 mois", "Dépigmentants prescrits"],
    "Hypopigmentation": ["Protection solaire obligatoire", "Photothérapie possible", "Suivi dermato"],
    "Impetigo": ["Antibiotiques prescrits", "Ne pas toucher lésions", "Isolement temporaire (contagieux)"],
    "Intertrigo": ["Garder zone sèche", "Poudre absorbante", "Antifongique si surinfection"],
    "Keratosis_Pilaris": ["Exfoliant doux", "Crème acide lactique", "Amélioration avec l'âge"],
    "Lichen_Planus": ["Corticoïdes topiques", "Antihistaminiques", "Suivi dermato"],
    "Lipoma": ["Bénin — observation", "Exérèse si gênant"],
    "Lupus": ["Rhumatologue et dermatologue", "Protection solaire stricte", "Traitement immunosuppresseur"],
    "Melanoma": ["URGENCE — Dermatologue immédiatement", "Biopsie nécessaire", "Ne pas exposer au soleil"],
    "Molluscum": ["Résolution spontanée", "Cryothérapie possible", "Éviter contact direct"],
    "Nail_Dystrophy": ["Dermatologue", "Antifongique si mycose", "Protection des ongles"],
    "Onychomycosis": ["Antifongique systémique long terme", "Couper ongles courts", "Traitement 3-6 mois"],
    "Paronychia": ["Bain antiseptique", "Antibiotique ou antifongique selon cause"],
    "Pityriasis_Rosea": ["Résolution spontanée 6-8 semaines", "Antihistaminiques si démangeaisons"],
    "Pityriasis_Versicolor": ["Antifongique topique", "Shampooing sélénium"],
    "Psoriasis": ["Hydrater régulièrement", "Éviter stress et tabac", "Exposition soleil modérée", "Traitement médical requis"],
    "Ringworm": ["Antifongique topique", "Garder zone sèche", "Ne pas partager affaires"],
    "Rosacea": ["Éviter alcool et épices", "SPF50+ quotidien", "Nettoyants doux"],
    "Scabies": ["Traitement antiparasitaire", "Laver literie 60°C", "Traiter toute la famille"],
    "Scar": ["Crème cicatrisante", "Massage de la cicatrice", "Laser si gênant"],
    "Sebaceous_Cyst": ["Bénin", "Exérèse si infecté", "Ne pas percer soi-même"],
    "Seborrheic_Dermatitis": ["Shampooing antipelliculaire", "Antifongique topique"],
    "Shingles": ["Antiviraux urgents dès apparition", "Antidouleurs", "Consulter médecin immédiatement"],
    "Skin_Tag": ["Bénin", "Cryothérapie cosmétique"],
    "Sunburn": ["Aloe vera", "Paracétamol", "Hydrater abondamment", "Éviter soleil jusqu'à guérison"],
    "Tinea_Capitis": ["Antifongique systémique", "Shampooing antifongique", "4-6 semaines de traitement"],
    "Urticaria": ["Antihistaminiques", "Identifier allergène", "Consulter allergologue"],
    "Vitiligo": ["Protection solaire obligatoire", "Photothérapie possible", "Suivi dermato"],
    "Warts": ["Cryothérapie", "Acide salicylique topique"],
    "Xerosis": ["Crème hydratante épaisse après bain", "Éviter eau trop chaude"],
    "default": ["Consulter un dermatologue", "Éviter de toucher la zone", "SPF50+"]
}

def get_risk_level(confidence: float) -> str:
    if confidence < 0.4: return "Faible"
    elif confidence < 0.65: return "Moyen"
    return "Élevé"

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def create_token(email: str) -> str:
    payload = {"email": email, "exp": datetime.now(timezone.utc) + timedelta(days=30)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("email")
    except:
        return None

# ── Pydantic Models ───────────────────────────────────────
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    skin_type: Optional[str] = None
    poids: Optional[float] = None
    taille: Optional[float] = None
    antecedents: Optional[str] = None
    allergies: Optional[str] = None
    medicaments: Optional[str] = None
    exposition_soleil: Optional[str] = None

    @validator('email')
    def email_valid(cls, v):
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', v):
            raise ValueError('Email invalide')
        return v.lower()

    @validator('password')
    def password_valid(cls, v):
        if len(v) < 6:
            raise ValueError('Minimum 6 caractères')
        return v

class LoginRequest(BaseModel):
    email: str
    password: str

    @validator('email')
    def email_valid(cls, v):
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', v):
            raise ValueError('Email invalide')
        return v.lower()

class SymptomsRequest(BaseModel):
    symptoms: List[str]
    custom_symptom: Optional[str] = None
    user_id: Optional[str] = "anonymous"
    zone: Optional[str] = "Face"
    age: Optional[int] = 30
    gender: Optional[str] = "Female"
    skin_type: Optional[str] = "Normal"
    duration_days: Optional[int] = 7
    severity: Optional[str] = "Moderate"
    family_history: Optional[str] = "No"

class PredictionResponse(BaseModel):
    disease: str
    confidence: float
    risk_level: str
    recommendations: List[str]
    top3: List[dict]

# ── Encodages ─────────────────────────────────────────────
SKIN_MAP = {'Normal': 0, 'Dry': 1, 'Oily': 2, 'Sensitive': 3}
SEVERITY_MAP = {'Mild': 0, 'Moderate': 1, 'Severe': 2}

BODY_AREAS = [
    'Face', 'Scalp', 'Neck', 'Chest', 'Back', 'Abdomen',
    'Arms', 'Hands', 'Legs', 'Feet', 'Groin', 'Multiple'
]
BODY_MAP = {area: i for i, area in enumerate(BODY_AREAS)}

# ── Auth endpoints ─────────────────────────────────────────
@app.post("/auth/register")
def register(request: RegisterRequest):
    db = SessionLocal()
    existing = db.query(User).filter(User.email == request.email).first()
    if existing:
        db.close()
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    user = User(
        email=request.email,
        password_hash=hash_password(request.password),
        name=request.name,
        age=request.age,
        gender=request.gender,
        skin_type=request.skin_type,
        poids=request.poids,
        taille=request.taille,
        antecedents=request.antecedents,
        allergies=request.allergies,
        medicaments=request.medicaments,
        exposition_soleil=request.exposition_soleil
    )
    db.add(user)
    db.commit()
    db.close()
    token = create_token(request.email)
    return {
        "token": token,
        "user": {
            "email": request.email, "name": request.name,
            "age": request.age, "gender": request.gender,
            "skin_type": request.skin_type, "poids": request.poids,
            "taille": request.taille, "antecedents": request.antecedents,
            "allergies": request.allergies, "medicaments": request.medicaments,
            "exposition_soleil": request.exposition_soleil
        }
    }

@app.post("/auth/login")
def login(request: LoginRequest):
    db = SessionLocal()
    user = db.query(User).filter(User.email == request.email).first()
    db.close()
    if not user or user.password_hash != hash_password(request.password):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    token = create_token(request.email)
    return {
        "token": token,
        "user": {
            "email": user.email, "name": user.name,
            "age": user.age, "gender": user.gender,
            "skin_type": user.skin_type, "poids": user.poids,
            "taille": user.taille, "antecedents": user.antecedents,
            "allergies": user.allergies, "medicaments": user.medicaments,
            "exposition_soleil": user.exposition_soleil
        }
    }

@app.get("/auth/me")
def get_me(email: str = Depends(verify_token)):
    if not email:
        raise HTTPException(status_code=401, detail="Non authentifié")
    db = SessionLocal()
    user = db.query(User).filter(User.email == email).first()
    db.close()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return {
        "email": user.email, "name": user.name,
        "age": user.age, "gender": user.gender,
        "skin_type": user.skin_type, "poids": user.poids,
        "taille": user.taille, "antecedents": user.antecedents,
        "allergies": user.allergies, "medicaments": user.medicaments,
        "exposition_soleil": user.exposition_soleil
    }

@app.put("/auth/update")
def update_profile(data: dict, email: str = Depends(verify_token)):
    if not email:
        raise HTTPException(status_code=401, detail="Non authentifié")
    db = SessionLocal()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        db.close()
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    allowed = ['name', 'age', 'gender', 'skin_type', 'poids', 'taille',
               'antecedents', 'allergies', 'medicaments', 'exposition_soleil']
    for key, value in data.items():
        if key in allowed:
            setattr(user, key, value)
    db.commit()
    db.close()
    return {"message": "Profil mis à jour"}

# ── Construction des features symptômes (partagée) ─────────
def build_symptom_features(request: SymptomsRequest) -> pd.DataFrame:
    """Transforme une requête symptômes en DataFrame aligné sur le modèle."""
    row = {s: 0 for s in symptom_cols}
    for symptom in request.symptoms:
        if symptom in row:
            row[symptom] = 1

    if request.custom_symptom:
        custom = request.custom_symptom.strip().lower()
        for key in symptom_cols:
            if custom in key.lower() or key.lower() in custom:
                row[key] = 1

    row['Age'] = request.age
    row['Gender_enc'] = 1 if request.gender == "Female" else 0
    row['Skin_Type_enc'] = SKIN_MAP.get(request.skin_type, 0)
    row['Severity_enc'] = SEVERITY_MAP.get(request.severity, 1)
    row['Body_Area_enc'] = BODY_MAP.get(request.zone, 0)
    row['Duration_Days'] = request.duration_days
    row['Family_History_enc'] = 1 if request.family_history == "Yes" else 0

    row = compute_engineered_features(row, symptom_cols)
    return pd.DataFrame([row]).reindex(columns=features_list, fill_value=0)

# ── Prédiction par symptômes ───────────────────────────────
@app.post("/predict_symptoms", response_model=PredictionResponse)
def predict_symptoms(request: SymptomsRequest):
    df_input = build_symptom_features(request)

    proba = model.predict_proba(df_input)[0]
    classes = model.classes_
    top_idx = np.argsort(proba)[::-1]

    disease = classes[top_idx[0]]
    confidence = float(proba[top_idx[0]])
    risk_level = get_risk_level(confidence)
    recommendations = RECOMMENDATIONS.get(disease, RECOMMENDATIONS["default"])

    top3 = [
        {"disease": classes[top_idx[i]], "confidence": round(float(proba[top_idx[i]]) * 100, 1)}
        for i in range(min(3, len(classes)))
    ]

    db = SessionLocal()
    pred = Prediction(
        user_id=request.user_id,
        mode="symptoms", zone=request.zone,
        symptoms=json.dumps(request.symptoms),
        disease=disease, confidence=confidence,
        risk_level=risk_level, recommendations=json.dumps(recommendations)
    )
    db.add(pred)
    db.commit()
    db.close()

    return PredictionResponse(
        disease=disease,
        confidence=round(confidence * 100, 1),
        risk_level=risk_level,
        recommendations=recommendations,
        top3=top3
    )

class ExplainResponse(BaseModel):
    disease: str
    confidence: float
    risk_level: str
    method: str
    explanation: List[dict]

# ── Interprétation des prédictions (SHAP) ──────────────────
@app.post("/explain", response_model=ExplainResponse)
def explain_symptoms(request: SymptomsRequest):
    """Prédit la maladie et explique la décision via les valeurs SHAP.

    Renvoie l'impact de chaque feature (symptôme / donnée clinique) sur la
    classe prédite, trié par importance décroissante.
    """
    df_input = build_symptom_features(request)

    proba = model.predict_proba(df_input)[0]
    classes = model.classes_
    top_idx = np.argsort(proba)[::-1]
    disease = classes[top_idx[0]]
    confidence = float(proba[top_idx[0]])
    risk_level = get_risk_level(confidence)

    if SHAP_AVAILABLE:
        method = "SHAP TreeExplainer"
        class_index = int(np.where(classes == disease)[0][0])
        sv = shap_explainer.shap_values(df_input)
        values = _shap_values_for_class(sv, class_index, df_input.shape[1])
        contribs = zip(df_input.columns.tolist(), values)
    else:
        method = "Importance globale du modèle"
        contribs = zip(features_list, model.feature_importances_)

    ranked = sorted(contribs, key=lambda x: abs(float(x[1])), reverse=True)
    explanation = [
        {"feature": name, "impact": round(float(value), 4)}
        for name, value in ranked[:10]
    ]

    return ExplainResponse(
        disease=disease,
        confidence=round(confidence * 100, 1),
        risk_level=risk_level,
        method=method,
        explanation=explanation,
    )

# ── Prédiction par image ───────────────────────────────────
@app.post("/predict_image")
async def predict_image(file: UploadFile = File(...), zone: str = "Face"):
    contents = await file.read()

    if CNN_AVAILABLE:
        from PIL import Image as PILImage
        import torch
        image = PILImage.open(io_module.BytesIO(contents)).convert('RGB')
        tensor = cnn_transform(image).unsqueeze(0)
        with torch.no_grad():
            outputs = cnn_model_instance(tensor)
            proba = torch.softmax(outputs, dim=1)[0]
            top_idx = torch.argsort(proba, descending=True)
        disease = cnn_classes_list[top_idx[0].item()]
        confidence = float(proba[top_idx[0].item()])
        top3 = [
            {"disease": cnn_classes_list[top_idx[i].item()],
             "confidence": round(float(proba[top_idx[i].item()]) * 100, 1)}
            for i in range(min(3, len(cnn_classes_list)))
        ]
        model_used = "CNN ResNet18"
    else:
        import random
        diseases = model.classes_.tolist()
        disease = random.choice(diseases)
        confidence = round(random.uniform(0.35, 0.75), 2)
        top3 = [
            {"disease": disease, "confidence": round(confidence * 100, 1)},
            {"disease": random.choice(diseases), "confidence": round(random.uniform(10, 25), 1)},
            {"disease": random.choice(diseases), "confidence": round(random.uniform(1, 10), 1)},
        ]
        model_used = "Simulation (CNN non chargé)"

    risk_level = get_risk_level(confidence)
    recommendations = RECOMMENDATIONS.get(disease, RECOMMENDATIONS["default"])

    db = SessionLocal()
    pred = Prediction(
        mode="image", zone=zone, disease=disease,
        confidence=confidence, risk_level=risk_level,
        recommendations=json.dumps(recommendations)
    )
    db.add(pred)
    db.commit()
    db.close()

    return {
        "disease": disease,
        "confidence": round(confidence * 100, 1),
        "risk_level": risk_level,
        "zone": zone,
        "top3": top3,
        "recommendations": recommendations,
        "model": model_used
    }

@app.get("/history")
def get_history(limit: int = 50, email: str = Depends(verify_token)):
    db = SessionLocal()
    query = db.query(Prediction)
    if email:
        query = query.filter(Prediction.user_id == email)
    predictions = query.order_by(Prediction.created_at.desc()).limit(limit).all()
    db.close()
    return [
        {"id": p.id, "disease": p.disease, "confidence": p.confidence,
         "risk_level": p.risk_level, "zone": p.zone, "mode": p.mode,
         "created_at": str(p.created_at)}
        for p in predictions
    ]

@app.get("/stats")
def get_stats(email: str = Depends(verify_token)):
    db = SessionLocal()
    query = db.query(Prediction)
    if email:
        query = query.filter(Prediction.user_id == email)
    predictions = query.all()
    db.close()
    total = len(predictions)
    if total == 0:
        return {"total": 0, "diseases": {}, "risks": {}, "avg_confidence": 0}
    from collections import Counter
    diseases = Counter(p.disease for p in predictions)
    risks = Counter(p.risk_level for p in predictions)
    return {
        "total": total,
        "diseases": dict(diseases.most_common(10)),
        "risks": dict(risks),
        "avg_confidence": round(sum(p.confidence for p in predictions) / total, 1)
    }

@app.post("/generate_pdf")
def generate_pdf_endpoint(data: dict):
    pdf_bytes = generate_report(data)
    return Response(
        content=pdf_bytes, media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=rapport_meddetect.pdf"}
    )

@app.post("/chat")
async def chat(request: dict):
    message = request.get("message", "").lower()
    mode = request.get("mode", "patient")
    if mode == "patient":
        if any(w in message for w in ["traitement", "traiter", "soigner", "guérir"]):
            r = "Le traitement dépend du diagnostic précis. Consultez un dermatologue pour un traitement adapté."
        elif any(w in message for w in ["contagieux", "contamination"]):
            r = "La contagiosité dépend de la maladie. Certaines comme la gale ou l'impétigo sont très contagieuses."
        elif any(w in message for w in ["urgent", "danger", "grave", "mélanome", "cancer"]):
            r = "Si vous suspectez un mélanome, consultez un dermatologue en urgence."
        else:
            r = f"Pour votre question, je recommande de consulter un dermatologue. MedDetect AI aide au diagnostic mais ne remplace pas un avis médical professionnel."
    else:
        r = "Évaluation dermatologique approfondie recommandée avec examen histologique si nécessaire."
    return {"response": r}

@app.get("/metadata")
def get_metadata():
    return {
        "diseases": model.classes_.tolist(),
        "body_areas": BODY_AREAS,
        "symptom_cols": symptom_cols
    }

@app.post("/chatbot")
async def chat_with_bot(request: dict):
    """
    Chatbot médical IA
    Reçoit un message texte et retourne une réponse contextuelle
    """
    message = request.get("message", "")
    user_id = request.get("user_id", "anonymous")
    
    if not message:
        raise HTTPException(status_code=400, detail="Message requis")
    
    # Générer la réponse
    response = chatbot_service.generate_response(message)
    
    # Option : sauvegarder en base de données
    # db.save_conversation(user_id, message, response)
    
    return {
        "response": response,
        "timestamp": datetime.now().isoformat(),
        "user_id": user_id
    }

@app.get("/chatbot/history")
async def get_chat_history(limit: int = 20):
    """
    Récupère l'historique des conversations
    """
    return {
        "conversations": chatbot_service.conversations[-limit:]
    }

@app.delete("/chatbot/history")
async def clear_chat_history():
    """
    Efface l'historique
    """
    chatbot_service.conversations = []
    return {"message": "Historique effacé"}

if __name__ == "__main__":
    create_tables()
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)