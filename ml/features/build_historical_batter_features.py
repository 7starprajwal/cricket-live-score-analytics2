import pandas as pd
import numpy as np
from pathlib import Path


# ============================================================
# PATHS
# ============================================================

DATASET_PATH = Path(
    r"D:\Final_project_cricket_data\features\batter_score_dataset.csv"
)

METADATA_PATH = Path(
    r"D:\Final_project_cricket_data\features\match_metadata.csv"
)

OUTPUT_PATH = Path(
    r"D:\Final_project_cricket_data\features\historical_batter_features.csv"
)

CHUNK_SIZE = 200_000


# ============================================================
# SETUP
# ============================================================

print("=" * 75)
print("BUILDING LEAKAGE-SAFE HISTORICAL BATTER FEATURES")
print("=" * 75)

print("\nPrediction dataset:")
print(DATASET_PATH)

print("\nMatch metadata:")
print(METADATA_PATH)

print("\nOutput:")
print(OUTPUT_PATH)

if not DATASET_PATH.exists():
    raise FileNotFoundError(
        f"Prediction dataset not found:\n{DATASET_PATH}"
    )

if not METADATA_PATH.exists():
    raise FileNotFoundError(
        f"Match metadata not found:\n{METADATA_PATH}"
    )


# ============================================================
# LOAD MATCH METADATA
# ============================================================

print("\n" + "=" * 75)
print("LOADING MATCH METADATA")
print("=" * 75)

metadata = pd.read_csv(
    METADATA_PATH,
    dtype={
        "match_id": "string",
        "season": "string",
        "match_type": "string",
    },
)

metadata["match_id"] = metadata["match_id"].astype(str)

metadata["match_date"] = pd.to_datetime(
    metadata["match_date"],
    errors="coerce",
)

metadata = metadata[
    [
        "match_id",
        "match_date",
        "match_type",
        "season",
    ]
].copy()

metadata = metadata.drop_duplicates(
    subset=["match_id"],
    keep="first",
)

print(f"\nMetadata rows  : {len(metadata):,}")
print(
    f"Unique matches : "
    f"{metadata['match_id'].nunique():,}"
)
print(
    f"Missing dates  : "
    f"{metadata['match_date'].isna().sum():,}"
)

if metadata["match_date"].isna().any():
    raise ValueError(
        "Match metadata contains missing match dates."
    )


# ============================================================
# PASS 1
# COLLECT UNIQUE BATTER INNINGS
# ============================================================

print("\n" + "=" * 75)
print("PASS 1: COLLECTING BATTER INNINGS")
print("=" * 75)

innings_parts = []

rows_processed = 0

for chunk in pd.read_csv(
    DATASET_PATH,
    chunksize=CHUNK_SIZE,
    low_memory=False,
    dtype={
        "match_id": "string",
        "innings_number": "int16",
        "batter": "string",
        "match_type": "string",
        "season": "string",
        "final_batter_score": "float32",
    },
):

    rows_processed += len(chunk)

    chunk["match_id"] = chunk["match_id"].astype(str)

    # --------------------------------------------------------
    # Keep only the columns needed for historical features.
    # --------------------------------------------------------

    temp = chunk[
        [
            "match_id",
            "innings_number",
            "batter",
            "match_type",
            "season",
            "final_batter_score",
        ]
    ].copy()

    innings_parts.append(temp)

    if (
        rows_processed % 1_000_000 < CHUNK_SIZE
        or rows_processed == 1_652_756
    ):
        print(
            f"Processed prediction rows: "
            f"{rows_processed:,}"
        )


print("\nCombining prediction chunks...")

all_prediction_points = pd.concat(
    innings_parts,
    ignore_index=True,
)

del innings_parts


print(
    f"Prediction rows loaded: "
    f"{len(all_prediction_points):,}"
)


# ============================================================
# BUILD EXACTLY ONE RECORD PER BATTER INNINGS
# ============================================================

print("\n" + "=" * 75)
print("BUILDING UNIQUE BATTER-INNINGS TABLE")
print("=" * 75)

batter_innings_keys = [
    "match_id",
    "innings_number",
    "batter",
]


# ------------------------------------------------------------
# Check whether final score is consistent inside each innings.
# ------------------------------------------------------------

print("\nChecking final score consistency...")

score_consistency = (
    all_prediction_points
    .groupby(
        batter_innings_keys,
        sort=False,
    )["final_batter_score"]
    .nunique()
)

inconsistent_scores = (
    score_consistency > 1
).sum()

print(
    f"Batter innings with multiple final scores: "
    f"{inconsistent_scores:,}"
)

if inconsistent_scores > 0:

    print(
        "\nERROR: Some batter innings have "
        "different final scores."
    )

    bad_keys = score_consistency[
        score_consistency > 1
    ].index

    bad_records = all_prediction_points[
        all_prediction_points.set_index(
            batter_innings_keys
        ).index.isin(bad_keys)
    ]

    print(
        bad_records[
            batter_innings_keys
            + ["final_batter_score"]
        ].head(50).to_string(index=False)
    )

    raise ValueError(
        "Final batter score inconsistency detected."
    )


# ------------------------------------------------------------
# One row per batter innings.
#
# max() is safe here because the consistency check above
# confirmed that every prediction point in an innings has
# the same final score.
# ------------------------------------------------------------

innings_history = (
    all_prediction_points
    .groupby(
        batter_innings_keys,
        as_index=False,
        sort=False,
    )
    .agg(
        final_batter_score=(
            "final_batter_score",
            "max",
        ),
        match_type=(
            "match_type",
            "first",
        ),
        season=(
            "season",
            "first",
        ),
    )
)


del all_prediction_points
del score_consistency


print(
    f"\nUnique batter innings: "
    f"{len(innings_history):,}"
)


# ============================================================
# MERGE ACTUAL MATCH DATE
# ============================================================

print("\n" + "=" * 75)
print("ADDING ACTUAL MATCH DATES")
print("=" * 75)

innings_history = innings_history.merge(
    metadata,
    on="match_id",
    how="left",
    suffixes=("", "_metadata"),
)


# ============================================================
# VALIDATE MERGE
# ============================================================

missing_dates = (
    innings_history["match_date"]
    .isna()
    .sum()
)

print(
    f"\nMissing match dates after merge: "
    f"{missing_dates:,}"
)

if missing_dates > 0:
    raise ValueError(
        "Some batter innings could not be matched "
        "to a match date."
    )


match_type_mismatch = (
    innings_history["match_type"]
    != innings_history["match_type_metadata"]
).sum()

print(
    f"Match type mismatches: "
    f"{match_type_mismatch:,}"
)

if match_type_mismatch > 0:
    raise ValueError(
        "Match type mismatch detected."
    )

innings_history = innings_history.drop(
    columns=["match_type_metadata"]
)


# ============================================================
# SORT CHRONOLOGICALLY
# ============================================================

print("\n" + "=" * 75)
print("SORTING BATTER HISTORY CHRONOLOGICALLY")
print("=" * 75)

innings_history = innings_history.sort_values(
    [
        "batter",
        "match_date",
        "match_id",
        "innings_number",
    ],
    kind="stable",
).reset_index(drop=True)


# ============================================================
# HISTORICAL FEATURES
# ============================================================

print("\n" + "=" * 75)
print("CALCULATING LEAKAGE-SAFE HISTORICAL FEATURES")
print("=" * 75)

print(
    "\nOnly previous innings are used."
)
print(
    "The current innings is excluded from every "
    "historical calculation."
)


# ============================================================
# GLOBAL CAREER HISTORY
# ============================================================

print("\n1. Career history...")

group = innings_history.groupby(
    "batter",
    sort=False,
)


innings_history["career_innings_before"] = (
    group.cumcount()
)


innings_history["career_runs_before"] = (
    group["final_batter_score"]
    .transform(
        lambda s: s.shift(1).cumsum()
    )
    .fillna(0)
)


innings_history["career_average_before"] = (
    innings_history["career_runs_before"]
    / innings_history[
        "career_innings_before"
    ].replace(0, np.nan)
).fillna(0)


# ============================================================
# PREVIOUS INNINGS
# ============================================================

print("2. Previous innings...")

innings_history["previous_innings_runs"] = (
    group["final_batter_score"]
    .shift(1)
    .fillna(0)
)


# ============================================================
# RECENT FORM
# ============================================================

print("3. Recent form...")

for window in [3, 5, 10]:

    innings_history[
        f"previous_{window}_innings_avg"
    ] = (
        group["final_batter_score"]
        .transform(
            lambda s: (
                s.shift(1)
                .rolling(
                    window=window,
                    min_periods=1,
                )
                .mean()
            )
        )
        .fillna(0)
    )


# ============================================================
# RECENT MEDIAN
# ============================================================

print("4. Recent median...")

for window in [5, 10]:

    innings_history[
        f"previous_{window}_innings_median"
    ] = (
        group["final_batter_score"]
        .transform(
            lambda s: (
                s.shift(1)
                .rolling(
                    window=window,
                    min_periods=1,
                )
                .median()
            )
        )
        .fillna(0)
    )


# ============================================================
# FORMAT-SPECIFIC HISTORY
# ============================================================

print("5. Format-specific history...")

format_group = innings_history.groupby(
    [
        "batter",
        "match_type",
    ],
    sort=False,
)


innings_history["format_innings_before"] = (
    format_group.cumcount()
)


innings_history["format_runs_before"] = (
    format_group["final_batter_score"]
    .transform(
        lambda s: s.shift(1).cumsum()
    )
    .fillna(0)
)


innings_history["format_average_before"] = (
    innings_history["format_runs_before"]
    / innings_history[
        "format_innings_before"
    ].replace(0, np.nan)
).fillna(0)


# ============================================================
# FORMAT RECENT FORM
# ============================================================

print("6. Format recent form...")

for window in [3, 5, 10]:

    innings_history[
        f"format_previous_{window}_avg"
    ] = (
        format_group["final_batter_score"]
        .transform(
            lambda s: (
                s.shift(1)
                .rolling(
                    window=window,
                    min_periods=1,
                )
                .mean()
            )
        )
        .fillna(0)
    )


# ============================================================
# FIFTY / HUNDRED HISTORY
# ============================================================

print("7. Fifty and hundred history...")

innings_history["is_fifty"] = (
    innings_history["final_batter_score"] >= 50
).astype("int8")

innings_history["is_hundred"] = (
    innings_history["final_batter_score"] >= 100
).astype("int8")


innings_history["fifties_before"] = (
    innings_history.groupby(
        "batter",
        sort=False,
    )["is_fifty"]
    .transform(
        lambda s: s.shift(1).cumsum()
    )
    .fillna(0)
)


innings_history["hundreds_before"] = (
    innings_history.groupby(
        "batter",
        sort=False,
    )["is_hundred"]
    .transform(
        lambda s: s.shift(1).cumsum()
    )
    .fillna(0)
)


# ============================================================
# RECENT FORM TREND
# ============================================================

print("8. Recent form trend...")

innings_history["recent_form_difference"] = (
    innings_history[
        "previous_3_innings_avg"
    ]
    -
    innings_history[
        "previous_10_innings_avg"
    ]
)


# ============================================================
# OUTPUT COLUMNS
# ============================================================

historical_columns = [
    "match_id",
    "innings_number",
    "batter",

    "career_innings_before",
    "career_runs_before",
    "career_average_before",

    "previous_innings_runs",

    "previous_3_innings_avg",
    "previous_5_innings_avg",
    "previous_10_innings_avg",

    "previous_5_innings_median",
    "previous_10_innings_median",

    "format_innings_before",
    "format_runs_before",
    "format_average_before",

    "format_previous_3_avg",
    "format_previous_5_avg",
    "format_previous_10_avg",

    "fifties_before",
    "hundreds_before",

    "recent_form_difference",
]


historical_features = innings_history[
    historical_columns
].copy()


# ============================================================
# VALIDATION
# ============================================================

print("\n" + "=" * 75)
print("VALIDATING HISTORICAL FEATURES")
print("=" * 75)

unique_batter_innings = (
    historical_features[
        [
            "match_id",
            "innings_number",
            "batter",
        ]
    ]
    .drop_duplicates()
    .shape[0]
)

print(
    f"\nRows: "
    f"{len(historical_features):,}"
)

print(
    f"Unique batter innings: "
    f"{unique_batter_innings:,}"
)

print(
    f"Unique matches: "
    f"{historical_features['match_id'].nunique():,}"
)

print(
    f"Unique batters: "
    f"{historical_features['batter'].nunique():,}"
)


# ============================================================
# DUPLICATE CHECK
# ============================================================

duplicate_count = (
    historical_features
    .duplicated(
        subset=[
            "match_id",
            "innings_number",
            "batter",
        ]
    )
    .sum()
)

print(
    f"Duplicate batter innings: "
    f"{duplicate_count:,}"
)

if duplicate_count != 0:
    raise ValueError(
        "Duplicate batter innings remain."
    )


# ============================================================
# MISSING VALUE CHECK
# ============================================================

missing = historical_features.isna().sum()

missing = missing[
    missing > 0
]

if len(missing) == 0:
    print("\nMissing values: 0")
else:
    print("\nMissing values:")
    print(missing)

    raise ValueError(
        "Missing values detected."
    )


# ============================================================
# NEGATIVE COUNT CHECK
# ============================================================

negative_career = (
    historical_features[
        "career_innings_before"
    ] < 0
).sum()

negative_format = (
    historical_features[
        "format_innings_before"
    ] < 0
).sum()

print(
    f"\nNegative career innings: "
    f"{negative_career:,}"
)

print(
    f"Negative format innings: "
    f"{negative_format:,}"
)

if negative_career > 0:
    raise ValueError(
        "Negative career innings detected."
    )

if negative_format > 0:
    raise ValueError(
        "Negative format innings detected."
    )


# ============================================================
# FIRST CAREER INNINGS CHECK
# ============================================================

first_career = historical_features[
    historical_features[
        "career_innings_before"
    ] == 0
]

print(
    f"\nFirst-career innings records: "
    f"{len(first_career):,}"
)

history_columns_to_check = [
    "career_runs_before",
    "career_average_before",
    "previous_innings_runs",
    "previous_3_innings_avg",
    "previous_5_innings_avg",
    "previous_10_innings_avg",
    "previous_5_innings_median",
    "previous_10_innings_median",
    "fifties_before",
    "hundreds_before",
]

first_history_sum = (
    first_career[
        history_columns_to_check
    ]
    .abs()
    .sum()
    .sum()
)

print(
    "Historical values on first-career innings: "
    f"{first_history_sum}"
)

if first_history_sum != 0:
    raise ValueError(
        "First-career innings contains "
        "non-zero historical information."
    )


# ============================================================
# SAVE
# ============================================================

print("\n" + "=" * 75)
print("SAVING HISTORICAL FEATURES")
print("=" * 75)

OUTPUT_PATH.parent.mkdir(
    parents=True,
    exist_ok=True,
)

historical_features.to_csv(
    OUTPUT_PATH,
    index=False,
)


# ============================================================
# FINAL SUMMARY
# ============================================================

print("\n" + "=" * 75)
print("HISTORICAL BATTER FEATURES CREATED")
print("=" * 75)

print(
    f"Rows saved        : "
    f"{len(historical_features):,}"
)

print(
    f"Features created  : "
    f"{len(historical_features.columns):,}"
)

print(
    f"Unique batters    : "
    f"{historical_features['batter'].nunique():,}"
)

print(
    f"Unique matches    : "
    f"{historical_features['match_id'].nunique():,}"
)

print(
    f"Duplicate innings : "
    f"{duplicate_count:,}"
)

print(
    f"Output            : "
    f"{OUTPUT_PATH}"
)

print("\n" + "=" * 75)
print("BUILD COMPLETE")
print("=" * 75)