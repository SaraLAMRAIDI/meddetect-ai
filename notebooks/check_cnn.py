import torch
import torch.nn as nn
from torchvision import models
import joblib

print("Chargement cnn_classes.pkl...")
cnn_classes = joblib.load('../models/cnn_classes.pkl')
print(f"Nombre de classes : {len(cnn_classes)}")
print(f"Exemples : {cnn_classes[:5]}")

print("\nTest architecture ResNet18 simple...")
try:
    m = models.resnet18(pretrained=False)
    m.fc = nn.Linear(m.fc.in_features, len(cnn_classes))
    state = torch.load('../models/cnn_model.pt', map_location='cpu')
    m.load_state_dict(state)
    m.eval()
    print("ResNet18 simple fc → OK ✓")
    print("ARCHITECTURE = resnet18_simple")
except Exception as e:
    print(f"ResNet18 simple → FAIL : {e}")

    print("\nTest architecture ResNet18 Sequential...")
    try:
        m = models.resnet18(pretrained=False)
        m.fc = nn.Sequential(
            nn.Linear(m.fc.in_features, 256),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(256, len(cnn_classes))
        )
        state = torch.load('../models/cnn_model.pt', map_location='cpu')
        m.load_state_dict(state)
        m.eval()
        print("ResNet18 Sequential → OK ✓")
        print("ARCHITECTURE = resnet18_sequential")
    except Exception as e2:
        print(f"ResNet18 Sequential → FAIL : {e2}")

        print("\nTest architecture ResNet50...")
        try:
            m = models.resnet50(pretrained=False)
            m.fc = nn.Linear(m.fc.in_features, len(cnn_classes))
            state = torch.load('../models/cnn_model.pt', map_location='cpu')
            m.load_state_dict(state)
            m.eval()
            print("ResNet50 simple → OK ✓")
            print("ARCHITECTURE = resnet50_simple")
        except Exception as e3:
            print(f"ResNet50 → FAIL : {e3}")
            print("\nDemande à ta collègue l'architecture exacte.")