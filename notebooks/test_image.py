import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import joblib
import os

print("START TEST...")

# ── PATH ─────────────────────────────
MODEL_PATH = "../models/cnn_model.pt"
CLASSES_PATH = "../models/cnn_classes.pkl"

# ── LOAD CLASSES ─────────────────────
classes = joblib.load(CLASSES_PATH)

# ── LOAD MODEL ───────────────────────
model = models.resnet18(weights=None)

model.fc = nn.Sequential(
    nn.Linear(model.fc.in_features, 256),
    nn.ReLU(),
    nn.Dropout(0.3),
    nn.Linear(256, len(classes))
)

model.load_state_dict(torch.load(MODEL_PATH, map_location="cpu"))
model.eval()

# ── TRANSFORM ────────────────────────
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406],
                         [0.229, 0.224, 0.225])
])

# ── IMAGE USER (IMPORTANT) ───────────
image_path = "test.jpg"   # 👈 elle met n'importe quelle image ici

image = Image.open(image_path).convert("RGB")
image = transform(image).unsqueeze(0)

# ── PREDICTION ───────────────────────
with torch.no_grad():
    output = model(image)
    probs = torch.softmax(output, dim=1)[0]

    top_idx = torch.argmax(probs).item()

print("Prediction :", classes[top_idx])
print("Confidence :", round(float(probs[top_idx]) * 100, 2), "%")