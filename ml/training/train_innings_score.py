from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import OneHotEncoder


# ============================================================
# PATHS
# ============================================================

INPUT_FILE = Path(
    r"D:\Final_project_cricket_data\features\innings_score_dataset.csv"
)

MODEL_DIR = Path(
    r"D:\Final_project_cricket_data\models"
)

MODEL_FILE = MODEL_DIR / "innings_score_random_forest.joblib"


# ============================================================
# CONFIGURATION
# ============================================================

RANDOM_STATE = 42

TEST_SIZE = 0.15
VALIDATION_SIZE = 0.15

N_ESTIMATORS = 150


# ============================================================
# COLUMNS
# ============================================================

TARGET = "final_innings_score"

FEATURES = [
    "match_type",
    "team",
    "opposition",
    "innings_number",
    "over_number",
    "balls_bowled",
    "runs_so_far",
    "wickets_lost",
    "current_run_rate",
    "recent_runs",
    "recent_wickets",
]


CATEGORICAL_FEATURES = [
    "match_type",
    "team",
    "opposition",
]


NUMERICAL_FEATURES = [
    "innings_number",
    "over_number",
    "balls_bowled",
    "runs_so_far",
    "wickets_lost",
    "current_run_rate",
    "recent_runs",
    "recent_wickets",
]


# ============================================================
# MAIN
# ============================================================

def main():

    print("=" * 70)
    print("INNINGS SCORE RANDOM FOREST")
    print("=" * 70)

    print(f"Dataset : {INPUT_FILE}")
    print(f"Model   : {MODEL_FILE}")
    print()

    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Dataset not found:\n{INPUT_FILE}"
        )

    MODEL_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    # --------------------------------------------------------
    # Load dataset
    # --------------------------------------------------------

    print("Loading dataset...")

    df = pd.read_csv(
        INPUT_FILE,
        low_memory=False
    )

    print(
        f"Rows loaded: {len(df):,}"
    )

    # --------------------------------------------------------
    # Remove invalid rows
    # --------------------------------------------------------

    df = df.dropna(
        subset=FEATURES + [TARGET]
    ).copy()

    print(
        f"Rows after cleaning: {len(df):,}"
    )

    # --------------------------------------------------------
    # Match-based split
    #
    # Important:
    # Rows from the same match must stay in the same split.
    # --------------------------------------------------------

    unique_matches = (
        df["match_id"]
        .drop_duplicates()
        .sample(
            frac=1,
            random_state=RANDOM_STATE
        )
        .tolist()
    )

    total_matches = len(unique_matches)

    test_count = int(
        total_matches * TEST_SIZE
    )

    validation_count = int(
        total_matches * VALIDATION_SIZE
    )

    test_matches = set(
        unique_matches[:test_count]
    )

    validation_matches = set(
        unique_matches[
            test_count:
            test_count + validation_count
        ]
    )

    train_matches = set(
        unique_matches[
            test_count + validation_count:
        ]
    )

    train_df = df[
        df["match_id"].isin(train_matches)
    ].copy()

    validation_df = df[
        df["match_id"].isin(validation_matches)
    ].copy()

    test_df = df[
        df["match_id"].isin(test_matches)
    ].copy()

    print()
    print("MATCH SPLIT")
    print("-" * 70)

    print(
        f"Training matches   : {len(train_matches):,}"
    )

    print(
        f"Validation matches : {len(validation_matches):,}"
    )

    print(
        f"Test matches       : {len(test_matches):,}"
    )

    print()

    print(
        f"Training rows      : {len(train_df):,}"
    )

    print(
        f"Validation rows    : {len(validation_df):,}"
    )

    print(
        f"Test rows          : {len(test_df):,}"
    )

    # --------------------------------------------------------
    # Prepare X and y
    # --------------------------------------------------------

    X_train = train_df[FEATURES]
    y_train = train_df[TARGET]

    X_validation = validation_df[FEATURES]
    y_validation = validation_df[TARGET]

    X_test = test_df[FEATURES]
    y_test = test_df[TARGET]

    # --------------------------------------------------------
    # Encoding
    # --------------------------------------------------------

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(
                    handle_unknown="ignore"
                ),
                CATEGORICAL_FEATURES,
            ),
        ],
        remainder="passthrough",
    )

    print()
    print("Encoding categorical features...")

    X_train_encoded = preprocessor.fit_transform(
        X_train
    )

    X_validation_encoded = (
        preprocessor.transform(
            X_validation
        )
    )

    X_test_encoded = (
        preprocessor.transform(
            X_test
        )
    )

    print(
        f"Encoded feature count: "
        f"{X_train_encoded.shape[1]}"
    )

    # --------------------------------------------------------
    # Train Random Forest
    # --------------------------------------------------------

    print()
    print("Training Random Forest...")
    print(
        f"Trees: {N_ESTIMATORS}"
    )

    model = RandomForestRegressor(
        n_estimators=N_ESTIMATORS,
        random_state=RANDOM_STATE,
        n_jobs=-1,
        max_features="sqrt",
        min_samples_leaf=2,
    )

    model.fit(
        X_train_encoded,
        y_train
    )

    print("Training complete.")

    # --------------------------------------------------------
    # Validation
    # --------------------------------------------------------

    print()
    print("=" * 70)
    print("VALIDATION RESULTS")
    print("=" * 70)

    validation_predictions = model.predict(
        X_validation_encoded
    )

    validation_mae = mean_absolute_error(
        y_validation,
        validation_predictions
    )

    validation_rmse = mean_squared_error(
        y_validation,
        validation_predictions
    ) ** 0.5

    validation_r2 = r2_score(
        y_validation,
        validation_predictions
    )

    print(
        f"MAE  : {validation_mae:.2f} runs"
    )

    print(
        f"RMSE : {validation_rmse:.2f} runs"
    )

    print(
        f"R²   : {validation_r2:.4f}"
    )

    # --------------------------------------------------------
    # Test
    # --------------------------------------------------------

    print()
    print("=" * 70)
    print("TEST RESULTS")
    print("=" * 70)

    test_predictions = model.predict(
        X_test_encoded
    )

    test_mae = mean_absolute_error(
        y_test,
        test_predictions
    )

    test_rmse = mean_squared_error(
        y_test,
        test_predictions
    ) ** 0.5

    test_r2 = r2_score(
        y_test,
        test_predictions
    )

    print(
        f"MAE  : {test_mae:.2f} runs"
    )

    print(
        f"RMSE : {test_rmse:.2f} runs"
    )

    print(
        f"R²   : {test_r2:.4f}"
    )

    # --------------------------------------------------------
    # Save model package
    # --------------------------------------------------------

    model_package = {
        "model": model,
        "preprocessor": preprocessor,
        "features": FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "numerical_features": NUMERICAL_FEATURES,
        "target": TARGET,
        "model_name": "Random Forest Regressor",
        "n_estimators": N_ESTIMATORS,
        "random_state": RANDOM_STATE,
        "validation_mae": validation_mae,
        "validation_rmse": validation_rmse,
        "validation_r2": validation_r2,
        "test_mae": test_mae,
        "test_rmse": test_rmse,
        "test_r2": test_r2,
    }

    joblib.dump(
        model_package,
        MODEL_FILE
    )

    print()
    print("=" * 70)
    print("MODEL SAVED")
    print("=" * 70)

    print(
        f"Model file: {MODEL_FILE}"
    )

    print("=" * 70)


if __name__ == "__main__":
    main()