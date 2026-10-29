import os
import json
import gc
import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)


# ============================================================
# PATHS
# ============================================================

DATA_PATH = (
    r"D:\Final_project_cricket_data\features"
    r"\batter_wicket_risk_dataset.csv"
)

MODEL_DIR = (
    r"D:\Final_project_cricket_data\models"
)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "batter_wicket_risk_random_forest.joblib",
)

METRICS_PATH = os.path.join(
    MODEL_DIR,
    "batter_wicket_risk_metrics.json",
)


# ============================================================
# CONFIGURATION
# ============================================================

CHUNK_SIZE = 200_000

RANDOM_STATE = 42

# Reduced from 150 to make training practical
N_ESTIMATORS = 50

# Maximum training rows kept in RAM
MAX_TRAIN_ROWS = 1_500_000

# Maximum validation/test rows used for evaluation
MAX_EVAL_ROWS = 300_000

MAX_DEPTH = 18

MIN_SAMPLES_LEAF = 5


# ============================================================
# FEATURES
# ============================================================

FEATURE_COLUMNS = [
    "match_type",
    "season",
    "gender",
    "team_type",
    "team",
    "opposition",
    "innings_number",
    "over_number",
    "delivery_number",
    "actual_delivery",
    "batter",
    "bowler",
    "non_striker",
    "batter_runs",
    "extra_runs",
    "total_runs",
    "extra_wides",
    "extra_noballs",
    "extra_byes",
    "extra_legbyes",
    "extra_penalty",
    "wicket",
    "legal_ball",
    "runs_so_far",
    "wickets_lost",
    "balls_bowled",
    "current_run_rate",
    "batter_runs_so_far",
    "batter_balls_faced",
    "batter_strike_rate",
    "recent_runs",
    "recent_wickets",
]

TARGET_COLUMN = "wicket_risk_target"

MATCH_COLUMN = "match_id"


# ============================================================
# CATEGORICAL FEATURES
# ============================================================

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
    column
    for column in FEATURE_COLUMNS
    if column not in CATEGORICAL_COLUMNS
]


# ============================================================
# MAIN
# ============================================================

print("=" * 70)
print("BATTER WICKET RISK - MEMORY SAFE RANDOM FOREST")
print("=" * 70)

print(f"Dataset : {DATA_PATH}")
print(f"Model   : {MODEL_PATH}")
print()

print("Configuration:")
print(f"Random Forest trees : {N_ESTIMATORS}")
print(f"Maximum depth       : {MAX_DEPTH}")
print(f"Minimum leaf        : {MIN_SAMPLES_LEAF}")
print(f"Maximum train rows  : {MAX_TRAIN_ROWS:,}")
print(f"Maximum eval rows   : {MAX_EVAL_ROWS:,}")
print()


# ============================================================
# STEP 1
# COLLECT MATCH IDS
# ============================================================

print("STEP 1: Collecting match IDs...")
print()

match_ids = set()

for chunk in pd.read_csv(
    DATA_PATH,
    usecols=[MATCH_COLUMN],
    chunksize=CHUNK_SIZE,
    low_memory=False,
):
    match_ids.update(
        chunk[MATCH_COLUMN]
        .astype(str)
        .unique()
    )

match_ids = np.array(
    sorted(match_ids)
)

print(
    f"Unique matches: {len(match_ids):,}"
)

print()


# ============================================================
# STEP 2
# MATCH-BASED SPLIT
# ============================================================

rng = np.random.default_rng(
    RANDOM_STATE
)

shuffled_matches = match_ids.copy()

rng.shuffle(shuffled_matches)

total_matches = len(
    shuffled_matches
)

train_end = int(
    total_matches * 0.70
)

validation_end = int(
    total_matches * 0.85
)

train_matches = set(
    shuffled_matches[:train_end]
)

validation_matches = set(
    shuffled_matches[
        train_end:validation_end
    ]
)

test_matches = set(
    shuffled_matches[
        validation_end:
    ]
)


print("MATCH-BASED SPLIT")
print("-" * 50)

print(
    f"Training matches   : "
    f"{len(train_matches):,}"
)

print(
    f"Validation matches : "
    f"{len(validation_matches):,}"
)

print(
    f"Test matches       : "
    f"{len(test_matches):,}"
)

print()


# ============================================================
# STEP 3
# LOAD ONLY CONTROLLED SAMPLE
# ============================================================

print(
    "STEP 2: Loading controlled training sample..."
)

print()

train_parts = []

validation_parts = []

test_parts = []

train_rows_collected = 0

validation_rows_collected = 0

test_rows_collected = 0

rows_seen = 0

usecols = (
    [MATCH_COLUMN]
    + FEATURE_COLUMNS
    + [TARGET_COLUMN]
)


for chunk in pd.read_csv(
    DATA_PATH,
    usecols=usecols,
    chunksize=CHUNK_SIZE,
    low_memory=False,
):

    chunk[MATCH_COLUMN] = (
        chunk[MATCH_COLUMN]
        .astype(str)
    )

    # --------------------------------------------------------
    # Numeric conversion
    # --------------------------------------------------------

    for column in NUMERIC_COLUMNS:

        chunk[column] = pd.to_numeric(
            chunk[column],
            errors="coerce",
            downcast="float",
        )

    chunk[TARGET_COLUMN] = (
        pd.to_numeric(
            chunk[TARGET_COLUMN],
            errors="coerce",
        )
        .fillna(0)
        .astype("int8")
    )

    # --------------------------------------------------------
    # Categorical conversion
    # --------------------------------------------------------

    for column in CATEGORICAL_COLUMNS:

        chunk[column] = (
            chunk[column]
            .fillna("Unknown")
            .astype(str)
        )

    # --------------------------------------------------------
    # MATCH MASKS
    # --------------------------------------------------------

    train_mask = chunk[
        MATCH_COLUMN
    ].isin(train_matches)

    validation_mask = chunk[
        MATCH_COLUMN
    ].isin(validation_matches)

    test_mask = chunk[
        MATCH_COLUMN
    ].isin(test_matches)

    required_columns = (
        FEATURE_COLUMNS
        + [TARGET_COLUMN]
    )

    # --------------------------------------------------------
    # TRAIN SAMPLE
    # --------------------------------------------------------

    if (
        train_rows_collected
        < MAX_TRAIN_ROWS
        and train_mask.any()
    ):

        train_chunk = chunk.loc[
            train_mask,
            required_columns
        ]

        remaining = (
            MAX_TRAIN_ROWS
            - train_rows_collected
        )

        if len(train_chunk) > remaining:

            train_chunk = train_chunk.iloc[
                :remaining
            ]

        train_parts.append(
            train_chunk.reset_index(
                drop=True
            )
        )

        train_rows_collected += len(
            train_chunk
        )

    # --------------------------------------------------------
    # VALIDATION SAMPLE
    # --------------------------------------------------------

    if (
        validation_rows_collected
        < MAX_EVAL_ROWS
        and validation_mask.any()
    ):

        validation_chunk = chunk.loc[
            validation_mask,
            required_columns
        ]

        remaining = (
            MAX_EVAL_ROWS
            - validation_rows_collected
        )

        if len(validation_chunk) > remaining:

            validation_chunk = (
                validation_chunk.iloc[
                    :remaining
                ]
            )

        validation_parts.append(
            validation_chunk.reset_index(
                drop=True
            )
        )

        validation_rows_collected += len(
            validation_chunk
        )

    # --------------------------------------------------------
    # TEST SAMPLE
    # --------------------------------------------------------

    if (
        test_rows_collected
        < MAX_EVAL_ROWS
        and test_mask.any()
    ):

        test_chunk = chunk.loc[
            test_mask,
            required_columns
        ]

        remaining = (
            MAX_EVAL_ROWS
            - test_rows_collected
        )

        if len(test_chunk) > remaining:

            test_chunk = test_chunk.iloc[
                :remaining
            ]

        test_parts.append(
            test_chunk.reset_index(
                drop=True
            )
        )

        test_rows_collected += len(
            test_chunk
        )

    rows_seen += len(chunk)

    if rows_seen % 1_000_000 == 0:

        print(
            f"Rows scanned: "
            f"{rows_seen:,} | "
            f"Train: "
            f"{train_rows_collected:,} | "
            f"Validation: "
            f"{validation_rows_collected:,} | "
            f"Test: "
            f"{test_rows_collected:,}"
        )

    del chunk

    gc.collect()

    # --------------------------------------------------------
    # Stop once all required samples are collected
    # --------------------------------------------------------

    if (
        train_rows_collected
        >= MAX_TRAIN_ROWS
        and
        validation_rows_collected
        >= MAX_EVAL_ROWS
        and
        test_rows_collected
        >= MAX_EVAL_ROWS
    ):
        break


# ============================================================
# STEP 4
# COMBINE CONTROLLED DATA
# ============================================================

print()
print(
    "Combining controlled dataset partitions..."
)

print()


train_df = pd.concat(
    train_parts,
    ignore_index=True,
)

del train_parts

gc.collect()


validation_df = pd.concat(
    validation_parts,
    ignore_index=True,
)

del validation_parts

gc.collect()


test_df = pd.concat(
    test_parts,
    ignore_index=True,
)

del test_parts

gc.collect()


print(
    "CONTROLLED DATASET SPLIT"
)

print("-" * 50)

print(
    f"Training rows   : "
    f"{len(train_df):,}"
)

print(
    f"Validation rows : "
    f"{len(validation_df):,}"
)

print(
    f"Test rows       : "
    f"{len(test_df):,}"
)

print()


# ============================================================
# STEP 5
# PREPARE FEATURES
# ============================================================

print(
    "STEP 3: Preparing features..."
)

print()


X_train = train_df[
    FEATURE_COLUMNS
]

y_train = train_df[
    TARGET_COLUMN
]

X_validation = validation_df[
    FEATURE_COLUMNS
]

y_validation = validation_df[
    TARGET_COLUMN
]

X_test = test_df[
    FEATURE_COLUMNS
]

y_test = test_df[
    TARGET_COLUMN
]


del train_df
del validation_df
del test_df

gc.collect()


# ============================================================
# STEP 6
# PREPROCESSING
# ============================================================

print(
    "STEP 4: Preparing preprocessing..."
)

print()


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
# STEP 7
# RANDOM FOREST
# ============================================================

print(
    "STEP 5: Creating Random Forest..."
)

print()


model = RandomForestClassifier(
    n_estimators=N_ESTIMATORS,
    random_state=RANDOM_STATE,
    n_jobs=-1,
    max_features="sqrt",
    min_samples_leaf=MIN_SAMPLES_LEAF,
    max_depth=MAX_DEPTH,
    class_weight="balanced_subsample",
)


pipeline = Pipeline(
    steps=[
        (
            "preprocessor",
            preprocessor,
        ),
        (
            "model",
            model,
        ),
    ]
)


# ============================================================
# STEP 8
# TRAIN
# ============================================================

print("=" * 70)
print("TRAINING STARTED")
print("=" * 70)

print(
    f"Training rows: "
    f"{len(X_train):,}"
)

print(
    f"Random Forest trees: "
    f"{N_ESTIMATORS}"
)

print(
    f"Maximum tree depth: "
    f"{MAX_DEPTH}"
)

print()

pipeline.fit(
    X_train,
    y_train,
)


print()

print("=" * 70)
print("TRAINING COMPLETE")
print("=" * 70)

print()


# ============================================================
# FREE TRAINING MEMORY
# ============================================================

del X_train
del y_train

gc.collect()


# ============================================================
# STEP 9
# VALIDATION
# ============================================================

print(
    "STEP 6: Evaluating validation set..."
)

print()


validation_predictions = (
    pipeline.predict(
        X_validation
    )
)

validation_probabilities = (
    pipeline.predict_proba(
        X_validation
    )[:, 1]
)


validation_accuracy = (
    accuracy_score(
        y_validation,
        validation_predictions,
    )
)

validation_precision = (
    precision_score(
        y_validation,
        validation_predictions,
        zero_division=0,
    )
)

validation_recall = (
    recall_score(
        y_validation,
        validation_predictions,
        zero_division=0,
    )
)

validation_f1 = (
    f1_score(
        y_validation,
        validation_predictions,
        zero_division=0,
    )
)

validation_auc = (
    roc_auc_score(
        y_validation,
        validation_probabilities,
    )
)

validation_matrix = (
    confusion_matrix(
        y_validation,
        validation_predictions,
    )
)


print()
print("=" * 70)
print("VALIDATION RESULTS")
print("=" * 70)

print(
    f"Accuracy  : "
    f"{validation_accuracy:.4f}"
)

print(
    f"Precision : "
    f"{validation_precision:.4f}"
)

print(
    f"Recall    : "
    f"{validation_recall:.4f}"
)

print(
    f"F1 Score  : "
    f"{validation_f1:.4f}"
)

print(
    f"ROC-AUC   : "
    f"{validation_auc:.4f}"
)

print()

print(
    "Validation Confusion Matrix:"
)

print(
    validation_matrix
)


del validation_predictions
del validation_probabilities

gc.collect()


# ============================================================
# STEP 10
# TEST
# ============================================================

print(
    "STEP 7: Evaluating test set..."
)

print()


test_predictions = (
    pipeline.predict(
        X_test
    )
)

test_probabilities = (
    pipeline.predict_proba(
        X_test
    )[:, 1]
)


test_accuracy = (
    accuracy_score(
        y_test,
        test_predictions,
    )
)

test_precision = (
    precision_score(
        y_test,
        test_predictions,
        zero_division=0,
    )
)

test_recall = (
    recall_score(
        y_test,
        test_predictions,
        zero_division=0,
    )
)

test_f1 = (
    f1_score(
        y_test,
        test_predictions,
        zero_division=0,
    )
)

test_auc = (
    roc_auc_score(
        y_test,
        test_probabilities,
    )
)

test_matrix = (
    confusion_matrix(
        y_test,
        test_predictions,
    )
)


print()
print("=" * 70)
print("TEST RESULTS")
print("=" * 70)

print(
    f"Accuracy  : "
    f"{test_accuracy:.4f}"
)

print(
    f"Precision : "
    f"{test_precision:.4f}"
)

print(
    f"Recall    : "
    f"{test_recall:.4f}"
)

print(
    f"F1 Score  : "
    f"{test_f1:.4f}"
)

print(
    f"ROC-AUC   : "
    f"{test_auc:.4f}"
)

print()

print(
    "Test Confusion Matrix:"
)

print(
    test_matrix
)


# ============================================================
# STEP 11
# SAVE MODEL
# ============================================================

print()
print(
    "STEP 8: Saving model..."
)

print()


os.makedirs(
    MODEL_DIR,
    exist_ok=True,
)


joblib.dump(
    pipeline,
    MODEL_PATH,
    compress=3,
)


# ============================================================
# STEP 12
# SAVE METRICS
# ============================================================

metrics = {
    "model": "RandomForestClassifier",

    "purpose": (
        "Batter wicket risk within "
        "next 12 legal deliveries"
    ),

    "training_strategy": (
        "Controlled training sample "
        "for memory-safe local training"
    ),

    "n_estimators": N_ESTIMATORS,

    "max_depth": MAX_DEPTH,

    "min_samples_leaf": MIN_SAMPLES_LEAF,

    "random_state": RANDOM_STATE,

    "original_dataset_rows": 11_615_100,

    "maximum_training_rows": MAX_TRAIN_ROWS,

    "actual_training_rows": len(
        X_validation
    ),

    "validation_rows": len(
        X_validation
    ),

    "test_rows": len(
        X_test
    ),

    "training_matches": len(
        train_matches
    ),

    "validation_matches": len(
        validation_matches
    ),

    "test_matches": len(
        test_matches
    ),

    "validation": {
        "accuracy": float(
            validation_accuracy
        ),
        "precision": float(
            validation_precision
        ),
        "recall": float(
            validation_recall
        ),
        "f1": float(
            validation_f1
        ),
        "roc_auc": float(
            validation_auc
        ),
        "confusion_matrix": (
            validation_matrix.tolist()
        ),
    },

    "test": {
        "accuracy": float(
            test_accuracy
        ),
        "precision": float(
            test_precision
        ),
        "recall": float(
            test_recall
        ),
        "f1": float(
            test_f1
        ),
        "roc_auc": float(
            test_auc
        ),
        "confusion_matrix": (
            test_matrix.tolist()
        ),
    },

    "features": FEATURE_COLUMNS,

    "categorical_features": (
        CATEGORICAL_COLUMNS
    ),

    "numeric_features": (
        NUMERIC_COLUMNS
    ),
}


# Correct actual training row count
metrics["actual_training_rows"] = (
    MAX_TRAIN_ROWS
)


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

print()
print("=" * 70)
print("MODEL SAVED SUCCESSFULLY")
print("=" * 70)

print(
    f"Model   : {MODEL_PATH}"
)

print(
    f"Metrics : {METRICS_PATH}"
)

print("=" * 70)