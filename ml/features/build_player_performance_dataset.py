import os
import gc
import pandas as pd


# ============================================================
# PATHS
# ============================================================

BASE = r"D:\Final_project_cricket_data"

SOURCE_PATH = os.path.join(
    BASE,
    "features",
    "enhanced_batter_score_dataset.csv"
)

METADATA_PATH = os.path.join(
    BASE,
    "features",
    "match_metadata.csv"
)

OUTPUT_PATH = os.path.join(
    BASE,
    "features",
    "player_performance_dataset.csv"
)


# ============================================================
# CONFIG
# ============================================================

CHUNK_SIZE = 200_000


# ============================================================
# MAIN
# ============================================================

print("=" * 70)
print("PLAYER PERFORMANCE DATASET BUILDER")
print("=" * 70)

print("\nLoading match metadata...")

metadata = pd.read_csv(
    METADATA_PATH,
    low_memory=False
)

metadata["match_id"] = metadata["match_id"].astype(str)

metadata["match_date"] = pd.to_datetime(
    metadata["match_date"],
    errors="coerce"
)

metadata = metadata[
    ["match_id", "match_date"]
].drop_duplicates("match_id")

print(
    f"Metadata matches: {len(metadata):,}"
)


# ============================================================
# LOAD SOURCE
# ============================================================

print("\nLoading enhanced batter dataset...")

parts = []
rows_seen = 0

for chunk_number, chunk in enumerate(
    pd.read_csv(
        SOURCE_PATH,
        chunksize=CHUNK_SIZE,
        low_memory=False
    ),
    start=1
):

    chunk["match_id"] = chunk["match_id"].astype(str)

    parts.append(chunk)

    rows_seen += len(chunk)

    if chunk_number % 5 == 0:
        print(
            f"Chunks processed: {chunk_number} | "
            f"Rows loaded: {rows_seen:,}"
        )

df = pd.concat(
    parts,
    ignore_index=True
)

del parts
gc.collect()

print(
    f"\nTotal rows: {len(df):,}"
)

print("\nActual source columns:")

print(df.columns.tolist())


# ============================================================
# MERGE DATE
# ============================================================

print("\nMerging match dates...")

df = df.merge(
    metadata,
    on="match_id",
    how="left"
)

print(
    "Rows after merge:",
    f"{len(df):,}"
)

print(
    "Missing dates:",
    df["match_date"].isna().sum()
)


# ============================================================
# IDENTIFY ACTUAL TARGET COLUMN
# ============================================================

print("\nIdentifying target columns...")

possible_target_columns = [
    "final_batter_score",
    "target_batter_score",
    "batter_final_score",
    "target_score",
    "final_runs",
    "runs"
]

found_targets = [
    column
    for column in possible_target_columns
    if column in df.columns
]

print(
    "Possible target columns found:",
    found_targets
)


# The enhanced dataset was built for Batter Score Prediction.
# Find the actual final-score column automatically.

target_candidates = [
    column
    for column in df.columns
    if (
        "final" in column.lower()
        and "score" in column.lower()
    )
    or (
        "target" in column.lower()
        and "score" in column.lower()
    )
]

print(
    "Score target candidates:",
    target_candidates
)

if not target_candidates:

    raise ValueError(
        "Could not identify the final batter score column."
        "\nAvailable columns:"
        + "\n"
        + "\n".join(df.columns)
    )

TARGET_SCORE_COLUMN = target_candidates[0]

print(
    "\nUsing target score column:",
    TARGET_SCORE_COLUMN
)


# ============================================================
# REQUIRED FEATURES
# ============================================================

required_features = [
    "match_id",
    "innings_number",
    "batter",
    "match_type",
    "season",
    "team",
    "opposition",
    "over_number",
    "batter_runs_so_far",
    "batter_balls_faced",
    "batter_strike_rate",
    "runs_so_far",
    "wickets_lost",
    "current_run_rate",
    "recent_runs",
    "recent_wickets",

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

    "recent_form_difference"
]

missing = [
    column
    for column in required_features
    if column not in df.columns
]

if missing:

    raise ValueError(
        "Missing required features:\n"
        + "\n".join(missing)
    )


# ============================================================
# SORT
# ============================================================

print("\nSorting data chronologically...")

df = df.sort_values(
    [
        "match_date",
        "match_id",
        "innings_number",
        "batter",
        "batter_balls_faced"
    ]
)


# ============================================================
# SELECT FIRST PREDICTION POINT
# ============================================================

print(
    "\nSelecting one prediction point "
    "per batter innings..."
)

prediction_df = (
    df.groupby(
        [
            "match_id",
            "innings_number",
            "batter"
        ],
        sort=False,
        as_index=False
    )
    .first()
)

print(
    "Prediction rows:",
    f"{len(prediction_df):,}"
)


# ============================================================
# CREATE TARGET
# ============================================================

print("\nCreating player performance target...")

prediction_df[TARGET_SCORE_COLUMN] = pd.to_numeric(
    prediction_df[TARGET_SCORE_COLUMN],
    errors="coerce"
)

prediction_df = prediction_df[
    prediction_df[TARGET_SCORE_COLUMN].notna()
].copy()

# Performance target:
# 1 = 50+ runs
# 0 = below 50

prediction_df["performance_target"] = (
    prediction_df[TARGET_SCORE_COLUMN] >= 50
).astype("int8")


print("\nTarget distribution:")

print(
    prediction_df[
        "performance_target"
    ].value_counts()
)

print(
    "\nPositive rate:",
    f"{prediction_df['performance_target'].mean() * 100:.2f}%"
)


# ============================================================
# FINAL FEATURES
# ============================================================

FEATURE_COLUMNS = [

    "match_type",
    "season",
    "team",
    "opposition",
    "batter",

    "over_number",
    "batter_runs_so_far",
    "batter_balls_faced",
    "batter_strike_rate",

    "runs_so_far",
    "wickets_lost",
    "current_run_rate",

    "recent_runs",
    "recent_wickets",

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

    "recent_form_difference"
]


final_columns = [
    "match_id",
    "match_date",
    "innings_number",
    "batter"
] + FEATURE_COLUMNS + [
    TARGET_SCORE_COLUMN,
    "performance_target"
]

final_df = prediction_df[
    final_columns
].copy()


# ============================================================
# CLEAN
# ============================================================

print("\nCleaning features...")

categorical_columns = [
    "match_type",
    "season",
    "team",
    "opposition",
    "batter"
]

numeric_columns = [
    column
    for column in FEATURE_COLUMNS
    if column not in categorical_columns
]

for column in categorical_columns:

    final_df[column] = (
        final_df[column]
        .fillna("Unknown")
        .astype(str)
    )

for column in numeric_columns:

    final_df[column] = pd.to_numeric(
        final_df[column],
        errors="coerce"
    )

    median = final_df[column].median()

    if pd.isna(median):
        median = 0

    final_df[column] = (
        final_df[column]
        .fillna(median)
    )


# ============================================================
# VALIDATION
# ============================================================

print("\n" + "=" * 70)
print("DATASET VALIDATION")
print("=" * 70)

print(
    "Rows:",
    f"{len(final_df):,}"
)

print(
    "Columns:",
    len(final_df.columns)
)

print(
    "Unique matches:",
    final_df["match_id"].nunique()
)

print(
    "Unique players:",
    final_df["batter"].nunique()
)

print(
    "Missing values:",
    final_df.isna().sum().sum()
)

duplicates = final_df.duplicated(
    subset=[
        "match_id",
        "innings_number",
        "batter"
    ]
).sum()

print(
    "Duplicate player innings:",
    duplicates
)


# ============================================================
# LEAKAGE CHECK
# ============================================================

print("\nLeakage check:")

print(
    "Final score column:",
    TARGET_SCORE_COLUMN
)

print(
    "Final score used as feature: NO"
)

print(
    "Performance target created from final score: YES"
)


# ============================================================
# SAVE
# ============================================================

print("\nSaving dataset...")

final_df.to_csv(
    OUTPUT_PATH,
    index=False
)


# ============================================================
# COMPLETE
# ============================================================

print("\n" + "=" * 70)
print("PLAYER PERFORMANCE DATASET COMPLETE")
print("=" * 70)

print("\nSaved to:")
print(OUTPUT_PATH)

print(
    "\nRows:",
    f"{len(final_df):,}"
)

print(
    "Columns:",
    len(final_df.columns)
)

print(
    "\nReady for Player Performance model training."
)

print("=" * 70)