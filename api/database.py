from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import re
import os
from dotenv import load_dotenv

load_dotenv()

# Les identifiants sont lus depuis le fichier .env (non versionné)
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+mysqlconnector://root:password@localhost/meddetect"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(255))
    age = Column(Integer, nullable=True)
    gender = Column(String(50), nullable=True)
    skin_type = Column(String(50), nullable=True)
    poids = Column(Float, nullable=True)
    taille = Column(Float, nullable=True)
    antecedents = Column(Text, nullable=True)
    allergies = Column(Text, nullable=True)
    medicaments = Column(Text, nullable=True)
    exposition_soleil = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Prediction(Base):
    __tablename__ = "predictions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(255), default="anonymous")
    mode = Column(String(50))
    zone = Column(String(100), nullable=True)
    symptoms = Column(Text, nullable=True)
    disease = Column(String(255))
    confidence = Column(Float)
    risk_level = Column(String(50))
    recommendations = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

def is_valid_email(email: str) -> bool:
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("Tables créées !")

if __name__ == "__main__":
    create_tables()