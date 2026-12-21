# 🩺 MedDetect AI

> Plateforme de détection dermatologique assistée par Intelligence Artificielle : analyse par **symptômes** (Machine Learning) et par **image de lésion cutanée** (Deep Learning), avec diagnostic préliminaire, recommandations et export PDF.

Projet réalisé dans le cadre de la filière **Ingénierie des Données et Intelligence Artificielle** — École Nationale des Sciences Appliquées de Safi (Université Cadi Ayyad), Département Informatique — A.U. 2025/2026.

---

## 📑 Sommaire
- [Présentation](#-présentation)
- [Fonctionnalités](#-fonctionnalités)
- [Architecture](#-architecture)
- [Technologies](#-technologies)
- [Structure du projet](#-structure-du-projet)
- [Installation](#-installation)
- [Lancement](#-lancement)
- [API — Endpoints principaux](#-api--endpoints-principaux)
- [Modèles d'IA](#-modèles-dia)
- [Auteurs & répartition du travail](#-auteurs--répartition-du-travail)
- [⚠️ Avertissement médical](#️-avertissement-médical)

---

## 🎯 Présentation

Les maladies dermatologiques touchent une large part de la population, alors que l'accès aux dermatologues reste parfois limité (délais, coût). **MedDetect AI** propose un **pré-diagnostic intelligent** qui :

- analyse les **symptômes** saisis par l'utilisateur (Random Forest) ;
- analyse une **photo de lésion** (CNN ResNet18) ;
- fournit un **niveau de risque**, des **recommandations** et un **rapport PDF**.

> Ce n'est **pas** un dispositif médical : c'est une aide à l'orientation qui ne remplace en aucun cas un avis médical professionnel.

---

## ✨ Fonctionnalités

- **Authentification** par e-mail / mot de passe (JWT).
- **Analyse par symptômes** : 14 symptômes binaires + 7 features cliniques → prédiction parmi **50 maladies**.
- **Analyse par image** : classification CNN (ResNet18) avec **Top-3 diagnostics** et niveau de confiance.
- **Recommandations personnalisées** par maladie.
- **Historique** des prédictions de l'utilisateur et **statistiques globales**.
- **Génération de rapport PDF** (ReportLab).
- **Chatbot médical** basé sur des règles d'intention (déterministe, sans API externe).

---

## 🏗️ Architecture

Le système est organisé en trois blocs :

| Couche | Technologies | Rôle |
|---|---|---|
| **Présentation** | React 18 (Create React App) | Interface web (9 pages), JWT en localStorage |
| **Backend / API** | FastAPI · SQLAlchemy · MySQL · JWT | API REST, persistance, génération PDF |
| **IA / Données** | scikit-learn · PyTorch · pandas | Random Forest (symptômes) + CNN ResNet18 (images) + pipeline ETL |

Flux de bout en bout :
`React` ➜ `FastAPI (JWT)` ➜ `Random Forest / CNN` ➜ `MySQL` ➜ `diagnostic + recommandations + PDF`.

---

## 🧰 Technologies

- **Frontend** : React 18, React Router, Context API, Axios, CSS.
- **Backend** : Python, FastAPI, Uvicorn, SQLAlchemy, MySQL (`mysql-connector-python`), PyJWT, ReportLab, python-dotenv.
- **IA / Data** : scikit-learn (RandomForest), PyTorch / torchvision (ResNet18), pandas, NumPy, joblib.

---

## 📂 Structure du projet

```
meddetect-ai/
├── api/                     # Backend FastAPI
│   ├── main.py              # Application + endpoints REST
│   ├── database.py          # Modèles SQLAlchemy (users, predictions)
│   ├── chatbot_service.py   # Chatbot médical (règles d'intention)
│   └── pdf_generator.py     # Génération des rapports PDF
├── frontend/meddetect/      # Application React
│   └── src/                 # Pages, composants, contexte
├── data/                    # Dataset dermatologique (50 maladies)
├── models/                  # Modèles entraînés (non versionnés)
├── notebooks/               # ETL + entraînement
│   ├── pipeline_etl.py      # Pipeline Bronze → Silver → Gold
│   ├── retrain_final.py     # Entraînement du Random Forest
│   ├── check_cnn.py         # Vérification du modèle CNN
│   ├── test_model.py        # Test du modèle symptômes
│   └── test_image.py        # Test du modèle image
├── requirements.txt
├── .env.example
└── README.md
```

---

## ⚙️ Installation

### Prérequis
- Python 3.10+
- Node.js 18+
- MySQL (serveur accessible en local)

### 1. Cloner le dépôt
```bash
git clone https://github.com/SaraLAMRAIDI/meddetect-ai.git
cd meddetect-ai
```

### 2. Backend
```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Configuration
```bash
copy .env.example .env     # Windows
# cp .env.example .env     # Linux / macOS
```
Puis renseigner dans `.env` :
```
DATABASE_URL=mysql+mysqlconnector://root:VOTRE_MOT_DE_PASSE@localhost/meddetect
SECRET_KEY=une_chaine_secrete_aleatoire
```

### 4. Base de données
Créer la base (les tables sont créées automatiquement au démarrage de l'API) :
```sql
CREATE DATABASE meddetect CHARACTER SET utf8mb4;
```

### 5. Modèles d'IA
Les fichiers `models/*.pkl` et `models/cnn_model.pt` ne sont **pas versionnés** (volumineux).
Pour les régénérer :
```bash
cd notebooks
python pipeline_etl.py    # ETL + features
python retrain_final.py   # entraîne le Random Forest
```
> Sans ces fichiers, l'API ne peut pas démarrer (le modèle symptômes est chargé au lancement).
> Le CNN est **optionnel** : s'il est absent, `/predict_image` bascule automatiquement en mode démonstration.

### 6. Frontend
```bash
cd frontend/meddetect
npm install
```

---

## ▶️ Lancement

**Backend** (à lancer depuis le dossier `api/`, car les modules internes y sont importés en direct) :
```bash
cd api
uvicorn main:app --reload --port 8000
```
Documentation interactive : http://localhost:8000/docs

**Frontend** :
```bash
cd frontend/meddetect
npm start
```
→ http://localhost:3000

---

## 🔌 API — Endpoints principaux

| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Inscription |
| POST | `/auth/login` | Connexion (retourne un JWT) |
| GET | `/auth/me` | Profil de l'utilisateur connecté |
| POST | `/auth/update` | Mise à jour du profil |
| POST | `/predict_symptoms` | Prédiction par symptômes (Random Forest) |
| POST | `/predict_image` | Prédiction par image (CNN ResNet18) |
| GET | `/history` | Historique des prédictions |
| GET | `/stats` | Statistiques |
| POST | `/generate_pdf` | Génération du rapport PDF |
| POST | `/chatbot` | Chatbot médical |
| GET / DELETE | `/chatbot/history` | Historique du chatbot |

---

## 🤖 Modèles d'IA

**Random Forest — analyse par symptômes**
- 27 features : 14 symptômes binaires + 7 features cliniques + 6 features dérivées (`symptom_sum`, `risk_score`, …).
- Entraîné sur le dataset dermatologique (50 maladies).

**CNN ResNet18 — analyse par image**
- Réseau résiduel à 18 couches, transfer learning depuis ImageNet.
- Entrée 224×224, normalisation ImageNet.
- Sortie : Top-3 des catégories dermatologiques + confiance.

---

## 👥 Auteurs & répartition du travail

| Membre | Domaine |
|---|---|
| **LAMRAIDI Sara** | Backend FastAPI (API REST, JWT) · Base de données MySQL · Chatbot médical · Pipeline ETL & préparation des données · Rapport et présentation |
| **EDDOUS Yasmine** | Frontend React & modèles d'IA (Random Forest, CNN ResNet18) |
| **ISSIMOR Khaoula** | Frontend React & modèles d'IA (Random Forest, CNN ResNet18) |

**Encadrement :** Prof. LAKHEL Elhassan — Département Informatique, ENSA Safi.

---

## ⚠️ Avertissement médical

MedDetect AI est un **projet académique** de démonstration. Les prédictions fournies sont **indicatives** et ne constituent en aucun cas un **diagnostic médical**. En cas de symptôme cutané, consultez un dermatologue.
