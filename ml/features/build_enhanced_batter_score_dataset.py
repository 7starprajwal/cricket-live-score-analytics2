import pandas as pd
from pathlib import Path


# ============================================================
# PATHS
# ============================================================

PREDICTION_DATASET = Path(
    r"D:\Final_project_cricket_data\features\batter_score_dataset.csv"
)

HISTORICAL_FEATURES = Path(
    r"D:\Final_project_cricket_data\features\historical_batter_features.csv"
)

OUTPUT_DATASET = Path(
    r"D:\Final_project_cricket_data\features\enhanced_batter_score_dataset.csv"
)

CHUNK_SIZE = 200_000


# ============================================================
# SETUP
# ============================================================

print("=" * 75)
print("BUILDING ENHANCED BATTER SCORE DATASET")
print("=" * 75)

print("\nPrediction dataset:")
print(PREDICTION_DATASET)

print("\nHistorical features:")
print(HISTORICAL_FEATURES)

print("\nOutput:")
print(OUTPUT_DATASET)

if not PREDICTION_DATASET.exists():
    raise FileNotFoundError(
        f"Prediction dataset not found:\n{PREDICTION_DATASET}"
    )

if not HISTORICAL_FEATURES.exists():
    raise FileNotFoundError(
        f"Historical feature dataset not found:\n{HISTORICAL_FEATURES}"
    )


# ============================================================
# LOAD HISTORICAL FEATURES
# ============================================================

print("\n" + "=" * 75)
print("LOADING HISTORICAL FEATURES")
print("=" * 75)

historical = pd.read_csv(
    HISTORICAL_FEATURES,
    low_memory=False,
)

historical["match_id"] = (
    historical["match_id"].astype(str)
)

historical["batter"] = (
    historical["batter"].astype(str)
)

print(
    f"\nHistorical rows: "
    f"{len(historical):,}"
)

print(
    f"Historical columns: "
    f"{len(historical.columns):,}"
)

print(
    f"Unique matches: "
    f"{historical['match_id'].nunique():,}"
)

print(
    f"Unique batters: "
    f"{historical['batter'].nunique():,}"
)


# ============================================================
# JOIN KEY
# ============================================================

JOIN_COLUMNS = [
    "match_id",
    "innings_number",
    "batter",
]


# ============================================================
# VALIDATE HISTORICAL KEYS
# ============================================================

duplicate_history_keys = (
    historical
    .duplicated(
        subset=JOIN_COLUMNS
    )
    .sum()
)

print(
    f"\nDuplicate historical keys: "
    f"{duplicate_history_keys:,}"
)

if duplicate_history_keys > 0:
    raise ValueError(
        "Historical feature dataset contains duplicate "
        "batter-innings keys."
    )


# ============================================================
# HISTORICAL FEATURE COLUMNS
# ============================================================

historical_feature_columns = [
    column
    for column in historical.columns
    if column not in JOIN_COLUMNS
]

print(
    f"\nHistorical features to merge: "
    f"{len(historical_feature_columns):,}"
)

for column in historical_feature_columns:
    print(f"  - {column}")


# ============================================================
# VALIDATE HISTORICAL FEATURES BEFORE MERGE
# ============================================================

historical_missing = (
    historical[
        historical_feature_columns
    ]
    .isna()
    .sum()
)

historical_missing = historical_missing[
    historical_missing > 0
]

if len(historical_missing) > 0:

    print(
        "\nMissing values in historical features:"
    )

    print(historical_missing)

    raise ValueError(
        "Historical feature dataset contains missing values."
    )

else:

    print(
        "\nHistorical feature missing values: 0"
    )


# ============================================================
# KEEP REQUIRED COLUMNS
# ============================================================

historical = historical[
    JOIN_COLUMNS
    + historical_feature_columns
].copy()

historical = historical.set_index(
    JOIN_COLUMNS
)


# ============================================================
# PROCESS PREDICTION DATASET
# ============================================================

print("\n" + "=" * 75)
print("MERGING HISTORICAL FEATURES")
print("=" * 75)

first_chunk = True

total_rows = 0
matched_rows = 0
unmatched_rows = 0

if OUTPUT_DATASET.exists():
    OUTPUT_DATASET.unlink()


for chunk_number, chunk in enumerate(
    pd.read_csv(
        PREDICTION_DATASET,
        chunksize=CHUNK_SIZE,
        low_memory=False,
    ),
    start=1,
):

    total_rows += len(chunk)

    chunk["match_id"] = (
        chunk["match_id"].astype(str)
    )

    chunk["batter"] = (
        chunk["batter"].astype(str)
    )

    chunk_index = pd.MultiIndex.from_frame(
        chunk[JOIN_COLUMNS]
    )

    historical_values = historical.reindex(
        chunk_index
    )

    historical_values.index = chunk.index

    row_matched = (
        ~historical_values[
            "career_innings_before"
        ].isna()
    )

    matched_count = int(
        row_matched.sum()
    )

    unmatched_count = int(
        (~row_matched).sum()
    )

    matched_rows += matched_count
    unmatched_rows += unmatched_count

    for column in historical_feature_columns:

        chunk[column] = historical_values[
            column
        ].values

    chunk.to_csv(
        OUTPUT_DATASET,
        mode="w" if first_chunk else "a",
        header=first_chunk,
        index=False,
    )

    first_chunk = False

    print(
        f"Chunk {chunk_number:02d} | "
        f"Rows: {len(chunk):,} | "
        f"Total: {total_rows:,} | "
        f"Matched: {matched_count:,} | "
        f"Unmatched: {unmatched_count:,}"
    )


# ============================================================
# MERGE SUMMARY
# ============================================================

print("\n" + "=" * 75)
print("MERGE SUMMARY")
print("=" * 75)

print(
    f"\nTotal prediction rows: "
    f"{total_rows:,}"
)

print(
    f"Matched rows: "
    f"{matched_rows:,}"
)

print(
    f"Unmatched rows: "
    f"{unmatched_rows:,}"
)

if unmatched_rows > 0:
    raise ValueError(
        "Some prediction rows did not receive "
        "historical features."
    )


# ============================================================
# VALIDATE OUTPUT
# ============================================================

print("\n" + "=" * 75)
print("VALIDATING ENHANCED DATASET")
print("=" * 75)

output = pd.read_csv(
    OUTPUT_DATASET,
    low_memory=False,
)

print(
    f"\nRows    : "
    f"{len(output):,}"
)

print(
    f"Columns : "
    f"{len(output.columns):,}"
)


# ============================================================
# ROW COUNT
# ============================================================

if len(output) != total_rows:
    raise ValueError(
        "Output row count does not match "
        "the original prediction dataset."
    )


# ============================================================
# REQUIRED COLUMNS
# ============================================================

required_columns = [
    "match_id",
    "innings_number",
    "batter",
    "batter_runs_so_far",
    "batter_balls_faced",
    "final_batter_score",
] + historical_feature_columns

missing_required = [
    column
    for column in required_columns
    if column not in output.columns
]

print(
    f"\nMissing required columns: "
    f"{len(missing_required)}"
)

if missing_required:
    print(missing_required)

    raise ValueError(
        "Required columns are missing."
    )


# ============================================================
# CHECK NEW HISTORICAL FEATURES ONLY
# ============================================================

historical_output_missing = (
    output[
        historical_feature_columns
    ]
    .isna()
    .sum()
)

historical_output_missing = (
    historical_output_missing[
        historical_output_missing > 0
    ]
)

if len(historical_output_missing) == 0:

    print(
        "\nHistorical feature missing values: 0"
    )

else:

    print(
        "\nMissing historical feature values:"
    )

    print(historical_output_missing)

    raise ValueError(
        "Historical feature values are missing."
    )


# ============================================================
# SOURCE DATA MISSING VALUES
# ============================================================

source_missing = (
    output[
        [
            "city",
        ]
    ]
    .isna()
    .sum()
)

print(
    "\nKnown source-data missing values:"
)

print(source_missing)

print(
    "\nThese source-data missing values are allowed "
    "and are not modified."
)


# ============================================================
# DUPLICATE PREDICTION POINTS
# ============================================================

duplicate_prediction_points = (
    output
    .duplicated(
        subset=[
            "match_id",
            "innings_number",
            "batter",
            "batter_balls_faced",
        ]
    )
    .sum()
)

print(
    f"\nDuplicate prediction points: "
    f"{duplicate_prediction_points:,}"
)

if duplicate_prediction_points > 0:
    raise ValueError(
        "Duplicate prediction points detected."
    )


# ============================================================
# SCORE VALIDATION
# ============================================================

invalid_scores = (
    output["batter_runs_so_far"]
    > output["final_batter_score"]
).sum()

print(
    f"Current score > final score: "
    f"{invalid_scores:,}"
)

if invalid_scores > 0:
    raise ValueError(
        "Invalid current/final batter score relationship."
    )


# ============================================================
# HISTORICAL FEATURE SANITY CHECK
# ============================================================

print("\n" + "=" * 75)
print("HISTORICAL FEATURE SANITY CHECK")
print("=" * 75)

print(
    "\nCareer average statistics:"
)

print(
    output[
        "career_average_before"
    ].describe()
)

print(
    "\nPrevious 5 innings average:"
)

print(
    output[
        "previous_5_innings_avg"
    ].describe()
)

print(
    "\nFormat average before:"
)

print(
    output[
        "format_average_before"
    ].describe()
)


# ============================================================
# FINAL RESULT
# ============================================================

print("\n" + "=" * 75)
print("ENHANCED BATTER SCORE DATASET CREATED")
print("=" * 75)

print(
    f"Rows saved          : "
    f"{len(output):,}"
)

print(
    f"Columns saved       : "
    f"{len(output.columns):,}"
)

print(
    f"Historical features : "
    f"{len(historical_feature_columns):,}"
)

print(
    f"Unique matches      : "
    f"{output['match_id'].nunique():,}"
)

print(
    f"Unique batters      : "
    f"{output['batter'].nunique():,}"
)

print(
    f"Duplicate points    : "
    f"{duplicate_prediction_points:,}"
)

print(
    f"Output              : "
    f"{OUTPUT_DATASET}"
)

print("=" * 75)