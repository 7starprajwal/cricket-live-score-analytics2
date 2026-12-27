import os
import traceback
# Limit thread overhead for single-row predictions unless already configured.
os.environ.setdefault("OMP_NUM_THREADS", "3")

import joblib
import numpy as np
import pandas as pd

from flask import Flask, request, jsonify


# ============================================================
# CONFIGURATION
# ============================================================
# ============================================================
# MODEL DIRECTORY CONFIGURATION
# ============================================================

ML_ROOT = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

LOCAL_MODEL_DIR = os.path.join(
    ML_ROOT,
    "models"
)

EXTERNAL_MODEL_DIR = r"D:\Final_project_cricket_data\models"

MODEL_DIR = (
    os.getenv("CRICKET_MODEL_DIR")
    or (
        EXTERNAL_MODEL_DIR
        if os.path.isdir(EXTERNAL_MODEL_DIR)
        else LOCAL_MODEL_DIR
    )
)

MODEL_DIR = os.path.abspath(MODEL_DIR)

print("=" * 75)
print("MODEL DIRECTORY CONFIGURATION")
print("=" * 75)
print(f"Model directory: {MODEL_DIR}")
print(f"Directory exists: {os.path.isdir(MODEL_DIR)}")
print("=" * 75)

if not os.path.isdir(MODEL_DIR):
    raise FileNotFoundError(
        f"Model directory not found: {MODEL_DIR}"
    )

# Keep the five legacy model paths intact. Never silently load the large forest.
HIST_NAME = "innings_score_hist.joblib"
HIST_PATH = os.path.join(LOCAL_MODEL_DIR, HIST_NAME)
if not os.path.isfile(HIST_PATH):
    HIST_PATH = os.path.join(MODEL_DIR, HIST_NAME)

MODELS = {
    "innings_score": HIST_PATH,

    "batter_wicket_risk": os.path.join(
        MODEL_DIR,
        "batter_wicket_risk_random_forest.joblib"
    ),

    "batter_score": os.path.join(
        MODEL_DIR,
        "enhanced_batter_score_random_forest.joblib"
    ),

    "bowler_runs": os.path.join(
        MODEL_DIR,
        "bowler_score_random_forest.joblib"
    ),

    "bowler_wicket_risk": os.path.join(
        MODEL_DIR,
        "bowler_wicket_risk_random_forest.joblib"
    ),

    "player_performance": os.path.join(
        MODEL_DIR,
        "player_performance_random_forest.joblib"
    ),
}


# ============================================================
# FLASK APPLICATION
# ============================================================

app = Flask(__name__)


# ============================================================
# LOADED MODELS
# ============================================================

loaded_models = {}


# ============================================================
# LOAD ALL MODELS
# ============================================================

def load_models():

    print("=" * 75)
    print("CRICKET ANALYTICS ML API")
    print("=" * 75)

    loaded_models.clear()

    for model_name, model_path in MODELS.items():

        if not os.path.exists(model_path):

            print(
                f"[WARNING] Model file not found: "
                f"{model_name}"
            )

            continue

        try:

            artifact = joblib.load(model_path)

            if model_name == "innings_score":
                from sklearn.ensemble import HistGradientBoostingRegressor
                expected = {"match_type", "team", "opposition", "innings_number",
                            "over_number", "balls_bowled", "runs_so_far", "wickets_lost",
                            "current_run_rate", "recent_runs", "recent_wickets"}
                if (not isinstance(artifact, dict)
                        or not isinstance(artifact.get("model"), HistGradientBoostingRegressor)
                        or set(artifact.get("features", [])) != expected
                        or artifact.get("target") != "final_innings_score"
                        or not callable(getattr(artifact.get("preprocessor"), "transform", None))):
                    raise ValueError("Incorrect innings model package")

            loaded_models[model_name] = artifact

            print(
                f"[OK] Loaded: {model_name}"
            )

            # ------------------------------------------------
            # Dictionary artifact
            # ------------------------------------------------

            if isinstance(artifact, dict):

                model = artifact.get("model")

                preprocessor = artifact.get(
                    "preprocessor"
                )

                features = artifact.get(
                    "features",
                    artifact.get(
                        "feature_columns",
                        []
                    )
                )

                print(
                    "     Type: dictionary artifact"
                )

                print(
                    f"     Model: "
                    f"{type(model).__name__}"
                )

                print(
                    f"     Preprocessor: "
                    f"{type(preprocessor).__name__}"
                )

                print(
                    f"     Features: "
                    f"{len(features)}"
                )

            # ------------------------------------------------
            # Pipeline / direct sklearn model
            # ------------------------------------------------

            else:

                print(
                    f"     Type: "
                    f"{type(artifact).__name__}"
                )

                if hasattr(
                    artifact,
                    "feature_names_in_"
                ):

                    print(
                        f"     Features: "
                        f"{len(artifact.feature_names_in_)}"
                    )

        except Exception as error:

            print(
                f"[ERROR] Failed to load "
                f"{model_name}"
            )

            print(
                f"        {error}"
            )

    print()

    print(
        f"Models loaded: "
        f"{len(loaded_models)}/{len(MODELS)}"
    )

    print("=" * 75)


# ============================================================
# HEALTH ENDPOINT
# ============================================================

@app.get("/health")
def health():

    return jsonify({
        "success": True,
        "service": "cricket-ml",
        "models_loaded": list(
            loaded_models.keys()
        )
    })


# ============================================================
# MODEL INFORMATION ENDPOINT
# ============================================================

@app.get("/models")
def models():

    result = {}

    for model_name, artifact in loaded_models.items():

        information = {
            "loaded": True
        }

        # ====================================================
        # DICTIONARY ARTIFACT
        # ====================================================

        if isinstance(artifact, dict):

            model = artifact.get("model")

            preprocessor = artifact.get(
                "preprocessor"
            )

            features = artifact.get(
                "features",
                artifact.get(
                    "feature_columns",
                    []
                )
            )

            information["model_type"] = (
                type(model).__name__
            )

            information["preprocessor_type"] = (
                type(preprocessor).__name__
            )

            information["features"] = features

            if "categorical_columns" in artifact:

                information["categorical_columns"] = (
                    artifact["categorical_columns"]
                )

            if "categorical_features" in artifact:

                information["categorical_features"] = (
                    artifact["categorical_features"]
                )

            if "numeric_columns" in artifact:

                information["numeric_columns"] = (
                    artifact["numeric_columns"]
                )

            if "numeric_features" in artifact:

                information["numeric_features"] = (
                    artifact["numeric_features"]
                )

            if "numerical_features" in artifact:

                information["numerical_features"] = (
                    artifact["numerical_features"]
                )

            if "target" in artifact:

                information["target"] = (
                    artifact["target"]
                )

            if "target_description" in artifact:

                information["target_description"] = (
                    artifact["target_description"]
                )

            if "model_name" in artifact:

                information["saved_model_name"] = (
                    artifact["model_name"]
                )

            for metric in [
                "validation_mae",
                "validation_rmse",
                "validation_r2",
                "test_mae",
                "test_rmse",
                "test_r2"
            ]:

                if metric in artifact:

                    information[metric] = (
                        artifact[metric]
                    )

        # ====================================================
        # DIRECT MODEL / PIPELINE
        # ====================================================

        else:

            information["model_type"] = (
                type(artifact).__name__
            )

            if hasattr(
                artifact,
                "feature_names_in_"
            ):

                information["features"] = list(
                    artifact.feature_names_in_
                )

        result[model_name] = information

    return jsonify({
        "success": True,
        "count": len(result),
        "models": result
    })


# ============================================================
# GET FEATURE LIST
# ============================================================

def get_feature_columns(artifact):

    if not isinstance(artifact, dict):

        return []

    return artifact.get(
        "features",
        artifact.get(
            "feature_columns",
            []
        )
    )


# ============================================================
# GET CATEGORICAL FEATURES
# ============================================================

def get_categorical_features(artifact):

    if not isinstance(artifact, dict):

        return []

    if "categorical_columns" in artifact:

        return artifact["categorical_columns"] or []

    if "categorical_features" in artifact:

        return artifact["categorical_features"] or []

    return []


# ============================================================
# GET NUMERIC FEATURES
# ============================================================

def get_numeric_features(artifact):

    if not isinstance(artifact, dict):

        return []

    if "numeric_columns" in artifact:

        return artifact["numeric_columns"] or []

    if "numeric_features" in artifact:

        return artifact["numeric_features"] or []

    if "numerical_features" in artifact:

        return artifact["numerical_features"] or []

    return []


# ============================================================
# PREPARE DICTIONARY ARTIFACT INPUT
# ============================================================

def prepare_dictionary_artifact_input(
    artifact,
    payload
):

    model = artifact.get("model")

    preprocessor = artifact.get(
        "preprocessor"
    )

    features = get_feature_columns(
        artifact
    )

    categorical_features = get_categorical_features(
        artifact
    )

    numeric_features = get_numeric_features(
        artifact
    )

    if model is None:

        raise ValueError(
            "Model artifact does not contain 'model'."
        )

    if preprocessor is None:

        raise ValueError(
            "Model artifact does not contain 'preprocessor'."
        )

    if not features:

        raise ValueError(
            "Model artifact does not contain "
            "'features' or 'feature_columns'."
        )

    row = {}

    for feature in features:

        if feature in payload:

            row[feature] = payload[feature]

        else:

            if feature in categorical_features:

                row[feature] = "UNKNOWN"

            else:

                row[feature] = 0

    X = pd.DataFrame(
        [row],
        columns=features
    )

    # --------------------------------------------------------
    # Categorical conversion
    # --------------------------------------------------------

    for feature in categorical_features:

        if feature in X.columns:

            X[feature] = (
                X[feature]
                .fillna("UNKNOWN")
                .astype(str)
            )

    # --------------------------------------------------------
    # Numeric conversion
    # --------------------------------------------------------

    for feature in numeric_features:

        if feature in X.columns:

            X[feature] = pd.to_numeric(
                X[feature],
                errors="coerce"
            ).fillna(0.0)

    return (
        model,
        preprocessor,
        X,
        features,
        [],
        []
    )


# ============================================================
# GET PIPELINE PREPROCESSOR
# ============================================================

def get_pipeline_preprocessor(model):

    """
    Extract the preprocessing stage from a sklearn Pipeline.
    """

    if not hasattr(model, "named_steps"):

        return None

    named_steps = model.named_steps

    for name, step in named_steps.items():

        if hasattr(step, "transformers_"):

            return step

    return None


# ============================================================
# GET DIRECT MODEL CATEGORICAL FEATURES
# ============================================================

def get_direct_categorical_features(model):

    """
    Determine categorical features directly from the saved
    sklearn Pipeline's ColumnTransformer.

    This is important for batter_wicket_risk because
    actual_delivery MUST remain a string/categorical feature.
    """

    categorical_features = []

    preprocessor = get_pipeline_preprocessor(
        model
    )

    if preprocessor is None:

        return categorical_features

    try:

        for transformer_name, transformer, columns in (
            preprocessor.transformers_
        ):

            if transformer_name == "remainder":

                continue

            if transformer_name == "drop":

                continue

            if transformer is None:

                continue

            # The categorical transformer is normally
            # OneHotEncoder.

            transformer_type = type(
                transformer
            ).__name__

            if (
                "OneHotEncoder"
                in transformer_type
            ):

                if isinstance(columns, (list, tuple)):

                    categorical_features.extend(
                        list(columns)
                    )

                elif hasattr(columns, "tolist"):

                    categorical_features.extend(
                        columns.tolist()
                    )

    except Exception:

        pass

    return categorical_features


# ============================================================
# PREPARE DIRECT MODEL / PIPELINE INPUT
# ============================================================

def prepare_direct_model_input(
    model,
    payload
):

    if hasattr(
        model,
        "feature_names_in_"
    ):

        expected_features = list(
            model.feature_names_in_
        )

    else:

        raise ValueError(
            "Saved model does not contain "
            "'feature_names_in_'."
        )

    # --------------------------------------------------------
    # Determine categorical features from saved preprocessor
    # --------------------------------------------------------

    categorical_features = set(
        get_direct_categorical_features(
            model
        )
    )

    # --------------------------------------------------------
    # Explicit safety list
    #
    # actual_delivery MUST be categorical.
    # This fixes the previous isnan error.
    # --------------------------------------------------------

    categorical_features.update({

        "match_type",
        "season",
        "gender",
        "team_type",
        "team",
        "opposition",
        "actual_delivery",
        "batter",
        "bowler",
        "non_striker"

    })

    # --------------------------------------------------------
    # Build input row
    # --------------------------------------------------------

    row = {}

    missing_features = []

    for feature in expected_features:

        if feature in payload:

            row[feature] = payload[feature]

        else:

            missing_features.append(
                feature
            )

            if feature in categorical_features:

                row[feature] = "UNKNOWN"

            else:

                row[feature] = 0

    # --------------------------------------------------------
    # Extra payload fields
    # --------------------------------------------------------

    extra_features = [
        key
        for key in payload.keys()
        if key not in expected_features
    ]

    # --------------------------------------------------------
    # DataFrame
    # --------------------------------------------------------

    X = pd.DataFrame(
        [row],
        columns=expected_features
    )

    # --------------------------------------------------------
    # IMPORTANT:
    # Categorical values must stay strings.
    #
    # In particular:
    #
    # actual_delivery = "94"
    #
    # must NOT become float 94.0.
    # --------------------------------------------------------

    for feature in categorical_features:

        if feature in X.columns:

            X[feature] = (
                X[feature]
                .fillna("UNKNOWN")
                .astype(str)
            )

    # --------------------------------------------------------
    # Numeric features
    # --------------------------------------------------------

    for feature in expected_features:

        if feature in categorical_features:

            continue

        X[feature] = pd.to_numeric(
            X[feature],
            errors="coerce"
        ).fillna(0.0)

    # --------------------------------------------------------
    # Debug information
    # --------------------------------------------------------

    print()
    print(
        "[DIRECT MODEL INPUT]"
    )

    print(
        f"Expected features: "
        f"{expected_features}"
    )

    print(
        f"Missing features: "
        f"{missing_features}"
    )

    print(
        f"Extra features: "
        f"{extra_features}"
    )

    print(
        "Categorical features:"
    )

    print(
        sorted(
            categorical_features
        )
    )

    print(
        "Input dtypes:"
    )

    print(
        X.dtypes
    )

    print(
        "Input values:"
    )

    print(
        X.to_dict(
            orient="records"
        )
    )

    return (
        model,
        X,
        expected_features,
        missing_features,
        extra_features
    )


# ============================================================
# PREPARE INPUT
# ============================================================

def prepare_input(
    artifact,
    payload
):

    # --------------------------------------------------------
    # Dictionary artifact
    # --------------------------------------------------------

    if isinstance(
        artifact,
        dict
    ):

        (
            model,
            preprocessor,
            X,
            features,
            missing_features,
            extra_features
        ) = prepare_dictionary_artifact_input(
            artifact,
            payload
        )

        return (
            model,
            preprocessor,
            X,
            features,
            missing_features,
            extra_features
        )

    # --------------------------------------------------------
    # Direct sklearn model / Pipeline
    # --------------------------------------------------------

    (
        model,
        X,
        features,
        missing_features,
        extra_features
    ) = prepare_direct_model_input(
        artifact,
        payload
    )

    return (
        model,
        None,
        X,
        features,
        missing_features,
        extra_features
    )


# ============================================================
# CONVERT NUMPY VALUES TO JSON SAFE VALUES
# ============================================================

def make_json_safe(value):

    if isinstance(
        value,
        np.generic
    ):

        return value.item()

    if isinstance(
        value,
        np.ndarray
    ):

        return value.tolist()

    if isinstance(
        value,
        dict
    ):

        return {
            key: make_json_safe(val)
            for key, val in value.items()
        }

    if isinstance(
        value,
        list
    ):

        return [
            make_json_safe(item)
            for item in value
        ]

    if isinstance(
        value,
        tuple
    ):

        return [
            make_json_safe(item)
            for item in value
        ]

    return value


# ============================================================
# MAKE PREDICTION
# ============================================================

def make_prediction(
    model_name,
    payload
):

    # ========================================================
    # CHECK MODEL
    # ========================================================

    if model_name not in loaded_models:

        return {
            "success": False,
            "error": (
                f"Model not loaded: "
                f"{model_name}"
            )
        }, 404

    artifact = loaded_models[model_name]
    if model_name == "innings_score":
        payload = dict(payload)
        codes = {x.lower(): x for x in ("IT20", "T20", "Test", "MDM", "ODI", "ODM")}
        code = codes.get(str(payload.get("match_type", "")).strip().lower())
        if not code:
            return {"success": False, "error": "Invalid or missing match_type"}, 400
        payload["match_type"] = code
        try:
            runs = float(payload.get("runs_so_far"))
            if (not np.isfinite(runs) or runs < 0 or not runs.is_integer()
                    or isinstance(payload.get("runs_so_far"), bool)):
                raise ValueError()
        except (ValueError, TypeError, OverflowError):
            return {"success": False, "error": "Invalid or missing runs_so_far"}, 400

    try:

        # ====================================================
        # PREPARE INPUT
        # ====================================================

        (
            model,
            preprocessor,
            X,
            features,
            missing_features,
            extra_features
        ) = prepare_input(
            artifact,
            payload
        )

        # ====================================================
        # LOGGING
        # ====================================================

        if model_name == "innings_score":
            missing_features = [f for f in features if f not in payload]
            extra_features = [f for f in payload if f not in features]

        print()
        print(
            f"[PREDICT] {model_name}"
        )

        print(
            f"Features: {features}"
        )

        print(
            f"Input: {payload}"
        )

        if missing_features:

            print(
                f"Missing features filled: "
                f"{missing_features}"
            )

        if extra_features:

            print(
                f"Extra features ignored: "
                f"{extra_features}"
            )

        # ====================================================
        # DICTIONARY ARTIFACT
        # ====================================================

        if isinstance(artifact, dict):

            if preprocessor is None:

                raise ValueError(
                    "Dictionary model artifact "
                    "does not contain a preprocessor."
                )

            print(
                "[PREPROCESS] Applying saved "
                "ColumnTransformer..."
            )

            transformed_X = (
                preprocessor.transform(X)
            )

            print(
                f"Transformed shape: "
                f"{transformed_X.shape}"
            )

            prediction_model = model

        # ====================================================
        # DIRECT PIPELINE
        # ====================================================

        else:

            transformed_X = X

            prediction_model = model

        # ====================================================
        # CLASSIFICATION MODEL
        # ====================================================

        if hasattr(
            prediction_model,
            "predict_proba"
        ):

            probabilities = (
                prediction_model.predict_proba(
                    transformed_X
                )
            )

            print(
                f"Probabilities: "
                f"{probabilities}"
            )

            if (
                probabilities.ndim != 2
                or probabilities.shape[1] < 2
            ):

                raise ValueError(
                    "Classification model did not "
                    "return two probability classes."
                )

            probability = float(
                probabilities[0][1]
            )

            prediction = int(
                probability >= 0.50
            )

            return {
                "success": True,
                "model": model_name,
                "prediction": prediction,
                "probability": round(
                    probability,
                    6
                ),
                "probability_percent": round(
                    probability * 100,
                    2
                ),
                "features_used": features,
                "missing_features_filled":
                    missing_features,
                "extra_features_ignored":
                    extra_features
            }, 200

        # ====================================================
        # REGRESSION MODEL
        # ====================================================

        prediction = (
            prediction_model.predict(
                transformed_X
            )
        )

        value = prediction[0]
        metadata = {}
        if model_name == "innings_score":
            raw = float(value)
            if not np.isfinite(raw):
                raise ValueError("Non-finite innings prediction")
            value = max(raw, runs)
            metadata["adjusted"] = raw < runs

        value = make_json_safe(
            value
        )

        return {
            "success": True,
            "model": model_name,
            "prediction": value,
            **metadata,
            "features_used": features,
            "missing_features_filled":
                missing_features,
            "extra_features_ignored":
                extra_features
        }, 200

    # ========================================================
    # ERROR HANDLING
    # ========================================================

    except Exception as error:

        print()
        print("=" * 75)

        print(
            f"[PREDICTION ERROR] "
            f"{model_name}"
        )

        print("=" * 75)

        print(
            f"Error type: "
            f"{type(error).__name__}"
        )

        print(
            f"Error message: "
            f"{str(error)}"
        )

        print()

        traceback.print_exc()

        print("=" * 75)

        return {
            "success": False,
            "model": model_name,
            "error_type":
                type(error).__name__,
            "error":
                str(error),
            "payload_received":
                payload,
            "features_sent":
                features
                if "features" in locals()
                else [],
            "missing_features":
                missing_features
                if "missing_features"
                in locals()
                else [],
            "extra_features":
                extra_features
                if "extra_features"
                in locals()
                else []
        }, 500


# ============================================================
# GENERIC PREDICTION ENDPOINT
# ============================================================

@app.post(
    "/predict/<model_name>"
)
def predict(model_name):

    payload = request.get_json(
        silent=True
    )

    # --------------------------------------------------------
    # Validate JSON
    # --------------------------------------------------------

    if payload is None:

        return jsonify({
            "success": False,
            "error": (
                "Request body must contain "
                "valid JSON."
            )
        }), 400

    # --------------------------------------------------------
    # Validate object
    # --------------------------------------------------------

    if not isinstance(
        payload,
        dict
    ):

        return jsonify({
            "success": False,
            "error": (
                "Request JSON must be "
                "an object."
            )
        }), 400

    result, status = make_prediction(
        model_name,
        payload
    )

    return jsonify(
        make_json_safe(result)
    ), status


# ============================================================
# APPLICATION START
# ============================================================

# Also initialize when imported as a WSGI application.
load_models()

if __name__ == "__main__":
    app.run(host=os.getenv("ML_HOST", "127.0.0.1"),
            port=int(os.getenv("PORT", "8000")), debug=False)
