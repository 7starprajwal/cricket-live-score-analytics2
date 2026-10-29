import os
import json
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

DATA_PATH = (
    r"D:\Final_project_cricket_data\features"
    r"\bowler_score_dataset.csv"
)

MATCH_METADATA_PATH = (
    r"D:\Final_project_cricket_data\features"
    r"\match_metadata.csv"
)

MODEL_DIR = (
    r"D:\Final_project_cricket_data\models"
)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "bowler_score_random_forest.joblib"
)

METRICS_PATH = os.path.join(
    MODEL_DIR,
    "bowler_score_metrics.json"
)

os.makedirs(
    MODEL_DIR,
    exist_ok=True
)


# ============================================================
# SETTINGS
# ============================================================

RANDOM_STATE = 42

MAX_TRAIN_ROWS = 1_500_000
MAX_EVAL_ROWS = 300_000

TRAIN_RATIO = 0.70
VALIDATION_RATIO = 0.15
TEST_RATIO = 0.15


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def sample_dataframe(
    df,
    max_rows,
    random_state=42
):
    """
    Randomly sample rows if dataframe is larger
    than the maximum allowed size.
    """

    if len(df) <= max_rows:
        return df.reset_index(
            drop=True
        )

    return (
        df.sample(
            n=max_rows,
            random_state=random_state
        )
        .reset_index(drop=True)
    )


def calculate_metrics(
    y_true,
    y_pred
):
    """
    Calculate regression metrics.
    """

    mae = mean_absolute_error(
        y_true,
        y_pred
    )

    rmse = np.sqrt(
        mean_squared_error(
            y_true,
            y_pred
        )
    )

    r2 = r2_score(
        y_true,
        y_pred
    )

    return {
        "MAE": float(mae),
        "RMSE": float(rmse),
        "R2": float(r2)
    }


# ============================================================
# START
# ============================================================

print("=" * 70)
print("BOWLER RUNS PREDICTION MODEL TRAINING")
print("=" * 70)


# ============================================================
# LOAD MATCH METADATA
# ============================================================

print("\nLoading match metadata...")

metadata = pd.read_csv(
    MATCH_METADATA_PATH,
    usecols=[
        "match_id",
        "match_date"
    ],
    low_memory=False
)


metadata["match_id"] = (
    metadata["match_id"]
    .astype(str)
)


metadata["match_date"] = pd.to_datetime(
    metadata["match_date"],
    errors="coerce"
)


metadata = metadata.dropna(
    subset=[
        "match_id",
        "match_date"
    ]
)


metadata = metadata.drop_duplicates(
    subset=[
        "match_id"
    ]
)


metadata = metadata.sort_values(
    [
        "match_date",
        "match_id"
    ]
).reset_index(
    drop=True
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
# CHRONOLOGICAL SPLIT
# ============================================================

print(
    "\nCreating chronological train/validation/test split..."
)


unique_dates = (
    metadata[
        "match_date"
    ]
    .drop_duplicates()
    .sort_values()
    .reset_index(drop=True)
)


number_of_dates = len(
    unique_dates
)


train_date_index = int(
    number_of_dates
    * TRAIN_RATIO
)


validation_date_index = int(
    number_of_dates
    * (
        TRAIN_RATIO
        + VALIDATION_RATIO
    )
)


train_end_date = (
    unique_dates.iloc[
        train_date_index - 1
    ]
)


validation_end_date = (
    unique_dates.iloc[
        validation_date_index - 1
    ]
)


train_match_ids = set(
    metadata.loc[
        metadata["match_date"]
        <= train_end_date,
        "match_id"
    ]
)


validation_match_ids = set(
    metadata.loc[
        (
            metadata["match_date"]
            > train_end_date
        )
        &
        (
            metadata["match_date"]
            <= validation_end_date
        ),
        "match_id"
    ]
)


test_match_ids = set(
    metadata.loc[
        metadata["match_date"]
        > validation_end_date,
        "match_id"
    ]
)


print("\nChronological split:")

print(
    f"Train matches:      "
    f"{len(train_match_ids):,}"
)

print(
    f"Validation matches: "
    f"{len(validation_match_ids):,}"
)

print(
    f"Test matches:       "
    f"{len(test_match_ids):,}"
)

print(
    f"\nTrain end date:      "
    f"{train_end_date.date()}"
)

print(
    f"Validation end date: "
    f"{validation_end_date.date()}"
)


# ============================================================
# LOAD DATASET
# ============================================================

print(
    "\nLoading bowler score dataset..."
)

df = pd.read_csv(
    DATA_PATH,
    low_memory=False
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
# REQUIRED COLUMNS
# ============================================================

TARGET = "final_bowler_runs"

required_columns = [
    "match_id",
    TARGET
]


missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]


if missing_columns:

    raise ValueError(
        "Missing required columns: "
        f"{missing_columns}"
    )


df["match_id"] = (
    df["match_id"]
    .astype(str)
)


# ============================================================
# ASSIGN SPLITS
# ============================================================

print(
    "\nAssigning rows to chronological splits..."
)


df["split"] = "unknown"


df.loc[
    df["match_id"].isin(
        train_match_ids
    ),
    "split"
] = "train"


df.loc[
    df["match_id"].isin(
        validation_match_ids
    ),
    "split"
] = "validation"


df.loc[
    df["match_id"].isin(
        test_match_ids
    ),
    "split"
] = "test"


unknown_count = (
    df["split"] == "unknown"
).sum()


if unknown_count > 0:

    print(
        f"Warning: "
        f"{unknown_count:,} rows have "
        f"unknown split."
    )

    df = df[
        df["split"] != "unknown"
    ].copy()


# ============================================================
# SPLIT DATA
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


print("\nRows before sampling:")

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
# MEMORY-SAFE SAMPLING
# ============================================================

train_df = sample_dataframe(
    train_df,
    MAX_TRAIN_ROWS,
    RANDOM_STATE
)


validation_df = sample_dataframe(
    validation_df,
    MAX_EVAL_ROWS,
    RANDOM_STATE
)


test_df = sample_dataframe(
    test_df,
    MAX_EVAL_ROWS,
    RANDOM_STATE
)


print(
    "\nRows used for training/evaluation:"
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
# DROP NON-FEATURE COLUMNS
# ============================================================

DROP_COLUMNS = [
    TARGET,
    "match_id",
    "match_date",
    "split"
]


feature_columns = [
    column
    for column in df.columns
    if column not in DROP_COLUMNS
]


# ============================================================
# DETERMINE FEATURE TYPES
# ============================================================

print(
    "\nDetecting feature types..."
)


categorical_columns = []

numeric_columns = []


for column in feature_columns:

    if (
        df[column].dtype == "object"
        or str(
            df[column].dtype
        ).startswith("string")
        or str(
            df[column].dtype
        ).startswith("category")
    ):

        categorical_columns.append(
            column
        )

    else:

        numeric_columns.append(
            column
        )


print(
    f"Categorical features: "
    f"{len(categorical_columns)}"
)

print(
    f"Numeric features:     "
    f"{len(numeric_columns)}"
)


# ============================================================
# CLEAN CATEGORICAL FEATURES
# ============================================================

for column in categorical_columns:

    train_df[column] = (
        train_df[column]
        .fillna("UNKNOWN")
        .astype(str)
    )

    validation_df[column] = (
        validation_df[column]
        .fillna("UNKNOWN")
        .astype(str)
    )

    test_df[column] = (
        test_df[column]
        .fillna("UNKNOWN")
        .astype(str)
    )


# ============================================================
# CLEAN NUMERIC FEATURES
# ============================================================

for column in numeric_columns:

    train_df[column] = pd.to_numeric(
        train_df[column],
        errors="coerce"
    )

    validation_df[column] = pd.to_numeric(
        validation_df[column],
        errors="coerce"
    )

    test_df[column] = pd.to_numeric(
        test_df[column],
        errors="coerce"
    )


    train_df[column] = (
        train_df[column]
        .replace(
            [np.inf, -np.inf],
            np.nan
        )
        .fillna(0)
    )


    validation_df[column] = (
        validation_df[column]
        .replace(
            [np.inf, -np.inf],
            np.nan
        )
        .fillna(0)
    )


    test_df[column] = (
        test_df[column]
        .replace(
            [np.inf, -np.inf],
            np.nan
        )
        .fillna(0)
    )


# ============================================================
# X / y
# ============================================================

X_train = train_df[
    feature_columns
]

y_train = train_df[
    TARGET
].astype(float)


X_validation = validation_df[
    feature_columns
]

y_validation = validation_df[
    TARGET
].astype(float)


X_test = test_df[
    feature_columns
]

y_test = test_df[
    TARGET
].astype(float)


# ============================================================
# PREPROCESSOR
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
            categorical_columns
        ),
        (
            "numeric",
            "passthrough",
            numeric_columns
        )
    ],
    remainder="drop"
)


# ============================================================
# ENCODE TRAINING DATA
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
    f"Encoded training shape: "
    f"{X_train_encoded.shape}"
)


# ============================================================
# ENCODE VALIDATION
# ============================================================

print(
    "\nEncoding validation data..."
)


X_validation_encoded = (
    preprocessor.transform(
        X_validation
    )
)


print(
    f"Encoded validation shape: "
    f"{X_validation_encoded.shape}"
)


# ============================================================
# ENCODE TEST
# ============================================================

print(
    "\nEncoding test data..."
)


X_test_encoded = (
    preprocessor.transform(
        X_test
    )
)


print(
    f"Encoded test shape: "
    f"{X_test_encoded.shape}"
)


# ============================================================
# RANDOM FOREST
# ============================================================

print(
    "\nCreating Random Forest model..."
)


model = RandomForestRegressor(
    n_estimators=50,
    max_depth=18,
    min_samples_leaf=5,
    max_features="sqrt",
    random_state=RANDOM_STATE,
    n_jobs=-1
)


# ============================================================
# TRAIN
# ============================================================

print("\n" + "=" * 70)
print("TRAINING MODEL")
print("=" * 70)


print(
    "Training Random Forest..."
)


model.fit(
    X_train_encoded,
    y_train
)


print(
    "\nTraining completed."
)


# ============================================================
# VALIDATION PREDICTIONS
# ============================================================

print(
    "\nGenerating validation predictions..."
)


validation_predictions = (
    model.predict(
        X_validation_encoded
    )
)


validation_metrics = calculate_metrics(
    y_validation,
    validation_predictions
)


# ============================================================
# TEST PREDICTIONS
# ============================================================

print(
    "\nGenerating test predictions..."
)


test_predictions = (
    model.predict(
        X_test_encoded
    )
)


test_metrics = calculate_metrics(
    y_test,
    test_predictions
)


# ============================================================
# RESULTS
# ============================================================

print("\n" + "=" * 70)
print("MODEL RESULTS")
print("=" * 70)


print("\nValidation:")

print(
    f"MAE  : "
    f"{validation_metrics['MAE']:.4f}"
)

print(
    f"RMSE : "
    f"{validation_metrics['RMSE']:.4f}"
)

print(
    f"R²   : "
    f"{validation_metrics['R2']:.4f}"
)


print("\nTest:")

print(
    f"MAE  : "
    f"{test_metrics['MAE']:.4f}"
)

print(
    f"RMSE : "
    f"{test_metrics['RMSE']:.4f}"
)

print(
    f"R²   : "
    f"{test_metrics['R2']:.4f}"
)


# ============================================================
# SAVE MODEL
# ============================================================

print(
    "\nSaving model..."
)


model_package = {
    "model": model,
    "preprocessor": preprocessor,
    "feature_columns": feature_columns,
    "categorical_columns": categorical_columns,
    "numeric_columns": numeric_columns,
    "target": TARGET
}


joblib.dump(
    model_package,
    MODEL_PATH
)


# ============================================================
# SAVE METRICS
# ============================================================

metrics = {
    "model_name":
        "Bowler Runs Random Forest",

    "algorithm":
        "RandomForestRegressor",

    "target":
        TARGET,

    "random_state":
        RANDOM_STATE,

    "model_parameters": {
        "n_estimators": 50,
        "max_depth": 18,
        "min_samples_leaf": 5,
        "max_features": "sqrt"
    },

    "dataset": {
        "source": DATA_PATH,
        "total_rows": int(
            len(df)
        ),
        "total_columns": int(
            len(df.columns)
        )
    },

    "features": {
        "total": len(
            feature_columns
        ),
        "categorical": len(
            categorical_columns
        ),
        "numeric": len(
            numeric_columns
        )
    },

    "chronological_split": {
        "train_ratio":
            TRAIN_RATIO,

        "validation_ratio":
            VALIDATION_RATIO,

        "test_ratio":
            TEST_RATIO,

        "train_matches":
            len(train_match_ids),

        "validation_matches":
            len(validation_match_ids),

        "test_matches":
            len(test_match_ids),

        "train_end_date":
            str(
                train_end_date.date()
            ),

        "validation_end_date":
            str(
                validation_end_date.date()
            )
    },

    "rows_used": {
        "train":
            len(train_df),

        "validation":
            len(validation_df),

        "test":
            len(test_df)
    },

    "validation_metrics":
        validation_metrics,

    "test_metrics":
        test_metrics,

    "model_path":
        MODEL_PATH
}


with open(
    METRICS_PATH,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        metrics,
        file,
        indent=4
    )


# ============================================================
# COMPLETE
# ============================================================

print("\n" + "=" * 70)
print("BOWLER RUNS MODEL TRAINING COMPLETE")
print("=" * 70)


print(
    f"\nModel saved to:\n"
    f"{MODEL_PATH}"
)


print(
    f"\nMetrics saved to:\n"
    f"{METRICS_PATH}"
)


print(
    "\nBowler Runs Prediction model "
    "completed successfully."
)