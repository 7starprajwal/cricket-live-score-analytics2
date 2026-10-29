import os
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix
)


# ============================================================
# PATHS
# ============================================================

BASE = r"D:\Final_project_cricket_data"

DATA_PATH = os.path.join(
    BASE,
    "features",
    "player_performance_dataset.csv"
)

MODEL_DIR = os.path.join(
    BASE,
    "models"
)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "player_performance_random_forest.joblib"
)

METRICS_PATH = os.path.join(
    MODEL_DIR,
    "player_performance_metrics.json"
)

os.makedirs(MODEL_DIR, exist_ok=True)


# ============================================================
# CONFIG
# ============================================================

RANDOM_STATE = 42

MAX_TRAIN_ROWS = 250_000
MAX_EVAL_ROWS = 100_000


# ============================================================
# START
# ============================================================

print("=" * 70)
print("PLAYER PERFORMANCE PREDICTION")
print("=" * 70)


# ============================================================
# LOAD DATA
# ============================================================

print("\nLoading dataset...")

df = pd.read_csv(
    DATA_PATH,
    low_memory=False
)

print(
    "Rows:",
    f"{len(df):,}"
)

print(
    "Columns:",
    len(df.columns)
)


# ============================================================
# SORT CHRONOLOGICALLY
# ============================================================

print("\nSorting chronologically...")

df["match_date"] = pd.to_datetime(
    df["match_date"],
    errors="coerce"
)

df["match_id"] = (
    df["match_id"]
    .astype(str)
)

df = df.sort_values(
    [
        "match_date",
        "match_id"
    ]
).reset_index(drop=True)


# ============================================================
# CHRONOLOGICAL SPLIT
# ============================================================

print("\nCreating chronological split...")

matches = (
    df[
        [
            "match_id",
            "match_date"
        ]
    ]
    .drop_duplicates(
        "match_id"
    )
    .sort_values(
        "match_date"
    )
    .reset_index(drop=True)
)

total_matches = len(matches)

train_end = int(
    total_matches * 0.50
)

validation_end = int(
    total_matches * 0.70
)

train_match_ids = set(
    matches.iloc[
        :train_end
    ]["match_id"]
)

validation_match_ids = set(
    matches.iloc[
        train_end:validation_end
    ]["match_id"]
)

test_match_ids = set(
    matches.iloc[
        validation_end:
    ]["match_id"]
)


train_df = df[
    df["match_id"].isin(
        train_match_ids
    )
].copy()

validation_df = df[
    df["match_id"].isin(
        validation_match_ids
    )
].copy()

test_df = df[
    df["match_id"].isin(
        test_match_ids
    )
].copy()


print("\nChronological split:")

print(
    "Train matches:",
    f"{len(train_match_ids):,}"
)

print(
    "Validation matches:",
    f"{len(validation_match_ids):,}"
)

print(
    "Test matches:",
    f"{len(test_match_ids):,}"
)

print(
    "Train end:",
    train_df["match_date"].max().date()
)

print(
    "Validation end:",
    validation_df["match_date"].max().date()
)

print(
    "\nRows before sampling:"
)

print(
    "Train:",
    f"{len(train_df):,}"
)

print(
    "Validation:",
    f"{len(validation_df):,}"
)

print(
    "Test:",
    f"{len(test_df):,}"
)


# ============================================================
# STRATIFIED SAMPLE
# ============================================================

def stratified_sample(
    data,
    target,
    max_rows,
    random_state=42
):

    if len(data) <= max_rows:
        return data.copy()

    classes = data[target].unique()

    parts = []

    proportions = (
        data[target]
        .value_counts(
            normalize=True
        )
    )

    for cls in classes:

        class_data = data[
            data[target] == cls
        ]

        n = int(
            max_rows
            * proportions[cls]
        )

        n = max(
            1,
            min(
                n,
                len(class_data)
            )
        )

        parts.append(
            class_data.sample(
                n=n,
                random_state=random_state
            )
        )

    result = pd.concat(
        parts,
        ignore_index=True
    )

    if len(result) > max_rows:

        result = result.sample(
            n=max_rows,
            random_state=random_state
        )

    return result


train_df = stratified_sample(
    train_df,
    "performance_target",
    MAX_TRAIN_ROWS,
    RANDOM_STATE
)

validation_df = stratified_sample(
    validation_df,
    "performance_target",
    MAX_EVAL_ROWS,
    RANDOM_STATE
)

test_df = stratified_sample(
    test_df,
    "performance_target",
    MAX_EVAL_ROWS,
    RANDOM_STATE
)


print("\nRows used:")

print(
    "Train:",
    f"{len(train_df):,}"
)

print(
    "Validation:",
    f"{len(validation_df):,}"
)

print(
    "Test:",
    f"{len(test_df):,}"
)


# ============================================================
# TARGET
# ============================================================

TARGET = "performance_target"


y_train = train_df[TARGET].astype(int)
y_validation = validation_df[TARGET].astype(int)
y_test = test_df[TARGET].astype(int)


print("\nTarget distribution:")

print(
    y_train.value_counts()
)

print(
    "\nTraining positive rate:",
    f"{y_train.mean() * 100:.2f}%"
)

print(
    "Validation positive rate:",
    f"{y_validation.mean() * 100:.2f}%"
)

print(
    "Test positive rate:",
    f"{y_test.mean() * 100:.2f}%"
)


# ============================================================
# FEATURES
# ============================================================

DROP_COLUMNS = [
    "performance_target",

    # Future/outcome information
    "final_batter_score",

    # Identifiers
    "match_id",
    "match_date",
    "innings_number"
]


feature_columns = [
    column
    for column in train_df.columns
    if column not in DROP_COLUMNS
]


X_train = train_df[
    feature_columns
].copy()

X_validation = validation_df[
    feature_columns
].copy()

X_test = test_df[
    feature_columns
].copy()


# ============================================================
# FEATURE TYPES
# ============================================================

categorical_features = [
    column
    for column in feature_columns
    if (
        X_train[column].dtype == "object"
        or str(
            X_train[column].dtype
        ).startswith("string")
    )
]

numeric_features = [
    column
    for column in feature_columns
    if column not in categorical_features
]


print("\nFeature types:")

print(
    "Categorical:",
    len(categorical_features)
)

print(
    "Numeric:",
    len(numeric_features)
)


print("\nCategorical features:")

for column in categorical_features:
    print(
        "  -",
        column
    )


# ============================================================
# CLEAN CATEGORICAL
# ============================================================

print(
    "\nCleaning categorical features..."
)

for column in categorical_features:

    X_train[column] = (
        X_train[column]
        .fillna("Unknown")
        .astype(str)
    )

    X_validation[column] = (
        X_validation[column]
        .fillna("Unknown")
        .astype(str)
    )

    X_test[column] = (
        X_test[column]
        .fillna("Unknown")
        .astype(str)
    )


# ============================================================
# CLEAN NUMERIC
# ============================================================

print(
    "\nCleaning numeric features..."
)

for column in numeric_features:

    X_train[column] = pd.to_numeric(
        X_train[column],
        errors="coerce"
    )

    X_validation[column] = pd.to_numeric(
        X_validation[column],
        errors="coerce"
    )

    X_test[column] = pd.to_numeric(
        X_test[column],
        errors="coerce"
    )

    median = X_train[column].median()

    if pd.isna(median):
        median = 0

    X_train[column] = (
        X_train[column]
        .fillna(median)
    )

    X_validation[column] = (
        X_validation[column]
        .fillna(median)
    )

    X_test[column] = (
        X_test[column]
        .fillna(median)
    )


# ============================================================
# PREPROCESSING
# ============================================================

print(
    "\nCreating preprocessing pipeline..."
)

preprocessor = ColumnTransformer(
    transformers=[

        (
            "categorical",

            OneHotEncoder(
                handle_unknown="ignore",
                sparse_output=True,
                dtype=np.float32
            ),

            categorical_features
        ),

        (
            "numeric",
            "passthrough",
            numeric_features
        )
    ]
)


# ============================================================
# ENCODE
# ============================================================

print(
    "\nEncoding training data..."
)

X_train_encoded = (
    preprocessor.fit_transform(
        X_train
    )
)

print(
    "Training shape:",
    X_train_encoded.shape
)


print(
    "\nEncoding validation data..."
)

X_validation_encoded = (
    preprocessor.transform(
        X_validation
    )
)

print(
    "Validation shape:",
    X_validation_encoded.shape
)


print(
    "\nEncoding test data..."
)

X_test_encoded = (
    preprocessor.transform(
        X_test
    )
)

print(
    "Test shape:",
    X_test_encoded.shape
)


# ============================================================
# MODEL
# ============================================================

print(
    "\nCreating Random Forest..."
)

model = RandomForestClassifier(

    n_estimators=150,

    max_depth=20,

    min_samples_leaf=3,

    max_features="sqrt",

    class_weight="balanced",

    random_state=RANDOM_STATE,

    n_jobs=-1
)


# ============================================================
# TRAIN
# ============================================================

print("\n" + "=" * 70)
print("TRAINING PLAYER PERFORMANCE MODEL")
print("=" * 70)

model.fit(
    X_train_encoded,
    y_train
)

print(
    "\nTraining completed."
)


# ============================================================
# EVALUATION
# ============================================================

def evaluate_model(
    name,
    X,
    y
):

    probabilities = (
        model
        .predict_proba(X)[:, 1]
    )

    # Standard threshold
    predictions = (
        probabilities >= 0.50
    ).astype(int)

    accuracy = accuracy_score(
        y,
        predictions
    )

    precision = precision_score(
        y,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        y,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        y,
        predictions,
        zero_division=0
    )

    auc = roc_auc_score(
        y,
        probabilities
    )

    cm = confusion_matrix(
        y,
        predictions
    )

    print("\n" + "=" * 70)
    print(name)
    print("=" * 70)

    print(
        f"Accuracy  : {accuracy:.4f}"
    )

    print(
        f"Precision : {precision:.4f}"
    )

    print(
        f"Recall    : {recall:.4f}"
    )

    print(
        f"F1        : {f1:.4f}"
    )

    print(
        f"ROC-AUC   : {auc:.4f}"
    )

    print("\nConfusion Matrix:")

    print(cm)

    return {
        "accuracy": float(accuracy),
        "precision": float(precision),
        "recall": float(recall),
        "f1": float(f1),
        "roc_auc": float(auc),
        "confusion_matrix": cm.tolist()
    }


validation_metrics = evaluate_model(
    "VALIDATION RESULTS",
    X_validation_encoded,
    y_validation
)

test_metrics = evaluate_model(
    "TEST RESULTS",
    X_test_encoded,
    y_test
)


# ============================================================
# SAVE MODEL
# ============================================================

print(
    "\nSaving model..."
)

artifact = {

    "model": model,

    "preprocessor": preprocessor,

    "feature_columns": feature_columns,

    "categorical_features":
        categorical_features,

    "numeric_features":
        numeric_features,

    "target":
        TARGET,

    "target_description":
        "1 = batter scores 50+ runs, 0 = below 50"
}


joblib.dump(
    artifact,
    MODEL_PATH
)


# ============================================================
# SAVE METRICS
# ============================================================

metrics = {

    "model":
        "Player Performance Random Forest",

    "target":
        "50+ runs",

    "train_rows":
        int(len(train_df)),

    "validation_rows":
        int(len(validation_df)),

    "test_rows":
        int(len(test_df)),

    "train_positive_rate":
        float(y_train.mean()),

    "validation_positive_rate":
        float(y_validation.mean()),

    "test_positive_rate":
        float(y_test.mean()),

    "validation":
        validation_metrics,

    "test":
        test_metrics
}


with open(
    METRICS_PATH,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        metrics,
        file,
        indent=2
    )


# ============================================================
# COMPLETE
# ============================================================

print("\n" + "=" * 70)
print("PLAYER PERFORMANCE MODEL COMPLETE")
print("=" * 70)

print("\nModel saved:")
print(MODEL_PATH)

print("\nMetrics saved:")
print(METRICS_PATH)

print("\nDone.")