import os
import json

import numpy as np
import pandas as pd
import joblib

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)


# ============================================================
# CONFIGURATION
# ============================================================

DATA_PATH = (
    r"D:\Final_project_cricket_data\features"
    r"\bowler_wicket_risk_dataset.csv"
)

METADATA_PATH = (
    r"D:\Final_project_cricket_data\features"
    r"\match_metadata.csv"
)

MODEL_DIR = (
    r"D:\Final_project_cricket_data\models"
)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "bowler_wicket_risk_random_forest.joblib"
)

METRICS_PATH = os.path.join(
    MODEL_DIR,
    "bowler_wicket_risk_metrics.json"
)

TARGET = "target_wicket_next_12"

MAX_TRAIN_ROWS = 1_500_000
MAX_EVAL_ROWS = 300_000

RANDOM_STATE = 42


# ============================================================
# CREATE MODEL DIRECTORY
# ============================================================

os.makedirs(
    MODEL_DIR,
    exist_ok=True
)


# ============================================================
# HEADER
# ============================================================

print("=" * 70)
print("BOWLER WICKET PROBABILITY MODEL TRAINING")
print("=" * 70)


# ============================================================
# STRATIFIED SAMPLING
# ============================================================

def stratified_sample(
    df,
    n,
    target_column,
    random_state=42
):
    """
    Stratified sampling without pandas sample(stratify=...).

    Keeps approximately the same positive/negative class
    distribution as the original dataframe.
    """

    if len(df) <= n:
        return df.copy()

    positive = df[
        df[target_column] == 1
    ]

    negative = df[
        df[target_column] == 0
    ]

    positive_ratio = (
        len(positive) / len(df)
    )

    positive_n = int(
        round(n * positive_ratio)
    )

    negative_n = n - positive_n

    positive_n = min(
        positive_n,
        len(positive)
    )

    negative_n = min(
        negative_n,
        len(negative)
    )

    positive_sample = positive.sample(
        n=positive_n,
        random_state=random_state,
    )

    negative_sample = negative.sample(
        n=negative_n,
        random_state=random_state,
    )

    result = pd.concat(
        [
            positive_sample,
            negative_sample,
        ],
        ignore_index=True,
    )

    result = result.sample(
        frac=1.0,
        random_state=random_state,
    ).reset_index(
        drop=True
    )

    return result


# ============================================================
# LOAD MATCH METADATA
# ============================================================

print()
print("Loading match metadata...")

metadata = pd.read_csv(
    METADATA_PATH,
    usecols=[
        "match_id",
        "match_date",
    ],
    low_memory=False,
)

metadata["match_date"] = pd.to_datetime(
    metadata["match_date"],
    errors="coerce",
)

metadata = metadata.dropna(
    subset=["match_date"]
)

metadata = metadata.drop_duplicates(
    subset=["match_id"]
)

print(
    f"Metadata matches: "
    f"{len(metadata):,}"
)

print(
    f"Date range: "
    f"{metadata['match_date'].min().date()} "
    f"to "
    f"{metadata['match_date'].max().date()}"
)


# ============================================================
# CHRONOLOGICAL MATCH SPLIT
# ============================================================

print()
print(
    "Creating chronological "
    "train/validation/test split..."
)

sorted_matches = (
    metadata
    .sort_values(
        [
            "match_date",
            "match_id",
        ]
    )
    .reset_index(drop=True)
)

n_matches = len(
    sorted_matches
)

# 50% train
# 20% validation
# 30% test

train_end = int(
    n_matches * 0.50
)

validation_end = int(
    n_matches * 0.70
)

sorted_matches["split"] = "test"

sorted_matches.loc[
    :train_end - 1,
    "split"
] = "train"

sorted_matches.loc[
    train_end:validation_end - 1,
    "split"
] = "validation"


# ============================================================
# SPLIT INFORMATION
# ============================================================

train_match_count = int(
    (
        sorted_matches["split"]
        == "train"
    ).sum()
)

validation_match_count = int(
    (
        sorted_matches["split"]
        == "validation"
    ).sum()
)

test_match_count = int(
    (
        sorted_matches["split"]
        == "test"
    ).sum()
)

print()
print("Chronological split:")

print(
    f"Train matches:      "
    f"{train_match_count:,}"
)

print(
    f"Validation matches: "
    f"{validation_match_count:,}"
)

print(
    f"Test matches:       "
    f"{test_match_count:,}"
)


train_matches = set(
    sorted_matches.loc[
        sorted_matches["split"] == "train",
        "match_id",
    ]
)

validation_matches = set(
    sorted_matches.loc[
        sorted_matches["split"] == "validation",
        "match_id",
    ]
)

test_matches = set(
    sorted_matches.loc[
        sorted_matches["split"] == "test",
        "match_id",
    ]
)


print()
print(
    "Train end date:      "
    f"{sorted_matches.iloc[train_end - 1]['match_date'].date()}"
)

print(
    "Validation end date: "
    f"{sorted_matches.iloc[validation_end - 1]['match_date'].date()}"
)


# ============================================================
# LOAD BOWLER WICKET RISK DATASET
# ============================================================

print()
print(
    "Loading bowler wicket risk dataset..."
)

df = pd.read_csv(
    DATA_PATH,
    low_memory=False,
)

print(
    f"Loaded rows: "
    f"{len(df):,}"
)

print(
    f"Loaded columns: "
    f"{len(df.columns)}"
)


# ============================================================
# ASSIGN CHRONOLOGICAL SPLITS
# ============================================================

print()
print(
    "Assigning rows to "
    "chronological splits..."
)

df["split"] = np.where(
    df["match_id"].isin(
        train_matches
    ),
    "train",
    np.where(
        df["match_id"].isin(
            validation_matches
        ),
        "validation",
        "test",
    ),
)


# ============================================================
# CREATE SPLIT DATAFRAMES
# ============================================================

train_df = df[
    df["split"] == "train"
].copy()

validation_df = df[
    df["split"] == "validation"
].copy()

test_df = df[
    df["split"] == "test"
].copy()


# ============================================================
# ROW COUNTS BEFORE SAMPLING
# ============================================================

print()
print("Rows before sampling:")

print(
    f"Train:      "
    f"{len(train_df):,}"
)

print(
    f"Validation: "
    f"{len(validation_df):,}"
)

print(
    f"Test:       "
    f"{len(test_df):,}"
)


# ============================================================
# STRATIFIED SAMPLING
# ============================================================

if len(train_df) > MAX_TRAIN_ROWS:

    train_df = stratified_sample(
        train_df,
        MAX_TRAIN_ROWS,
        TARGET,
        RANDOM_STATE,
    )


if len(validation_df) > MAX_EVAL_ROWS:

    validation_df = stratified_sample(
        validation_df,
        MAX_EVAL_ROWS,
        TARGET,
        RANDOM_STATE,
    )


if len(test_df) > MAX_EVAL_ROWS:

    test_df = stratified_sample(
        test_df,
        MAX_EVAL_ROWS,
        TARGET,
        RANDOM_STATE,
    )


# ============================================================
# ROW COUNTS AFTER SAMPLING
# ============================================================

print()
print(
    "Rows used for "
    "training/evaluation:"
)

print(
    f"Train:      "
    f"{len(train_df):,}"
)

print(
    f"Validation: "
    f"{len(validation_df):,}"
)

print(
    f"Test:       "
    f"{len(test_df):,}"
)


# ============================================================
# TARGET DISTRIBUTION
# ============================================================

print()
print(
    "Training target distribution:"
)

print(
    train_df[
        TARGET
    ].value_counts()
    .sort_index()
)

print()
print(
    "Training positive rate: "
    f"{train_df[TARGET].mean():.4%}"
)

print(
    "Validation positive rate: "
    f"{validation_df[TARGET].mean():.4%}"
)

print(
    "Test positive rate: "
    f"{test_df[TARGET].mean():.4%}"
)


# ============================================================
# FEATURE COLUMNS
# ============================================================

EXCLUDED_COLUMNS = {
    TARGET,
    "split",
    "match_id",
}

feature_columns = [
    column
    for column in df.columns
    if column not in EXCLUDED_COLUMNS
]


# ============================================================
# EXPLICIT CATEGORICAL FEATURES
# ============================================================

print()
print(
    "Detecting feature types..."
)

# IMPORTANT:
# These columns contain text values such as:
# T20
# ODI
# Test
# player names
# team names
# venue names
# city names
#
# They MUST be treated as categorical features.

categorical_features = [
    "match_type",
    "season",
    "city",
    "venue",
    "gender",
    "team_type",
    "team",
    "opposition",
    "batter",
    "bowler",
]


# Keep only columns that actually exist.
categorical_features = [
    column
    for column in categorical_features
    if column in feature_columns
]


# Everything else is numeric.
numeric_features = [
    column
    for column in feature_columns
    if column not in categorical_features
]


print(
    f"Categorical features: "
    f"{len(categorical_features)}"
)

print(
    f"Numeric features:     "
    f"{len(numeric_features)}"
)

print()
print(
    "Categorical columns:"
)

for column in categorical_features:
    print(
        f"  - {column}"
    )


# ============================================================
# CLEAN CATEGORICAL FEATURES
# ============================================================

print()
print(
    "Cleaning categorical features..."
)

for column in categorical_features:

    train_df[column] = (
        train_df[column]
        .fillna("Unknown")
        .astype(str)
    )

    validation_df[column] = (
        validation_df[column]
        .fillna("Unknown")
        .astype(str)
    )

    test_df[column] = (
        test_df[column]
        .fillna("Unknown")
        .astype(str)
    )


# ============================================================
# CLEAN NUMERIC FEATURES
# ============================================================

print()
print(
    "Cleaning numeric features..."
)

for column in numeric_features:

    train_df[column] = pd.to_numeric(
        train_df[column],
        errors="coerce",
    )

    validation_df[column] = pd.to_numeric(
        validation_df[column],
        errors="coerce",
    )

    test_df[column] = pd.to_numeric(
        test_df[column],
        errors="coerce",
    )


# ------------------------------------------------------------
# Fill numeric missing values using training medians
# ------------------------------------------------------------

numeric_medians = (
    train_df[numeric_features]
    .median()
)

train_df[numeric_features] = (
    train_df[numeric_features]
    .fillna(numeric_medians)
)

validation_df[numeric_features] = (
    validation_df[numeric_features]
    .fillna(numeric_medians)
)

test_df[numeric_features] = (
    test_df[numeric_features]
    .fillna(numeric_medians)
)


# ============================================================
# PREPROCESSING PIPELINE
# ============================================================

print()
print(
    "Creating preprocessing "
    "pipeline..."
)

preprocessor = ColumnTransformer(
    transformers=[
        (
            "categorical",
            OneHotEncoder(
                handle_unknown="ignore",
                sparse_output=True,
                dtype=np.float32,
            ),
            categorical_features,
        ),
        (
            "numeric",
            "passthrough",
            numeric_features,
        ),
    ]
)


# ============================================================
# CREATE X AND Y
# ============================================================

X_train = train_df[
    feature_columns
]

y_train = train_df[
    TARGET
].astype(int)

X_validation = validation_df[
    feature_columns
]

y_validation = validation_df[
    TARGET
].astype(int)

X_test = test_df[
    feature_columns
]

y_test = test_df[
    TARGET
].astype(int)


# ============================================================
# ENCODE TRAINING DATA
# ============================================================

print()
print(
    "Encoding training data..."
)

X_train_encoded = (
    preprocessor.fit_transform(
        X_train
    )
)

print(
    "Encoded training shape:",
    X_train_encoded.shape
)


# ============================================================
# ENCODE VALIDATION DATA
# ============================================================

print()
print(
    "Encoding validation data..."
)

X_validation_encoded = (
    preprocessor.transform(
        X_validation
    )
)

print(
    "Encoded validation shape:",
    X_validation_encoded.shape
)


# ============================================================
# ENCODE TEST DATA
# ============================================================

print()
print(
    "Encoding test data..."
)

X_test_encoded = (
    preprocessor.transform(
        X_test
    )
)

print(
    "Encoded test shape:",
    X_test_encoded.shape
)


# ============================================================
# RANDOM FOREST CLASSIFIER
# ============================================================

print()
print(
    "Creating Random Forest classifier..."
)

model = RandomForestClassifier(
    n_estimators=50,
    max_depth=18,
    min_samples_leaf=5,
    max_features="sqrt",
    class_weight="balanced_subsample",
    random_state=RANDOM_STATE,
    n_jobs=-1,
)


# ============================================================
# TRAIN MODEL
# ============================================================

print()
print("=" * 70)
print("TRAINING MODEL")
print("=" * 70)

print()
print(
    "Training Random Forest..."
)

model.fit(
    X_train_encoded,
    y_train,
)

print()
print(
    "Training completed."
)


# ============================================================
# VALIDATION PREDICTIONS
# ============================================================

print()
print(
    "Generating validation predictions..."
)

validation_probability = (
    model.predict_proba(
        X_validation_encoded
    )[:, 1]
)

validation_prediction = (
    validation_probability >= 0.50
).astype(int)


# ============================================================
# TEST PREDICTIONS
# ============================================================

print()
print(
    "Generating test predictions..."
)

test_probability = (
    model.predict_proba(
        X_test_encoded
    )[:, 1]
)

test_prediction = (
    test_probability >= 0.50
).astype(int)


# ============================================================
# METRICS FUNCTION
# ============================================================

def calculate_metrics(
    y_true,
    prediction,
    probability,
):

    matrix = confusion_matrix(
        y_true,
        prediction,
        labels=[0, 1],
    )

    tn = int(
        matrix[0, 0]
    )

    fp = int(
        matrix[0, 1]
    )

    fn = int(
        matrix[1, 0]
    )

    tp = int(
        matrix[1, 1]
    )

    return {
        "accuracy": float(
            accuracy_score(
                y_true,
                prediction,
            )
        ),

        "precision": float(
            precision_score(
                y_true,
                prediction,
                zero_division=0,
            )
        ),

        "recall": float(
            recall_score(
                y_true,
                prediction,
                zero_division=0,
            )
        ),

        "f1": float(
            f1_score(
                y_true,
                prediction,
                zero_division=0,
            )
        ),

        "roc_auc": float(
            roc_auc_score(
                y_true,
                probability,
            )
        ),

        "true_negative": tn,
        "false_positive": fp,
        "false_negative": fn,
        "true_positive": tp,
    }


# ============================================================
# CALCULATE METRICS
# ============================================================

validation_metrics = calculate_metrics(
    y_validation,
    validation_prediction,
    validation_probability,
)

test_metrics = calculate_metrics(
    y_test,
    test_prediction,
    test_probability,
)


# ============================================================
# MODEL RESULTS
# ============================================================

print()
print("=" * 70)
print(
    "MODEL RESULTS"
)
print("=" * 70)


# ------------------------------------------------------------
# VALIDATION
# ------------------------------------------------------------

print()
print(
    "Validation:"
)

print(
    f"Accuracy  : "
    f"{validation_metrics['accuracy']:.4f}"
)

print(
    f"Precision : "
    f"{validation_metrics['precision']:.4f}"
)

print(
    f"Recall    : "
    f"{validation_metrics['recall']:.4f}"
)

print(
    f"F1        : "
    f"{validation_metrics['f1']:.4f}"
)

print(
    f"ROC-AUC   : "
    f"{validation_metrics['roc_auc']:.4f}"
)

print()
print(
    "Confusion Matrix:"
)

print(
    confusion_matrix(
        y_validation,
        validation_prediction,
    )
)


# ------------------------------------------------------------
# TEST
# ------------------------------------------------------------

print()
print(
    "Test:"
)

print(
    f"Accuracy  : "
    f"{test_metrics['accuracy']:.4f}"
)

print(
    f"Precision : "
    f"{test_metrics['precision']:.4f}"
)

print(
    f"Recall    : "
    f"{test_metrics['recall']:.4f}"
)

print(
    f"F1        : "
    f"{test_metrics['f1']:.4f}"
)

print(
    f"ROC-AUC   : "
    f"{test_metrics['roc_auc']:.4f}"
)

print()
print(
    "Confusion Matrix:"
)

print(
    confusion_matrix(
        y_test,
        test_prediction,
    )
)


# ============================================================
# SAVE MODEL
# ============================================================

print()
print(
    "Saving model..."
)

artifact = {
    "model": model,

    "preprocessor": preprocessor,

    "feature_columns": feature_columns,

    "categorical_features": categorical_features,

    "numeric_features": numeric_features,

    "target": TARGET,

    "target_definition": (
        "Bowler takes a wicket during the "
        "current delivery or next 12 legal deliveries"
    ),
}


joblib.dump(
    artifact,
    MODEL_PATH,
)


# ============================================================
# SAVE METRICS
# ============================================================

metrics_output = {
    "model": "RandomForestClassifier",

    "target": TARGET,

    "target_definition": (
        "Bowler takes a wicket during the "
        "current delivery or next 12 legal deliveries"
    ),

    "train_matches": train_match_count,

    "validation_matches": validation_match_count,

    "test_matches": test_match_count,

    "train_rows": len(train_df),

    "validation_rows": len(
        validation_df
    ),

    "test_rows": len(
        test_df
    ),

    "train_positive_rate": float(
        y_train.mean()
    ),

    "validation_positive_rate": float(
        y_validation.mean()
    ),

    "test_positive_rate": float(
        y_test.mean()
    ),

    "validation": validation_metrics,

    "test": test_metrics,
}


with open(
    METRICS_PATH,
    "w",
    encoding="utf-8",
) as file:

    json.dump(
        metrics_output,
        file,
        indent=4,
    )


# ============================================================
# COMPLETE
# ============================================================

print()
print("=" * 70)
print(
    "BOWLER WICKET PROBABILITY "
    "MODEL TRAINING COMPLETE"
)
print("=" * 70)

print()
print(
    "Model saved to:"
)

print(
    MODEL_PATH
)

print()
print(
    "Metrics saved to:"
)

print(
    METRICS_PATH
)