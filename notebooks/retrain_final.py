import pandas as pd
import joblib
import os
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.metrics import accuracy_score, classification_report

X = pd.read_csv("../data/dataset_processed.csv")
y = joblib.load("../data/labels.pkl")

print("Dataset:", X.shape)
print("Classes:", len(y.unique()))

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

model = RandomForestClassifier(
    n_estimators=500,
    max_depth=25,
    min_samples_split=4,
    min_samples_leaf=2,
    max_features='sqrt',
    class_weight='balanced_subsample',
    bootstrap=True,
    n_jobs=-1,
    random_state=42
)

model.fit(X_train, y_train)

y_pred = model.predict(X_test)
acc = accuracy_score(y_test, y_pred)
print(f"\nAccuracy: {acc:.4f} ({acc*100:.2f}%)")
print("\nClassification Report:")
print(classification_report(y_test, y_pred))

# Cross-validation correcte — sur le même split train/test
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
scores = cross_val_score(model, X_train, y_train, cv=cv, scoring='accuracy', n_jobs=-1)
print(f"\nCV Accuracy (train only): {scores.mean():.4f} ± {scores.std():.4f}")

feat_imp = pd.DataFrame({
    "feature": X.columns,
    "importance": model.feature_importances_
}).sort_values(by="importance", ascending=False)
print("\nTop features:")
print(feat_imp.head(15))

os.makedirs("../models", exist_ok=True)
joblib.dump(model, "../models/disease_model.pkl")
joblib.dump(X.columns.tolist(), "../models/features_list.pkl")
joblib.dump(list(y.unique()), "../models/diseases_list.pkl")
print("\nModel saved successfully.")