import os
import json
import gc

import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# ============================================================
# PATHS
# ============================================================

DATASET_PATH = (
    r"D:\Final_project_cricket_data\features"
    r"\batter_score_dataset.csv"
)

MODEL_PATH = (
    r"D:\Final_project_cricket_data\models"
    r"\batter_score_random_forest.joblib"
)

METRICS_PATH = (
    r"D:\Final_project_cricket_data\models"
    r"\batter_score_metrics.json"
)


# ============================================================
# CONFIGURATION
# ============================================================

RANDOM_STATE = 42

N_ESTIMATORS = 50
MAX_DEPTH = 18
MIN_SAMPLES_LEAF = 5

MAX_TRAIN_ROWS = 1_500_000
MAX_EVAL_ROWS = 300_000


# ============================================================
# COLUMNS
# ============================================================

TARGET_COLUMN = "final_batter_score"


CATEGORICAL_COLUMNS = [
    "match_type",
    "season",
    "gender",
    "team_type",
    "team",
    "opposition",
    "actual_delivery",
    "batter",
    "bowler",
    "non_striker",
]


NUMERIC_COLUMNS = [
    "innings_number",
    "over_number",
    "delivery_number",
    "batter_runs_so_far",
    "batter_balls_faced",
    "batter_strike_rate",
    "runs_so_far",
    "wickets_lost",
    "balls_bowled",
    "current_run_rate",
    "recent_runs",
    "recent_wickets",
]


FEATURE_COLUMNS = (
    CATEGORICAL_COLUMNS
    + NUMERIC_COLUMNS
)


# ============================================================
# MAIN
# ============================================================

print("=" * 75)
print("BATTER SCORE RANDOM FOREST TRAINING")
print("=" * 75)

print(f"Dataset : {DATASET_PATH}")
print(f"Model   : {MODEL_PATH}")
print()


# ============================================================
# CHECK DATASET
# ============================================================

if not os.path.exists(DATASET_PATH):

    raise FileNotFoundError(
        f"Dataset not found:\n{DATASET_PATH}"
    )


os.makedirs(
    os.path.dirname(MODEL_PATH),
    exist_ok=True,
)


# ============================================================
# LOAD DATA
# ============================================================

print("Loading dataset...")

df = pd.read_csv(
    DATASET_PATH,
    low_memory=False,
)

print(
    f"Rows loaded: {len(df):,}"
)

print()


# ============================================================
# BASIC VALIDATION
# ============================================================

required_columns = (
    FEATURE_COLUMNS
    + [TARGET_COLUMN]
)

missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]

if missing_columns:

    raise ValueError(
        "Missing columns:\n"
        + "\n".join(missing_columns)
    )


df[TARGET_COLUMN] = pd.to_numeric(
    df[TARGET_COLUMN],
    errors="coerce",
)

df = df.dropna(
    subset=[TARGET_COLUMN]
)


# ============================================================
# CREATE MATCH GROUP
#
# batter_score_dataset intentionally does not retain match_id.
#
# Therefore we construct a deterministic match-group identifier
# from the available match descriptors.
# ============================================================

print("Creating match groups...")

df["_match_group"] = (
    df["match_type"].astype(str)
    + "|"
    + df["season"].astype(str)
    + "|"
    + df["team"].astype(str)
    + "|"
    + df["opposition"].astype(str)
)


unique_groups = df["_match_group"].unique()

print(
    f"Unique match groups: {len(unique_groups):,}"
)

print()


# ============================================================
# SHUFFLE MATCH GROUPS
# ============================================================

rng = np.random.default_rng(
    RANDOM_STATE
)

rng.shuffle(unique_groups)


n_groups = len(unique_groups)

train_group_end = int(
    n_groups * 0.70
)

validation_group_end = int(
    n_groups * 0.85
)


train_groups = set(
    unique_groups[:train_group_end]
)

validation_groups = set(
    unique_groups[
        train_group_end:validation_group_end
    ]
)

test_groups = set(
    unique_groups[
        validation_group_end:
    ]
)


# ============================================================
# CREATE SPLITS
# ============================================================

train_mask = df["_match_group"].isin(
    train_groups
)

validation_mask = df["_match_group"].isin(
    validation_groups
)

test_mask = df["_match_group"].isin(
    test_groups
)


train_df = df.loc[
    train_mask
].copy()

validation_df = df.loc[
    validation_mask
].copy()

test_df = df.loc[
    test_mask
].copy()


print("MATCH-BASED SPLIT")
print("-" * 75)

print(
    f"Training groups   : {len(train_groups):,}"
)

print(
    f"Validation groups : {len(validation_groups):,}"
)

print(
    f"Test groups       : {len(test_groups):,}"
)

print()

print(
    f"Training rows     : {len(train_df):,}"
)

print(
    f"Validation rows   : {len(validation_df):,}"
)

print(
    f"Test rows         : {len(test_df):,}"
)

print()


# ============================================================
# LIMIT MEMORY USAGE
# ============================================================

if len(train_df) > MAX_TRAIN_ROWS:

    print(
        f"Sampling training rows to "
        f"{MAX_TRAIN_ROWS:,}..."
    )

    train_df = train_df.sample(
        n=MAX_TRAIN_ROWS,
        random_state=RANDOM_STATE,
    )


if len(validation_df) > MAX_EVAL_ROWS:

    print(
        f"Sampling validation rows to "
        f"{MAX_EVAL_ROWS:,}..."
    )

    validation_df = validation_df.sample(
        n=MAX_EVAL_ROWS,
        random_state=RANDOM_STATE,
    )


if len(test_df) > MAX_EVAL_ROWS:

    print(
        f"Sampling test rows to "
        f"{MAX_EVAL_ROWS:,}..."
    )

    test_df = test_df.sample(
        n=MAX_EVAL_ROWS,
        random_state=RANDOM_STATE,
    )


print()

print("Rows used for training:")
print(
    f"Training   : {len(train_df):,}"
)

print(
    f"Validation : {len(validation_df):,}"
)

print(
    f"Test       : {len(test_df):,}"
)

print()


# ============================================================
# PREPARE X / Y
# ============================================================

X_train = train_df[FEATURE_COLUMNS].copy()

y_train = train_df[
    TARGET_COLUMN
].astype("float32").values


X_validation = validation_df[
    FEATURE_COLUMNS
].copy()

y_validation = validation_df[
    TARGET_COLUMN
].astype("float32").values


X_test = test_df[
    FEATURE_COLUMNS
].copy()

y_test = test_df[
    TARGET_COLUMN
].astype("float32").values


# ============================================================
# CLEAN CATEGORICAL DATA
# ============================================================

for column in CATEGORICAL_COLUMNS:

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
# CLEAN NUMERIC DATA
# ============================================================

for column in NUMERIC_COLUMNS:

    X_train[column] = pd.to_numeric(
        X_train[column],
        errors="coerce",
    ).fillna(0).astype("float32")

    X_validation[column] = pd.to_numeric(
        X_validation[column],
        errors="coerce",
    ).fillna(0).astype("float32")

    X_test[column] = pd.to_numeric(
        X_test[column],
        errors="coerce",
    ).fillna(0).astype("float32")


# ============================================================
# PREPROCESSOR
# ============================================================

print("Building preprocessing pipeline...")

preprocessor = ColumnTransformer(
    transformers=[
        (
            "categorical",
            OneHotEncoder(
                handle_unknown="ignore",
                sparse_output=True,
                dtype=np.float32,
            ),
            CATEGORICAL_COLUMNS,
        ),
        (
            "numeric",
            "passthrough",
            NUMERIC_COLUMNS,
        ),
    ]
)


# ============================================================
# FIT TRANSFORMER
# ============================================================

print("Fitting encoder...")

X_train_encoded = preprocessor.fit_transform(
    X_train
)

print(
    f"Encoded training shape: "
    f"{X_train_encoded.shape}"
)

print()


# ============================================================
# TRANSFORM VALIDATION / TEST
# ============================================================

print("Encoding validation data...")

X_validation_encoded = (
    preprocessor.transform(
        X_validation
    )
)

print(
    f"Encoded validation shape: "
    f"{X_validation_encoded.shape}"
)

print()


print("Encoding test data...")

X_test_encoded = (
    preprocessor.transform(
        X_test
    )
)

print(
    f"Encoded test shape: "
    f"{X_test_encoded.shape}"
)

print()


# ============================================================
# FREE RAW DATA MEMORY
# ============================================================

del df
del train_df
del validation_df
del test_df

del X_train
del X_validation
del X_test

gc.collect()


# ============================================================
# TRAIN RANDOM FOREST
# ============================================================

print("=" * 75)
print("TRAINING RANDOM FOREST")
print("=" * 75)

print(
    f"Trees             : {N_ESTIMATORS}"
)

print(
    f"Maximum depth     : {MAX_DEPTH}"
)

print(
    f"Minimum leaf size : {MIN_SAMPLES_LEAF}"
)

print(
    f"Training rows     : {X_train_encoded.shape[0]:,}"
)

print()


model = RandomForestRegressor(
    n_estimators=N_ESTIMATORS,
    max_depth=MAX_DEPTH,
    min_samples_leaf=MIN_SAMPLES_LEAF,
    max_features="sqrt",
    random_state=RANDOM_STATE,
    n_jobs=-1,
)


print("Starting model training...")
print("This may take some time.")
print()


model.fit(
    X_train_encoded,
    y_train,
)


print()
print("MODEL TRAINING COMPLETE")
print()


# ============================================================
# VALIDATION PREDICTIONS
# ============================================================

print("Generating validation predictions...")

validation_predictions = model.predict(
    X_validation_encoded
)


validation_mae = mean_absolute_error(
    y_validation,
    validation_predictions,
)

validation_rmse = np.sqrt(
    mean_squared_error(
        y_validation,
        validation_predictions,
    )
)

validation_r2 = r2_score(
    y_validation,
    validation_predictions,
)


# ============================================================
# TEST PREDICTIONS
# ============================================================

print("Generating test predictions...")

test_predictions = model.predict(
    X_test_encoded
)


test_mae = mean_absolute_error(
    y_test,
    test_predictions,
)

test_rmse = np.sqrt(
    mean_squared_error(
        y_test,
        test_predictions,
    )
)

test_r2 = r2_score(
    y_test,
    test_predictions,
)


# ============================================================
# RESULTS
# ============================================================

print()
print("=" * 75)
print("BATTER SCORE MODEL RESULTS")
print("=" * 75)

print()
print("VALIDATION")
print("-" * 75)

print(
    f"MAE  : {validation_mae:.4f}"
)

print(
    f"RMSE : {validation_rmse:.4f}"
)

print(
    f"R²   : {validation_r2:.4f}"
)

print()
print("TEST")
print("-" * 75)

print(
    f"MAE  : {test_mae:.4f}"
)

print(
    f"RMSE : {test_rmse:.4f}"
)

print(
    f"R²   : {test_r2:.4f}"
)

print()


# ============================================================
# SAVE MODEL PACKAGE
# ============================================================

model_package = {
    "model": model,
    "preprocessor": preprocessor,
    "feature_columns": FEATURE_COLUMNS,
    "categorical_columns": CATEGORICAL_COLUMNS,
    "numeric_columns": NUMERIC_COLUMNS,
    "target_column": TARGET_COLUMN,
}


print("Saving model...")

joblib.dump(
    model_package,
    MODEL_PATH,
)


# ============================================================
# SAVE METRICS
# ============================================================

metrics = {
    "model": "RandomForestRegressor",
    "random_state": RANDOM_STATE,
    "n_estimators": N_ESTIMATORS,
    "max_depth": MAX_DEPTH,
    "min_samples_leaf": MIN_SAMPLES_LEAF,
    "max_features": "sqrt",

    "dataset_rows": 1687430,

    "training_rows": int(
        X_train_encoded.shape[0]
    ),

    "validation_rows": int(
        X_validation_encoded.shape[0]
    ),

    "test_rows": int(
        X_test_encoded.shape[0]
    ),

    "encoded_features": int(
        X_train_encoded.shape[1]
    ),

    "validation": {
        "mae": float(validation_mae),
        "rmse": float(validation_rmse),
        "r2": float(validation_r2),
    },

    "test": {
        "mae": float(test_mae),
        "rmse": float(test_rmse),
        "r2": float(test_r2),
    },
}


with open(
    METRICS_PATH,
    "w",
    encoding="utf-8",
) as file:

    json.dump(
        metrics,
        file,
        indent=4,
    )


# ============================================================
# FINAL
# ============================================================

print("=" * 75)
print("BATTER SCORE MODEL SAVED")
print("=" * 75)

print(
    f"Model   : {MODEL_PATH}"
)

print(
    f"Metrics : {METRICS_PATH}"
)

print("=" * 75)