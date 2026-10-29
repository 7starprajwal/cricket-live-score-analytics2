import os
import numpy as np
import pandas as pd


# ============================================================
# PATHS
# ============================================================

DELIVERY_PATH = (
    r"D:\Final_project_cricket_data\processed\deliveries.csv"
)

MATCH_METADATA_PATH = (
    r"D:\Final_project_cricket_data\features\match_metadata.csv"
)

OUTPUT_DIR = (
    r"D:\Final_project_cricket_data\features"
)

OUTPUT_PATH = os.path.join(
    OUTPUT_DIR,
    "bowler_score_dataset.csv"
)

TEMP_POINTS_PATH = os.path.join(
    OUTPUT_DIR,
    "bowler_prediction_points_temp.csv"
)


os.makedirs(
    OUTPUT_DIR,
    exist_ok=True
)


# ============================================================
# SETTINGS
# ============================================================

CHUNK_SIZE = 200_000

# Create prediction point after every 6 legal deliveries
MILESTONE = 6


# ============================================================
# COLUMNS
# ============================================================

DELIVERY_COLUMNS = [
    "match_id",
    "match_type",
    "season",
    "city",
    "venue",
    "gender",
    "team_type",
    "team",
    "opposition",
    "innings_number",
    "over_number",
    "delivery_number",
    "batter",
    "bowler",
    "non_striker",
    "total_runs",
    "extra_wides",
    "extra_noballs",
    "extra_byes",
    "extra_legbyes",
    "extra_penalty",
    "wicket",
    "wicket_kind"
]


# ============================================================
# NON-BOWLER WICKET TYPES
# ============================================================

NON_BOWLER_WICKETS = {
    "run out",
    "retired hurt",
    "retired out",
    "obstructing the field"
}


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def clean_string(value):
    """
    Convert a value safely to string.
    """
    if pd.isna(value):
        return "UNKNOWN"

    return str(value)


def calculate_economy(runs, balls):
    """
    Economy rate = runs conceded per 6 legal balls.
    """
    if balls <= 0:
        return 0.0

    return float(runs * 6.0 / balls)


def is_bowler_wicket(wicket_value, wicket_kind):
    """
    Determine whether a wicket is credited to the bowler.
    """

    if wicket_value <= 0:
        return 0

    kind = clean_string(
        wicket_kind
    ).strip().lower()

    if kind in NON_BOWLER_WICKETS:
        return 0

    return 1


# ============================================================
# START
# ============================================================

print("=" * 70)
print("BUILDING CORRECTED BOWLER SCORE DATASET")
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
).reset_index(drop=True)


print(
    f"Metadata matches: {len(metadata):,}"
)


print(
    f"Metadata date range: "
    f"{metadata['match_date'].min().date()} "
    f"to "
    f"{metadata['match_date'].max().date()}"
)


# ============================================================
# REMOVE OLD TEMP / OUTPUT FILE
# ============================================================

if os.path.exists(
    TEMP_POINTS_PATH
):
    os.remove(
        TEMP_POINTS_PATH
    )


if os.path.exists(
    OUTPUT_PATH
):
    os.remove(
        OUTPUT_PATH
    )


# ============================================================
# BOWLER STATE
# ============================================================
#
# Key:
#     match_id + innings_number + bowler
#
# State:
#     runs
#     balls
#     wickets
#     recent runs
#     recent wickets
#
# ============================================================

states = {}


# ============================================================
# FINAL BOWLER FIGURES
# ============================================================
#
# This dictionary stores the complete bowling figures for
# every bowler in every innings.
#
# ============================================================

final_figures = {}


# ============================================================
# PREDICTION POINT BUFFER
# ============================================================

prediction_buffer = []

total_delivery_rows = 0
total_prediction_points = 0
chunk_number = 0


# ============================================================
# READ DELIVERY DATA
# ============================================================

print("\nReading delivery dataset...")

reader = pd.read_csv(
    DELIVERY_PATH,
    usecols=DELIVERY_COLUMNS,
    chunksize=CHUNK_SIZE,
    low_memory=False
)


# ============================================================
# PROCESS CHUNKS
# ============================================================

for chunk in reader:

    chunk_number += 1

    total_delivery_rows += len(
        chunk
    )


    print(
        f"Processing chunk {chunk_number} "
        f"| rows processed: "
        f"{total_delivery_rows:,}"
    )


    # --------------------------------------------------------
    # STANDARDIZE IDENTIFIERS
    # --------------------------------------------------------

    chunk["match_id"] = (
        chunk["match_id"]
        .astype(str)
    )


    chunk["bowler"] = (
        chunk["bowler"]
        .fillna("UNKNOWN")
        .astype(str)
    )


    # --------------------------------------------------------
    # NUMERIC CONVERSION
    # --------------------------------------------------------

    numeric_columns = [
        "innings_number",
        "over_number",
        "delivery_number",
        "total_runs",
        "extra_wides",
        "extra_noballs",
        "extra_byes",
        "extra_legbyes",
        "extra_penalty",
        "wicket"
    ]


    for column in numeric_columns:

        chunk[column] = pd.to_numeric(
            chunk[column],
            errors="coerce"
        ).fillna(0)


    # --------------------------------------------------------
    # PROCESS EACH DELIVERY
    # --------------------------------------------------------

    for row in chunk.itertuples(
        index=False
    ):

        match_id = row.match_id

        innings_number = int(
            row.innings_number
        )

        bowler = row.bowler


        key = (
            match_id,
            innings_number,
            bowler
        )


        # ----------------------------------------------------
        # INITIALIZE STATE
        # ----------------------------------------------------

        if key not in states:

            states[key] = {
                "runs": 0.0,
                "balls": 0,
                "wickets": 0,
                "recent_runs": [],
                "recent_wickets": [],
                "used_milestones": set()
            }


        state = states[key]


        # ----------------------------------------------------
        # CURRENT STATE BEFORE DELIVERY
        # ----------------------------------------------------

        current_balls = state["balls"]


        # ----------------------------------------------------
        # CREATE PREDICTION POINT
        #
        # Example:
        #
        # after 6 legal balls
        # after 12 legal balls
        # after 18 legal balls
        #
        # The state represents information available
        # BEFORE the next delivery.
        # ----------------------------------------------------

        if (
            current_balls > 0
            and current_balls % MILESTONE == 0
            and current_balls not in state[
                "used_milestones"
            ]
        ):

            state["used_milestones"].add(
                current_balls
            )


            prediction_buffer.append({
                "match_id":
                    match_id,

                "match_type":
                    clean_string(
                        row.match_type
                    ),

                "season":
                    clean_string(
                        row.season
                    ),

                "city":
                    clean_string(
                        row.city
                    ),

                "venue":
                    clean_string(
                        row.venue
                    ),

                "gender":
                    clean_string(
                        row.gender
                    ),

                "team_type":
                    clean_string(
                        row.team_type
                    ),

                "team":
                    clean_string(
                        row.team
                    ),

                "opposition":
                    clean_string(
                        row.opposition
                    ),

                "innings_number":
                    innings_number,

                "over_number":
                    int(row.over_number),

                "delivery_number":
                    int(row.delivery_number),

                "bowler":
                    bowler,

                "batter":
                    clean_string(
                        row.batter
                    ),

                "non_striker":
                    clean_string(
                        row.non_striker
                    ),

                "balls_bowled":
                    current_balls,

                "runs_conceded_so_far":
                    state["runs"],

                "wickets_taken_so_far":
                    state["wickets"],

                "current_economy":
                    calculate_economy(
                        state["runs"],
                        current_balls
                    ),

                "recent_runs":
                    sum(
                        state[
                            "recent_runs"
                        ][-12:]
                    ),

                "recent_wickets":
                    sum(
                        state[
                            "recent_wickets"
                        ][-12:]
                    )
            })


            total_prediction_points += 1


        # ----------------------------------------------------
        # CURRENT DELIVERY
        # ----------------------------------------------------

        total_runs = float(
            row.total_runs
        )


        extra_byes = float(
            row.extra_byes
        )


        extra_legbyes = float(
            row.extra_legbyes
        )


        extra_penalty = float(
            row.extra_penalty
        )


        extra_wides = float(
            row.extra_wides
        )


        extra_noballs = float(
            row.extra_noballs
        )


        wicket_value = float(
            row.wicket
        )


        # ----------------------------------------------------
        # BOWLER RUNS CONCEDED
        #
        # Byes, leg-byes and penalty runs are not charged
        # to the bowler.
        # ----------------------------------------------------

        bowler_runs = (
            total_runs
            - extra_byes
            - extra_legbyes
            - extra_penalty
        )


        bowler_runs = max(
            0.0,
            bowler_runs
        )


        # ----------------------------------------------------
        # LEGAL BALL
        #
        # Wide and no-ball are not legal deliveries.
        # ----------------------------------------------------

        legal_ball = (
            extra_wides == 0
            and extra_noballs == 0
        )


        # ----------------------------------------------------
        # BOWLER WICKET
        # ----------------------------------------------------

        bowler_wicket = is_bowler_wicket(
            wicket_value,
            row.wicket_kind
        )


        # ----------------------------------------------------
        # UPDATE STATE
        # ----------------------------------------------------

        state["runs"] += bowler_runs

        if legal_ball:
            state["balls"] += 1

        state["wickets"] += bowler_wicket


        state[
            "recent_runs"
        ].append(
            bowler_runs
        )


        state[
            "recent_wickets"
        ].append(
            bowler_wicket
        )


        # Keep only recent 12 deliveries

        if len(
            state["recent_runs"]
        ) > 12:

            state["recent_runs"] = (
                state[
                    "recent_runs"
                ][-12:]
            )


        if len(
            state["recent_wickets"]
        ) > 12:

            state["recent_wickets"] = (
                state[
                    "recent_wickets"
                ][-12:]
            )


        # ----------------------------------------------------
        # UPDATE FINAL FIGURES
        # ----------------------------------------------------

        if key not in final_figures:

            final_figures[key] = {
                "final_bowler_runs": 0.0,
                "final_bowler_balls": 0,
                "final_bowler_wickets": 0
            }


        final_figures[key][
            "final_bowler_runs"
        ] += bowler_runs


        if legal_ball:

            final_figures[key][
                "final_bowler_balls"
            ] += 1


        final_figures[key][
            "final_bowler_wickets"
        ] += bowler_wicket


    # --------------------------------------------------------
    # FLUSH PREDICTION BUFFER
    # --------------------------------------------------------

    if len(
        prediction_buffer
    ) >= 100_000:

        prediction_df = pd.DataFrame(
            prediction_buffer
        )


        if os.path.exists(
            TEMP_POINTS_PATH
        ):

            prediction_df.to_csv(
                TEMP_POINTS_PATH,
                mode="a",
                header=False,
                index=False
            )

        else:

            prediction_df.to_csv(
                TEMP_POINTS_PATH,
                index=False
            )


        prediction_buffer = []


# ============================================================
# WRITE REMAINING PREDICTION POINTS
# ============================================================

if prediction_buffer:

    prediction_df = pd.DataFrame(
        prediction_buffer
    )


    if os.path.exists(
        TEMP_POINTS_PATH
    ):

        prediction_df.to_csv(
            TEMP_POINTS_PATH,
            mode="a",
            header=False,
            index=False
        )

    else:

        prediction_df.to_csv(
            TEMP_POINTS_PATH,
            index=False
        )


    prediction_buffer = []


# ============================================================
# BASIC PROCESSING RESULTS
# ============================================================

print("\n" + "=" * 70)
print("DELIVERY PROCESSING COMPLETE")
print("=" * 70)

print(
    f"Delivery rows processed: "
    f"{total_delivery_rows:,}"
)

print(
    f"Prediction points created: "
    f"{total_prediction_points:,}"
)

print(
    f"Bowler innings created: "
    f"{len(final_figures):,}"
)


# ============================================================
# CONVERT FINAL FIGURES TO DATAFRAME
# ============================================================

print("\nCreating final bowling figures table...")

final_rows = []


for key, values in final_figures.items():

    match_id, innings_number, bowler = key


    final_rows.append({
        "match_id":
            match_id,

        "innings_number":
            innings_number,

        "bowler":
            bowler,

        "final_bowler_runs":
            values["final_bowler_runs"],

        "final_bowler_balls":
            values["final_bowler_balls"],

        "final_bowler_wickets":
            values["final_bowler_wickets"]
    })


final_df = pd.DataFrame(
    final_rows
)


print(
    f"Final bowling innings: "
    f"{len(final_df):,}"
)


print(
    f"Final unique matches: "
    f"{final_df['match_id'].nunique():,}"
)


print(
    f"Final unique bowlers: "
    f"{final_df['bowler'].nunique():,}"
)


# ============================================================
# MERGE MATCH DATE
# ============================================================

final_df = final_df.merge(
    metadata,
    on="match_id",
    how="left"
)


# ============================================================
# BUILD HISTORICAL BOWLER FEATURES
# ============================================================

print("\nBuilding historical bowler features...")

final_df = final_df.sort_values(
    [
        "match_date",
        "match_id",
        "innings_number"
    ]
).reset_index(
    drop=True
)


bowler_history = {}

historical_rows = []


for row in final_df.itertuples(
    index=False
):

    bowler = row.bowler


    if bowler not in bowler_history:

        bowler_history[bowler] = {
            "runs": [],
            "balls": [],
            "wickets": []
        }


    history = bowler_history[
        bowler
    ]


    # --------------------------------------------------------
    # CAREER FEATURES BEFORE CURRENT INNINGS
    # --------------------------------------------------------

    career_innings_before = len(
        history["runs"]
    )


    career_runs_before = sum(
        history["runs"]
    )


    career_balls_before = sum(
        history["balls"]
    )


    career_wickets_before = sum(
        history["wickets"]
    )


    career_economy_before = (
        calculate_economy(
            career_runs_before,
            career_balls_before
        )
    )


    # --------------------------------------------------------
    # PREVIOUS INNINGS
    # --------------------------------------------------------

    previous_innings_runs = (
        history["runs"][-1]
        if history["runs"]
        else 0
    )


    previous_innings_wickets = (
        history["wickets"][-1]
        if history["wickets"]
        else 0
    )


    # --------------------------------------------------------
    # PREVIOUS 3
    # --------------------------------------------------------

    previous_3_runs = sum(
        history["runs"][-3:]
    )


    previous_3_balls = sum(
        history["balls"][-3:]
    )


    previous_3_wickets = sum(
        history["wickets"][-3:]
    )


    previous_3_economy = (
        calculate_economy(
            previous_3_runs,
            previous_3_balls
        )
    )


    # --------------------------------------------------------
    # PREVIOUS 5
    # --------------------------------------------------------

    previous_5_runs = sum(
        history["runs"][-5:]
    )


    previous_5_balls = sum(
        history["balls"][-5:]
    )


    previous_5_wickets = sum(
        history["wickets"][-5:]
    )


    previous_5_economy = (
        calculate_economy(
            previous_5_runs,
            previous_5_balls
        )
    )


    # --------------------------------------------------------
    # PREVIOUS 10
    # --------------------------------------------------------

    previous_10_runs = sum(
        history["runs"][-10:]
    )


    previous_10_balls = sum(
        history["balls"][-10:]
    )


    previous_10_wickets = sum(
        history["wickets"][-10:]
    )


    previous_10_economy = (
        calculate_economy(
            previous_10_runs,
            previous_10_balls
        )
    )


    # --------------------------------------------------------
    # STORE HISTORICAL STATE
    # --------------------------------------------------------

    historical_rows.append({
        "match_id":
            row.match_id,

        "innings_number":
            int(row.innings_number),

        "bowler":
            bowler,

        "career_bowling_innings_before":
            career_innings_before,

        "career_runs_conceded_before":
            career_runs_before,

        "career_balls_before":
            career_balls_before,

        "career_wickets_before":
            career_wickets_before,

        "career_economy_before":
            career_economy_before,

        "previous_innings_runs":
            previous_innings_runs,

        "previous_innings_wickets":
            previous_innings_wickets,

        "previous_3_economy":
            previous_3_economy,

        "previous_5_economy":
            previous_5_economy,

        "previous_10_economy":
            previous_10_economy,

        "previous_3_wickets":
            previous_3_wickets,

        "previous_5_wickets":
            previous_5_wickets,

        "previous_10_wickets":
            previous_10_wickets,

        "previous_5_balls":
            previous_5_balls,

        "previous_10_balls":
            previous_10_balls
    })


    # --------------------------------------------------------
    # UPDATE HISTORY AFTER CURRENT INNINGS
    #
    # This prevents current-match leakage.
    # --------------------------------------------------------

    history["runs"].append(
        float(
            row.final_bowler_runs
        )
    )


    history["balls"].append(
        int(
            row.final_bowler_balls
        )
    )


    history["wickets"].append(
        int(
            row.final_bowler_wickets
        )
    )


historical_df = pd.DataFrame(
    historical_rows
)


print(
    f"Historical rows: "
    f"{len(historical_df):,}"
)


# ============================================================
# LOAD PREDICTION POINTS
# ============================================================

print("\nLoading prediction points...")

points = pd.read_csv(
    TEMP_POINTS_PATH,
    low_memory=False
)


print(
    f"Prediction rows loaded: "
    f"{len(points):,}"
)


# ============================================================
# MERGE FINAL TARGET
# ============================================================

print("\nMerging final bowling targets...")

points = points.merge(
    final_df[
        [
            "match_id",
            "innings_number",
            "bowler",
            "final_bowler_runs",
            "final_bowler_balls",
            "final_bowler_wickets",
            "match_date"
        ]
    ],
    on=[
        "match_id",
        "innings_number",
        "bowler"
    ],
    how="inner"
)


# ============================================================
# MERGE HISTORICAL FEATURES
# ============================================================

print(
    "\nMerging historical bowler features..."
)

points = points.merge(
    historical_df,
    on=[
        "match_id",
        "innings_number",
        "bowler"
    ],
    how="left"
)


# ============================================================
# NUMERIC CLEANING
# ============================================================

numeric_columns = [
    "balls_bowled",
    "runs_conceded_so_far",
    "wickets_taken_so_far",
    "current_economy",
    "recent_runs",
    "recent_wickets",
    "final_bowler_runs",
    "final_bowler_balls",
    "final_bowler_wickets"
]


numeric_columns.extend(
    [
        column
        for column in historical_df.columns
        if column not in [
            "match_id",
            "innings_number",
            "bowler"
        ]
    ]
)


numeric_columns = list(
    dict.fromkeys(
        numeric_columns
    )
)


for column in numeric_columns:

    if column in points.columns:

        points[column] = pd.to_numeric(
            points[column],
            errors="coerce"
        )


# ============================================================
# CHECK CURRENT STATE VS TARGET
# ============================================================

points = points[
    points["final_bowler_runs"]
    >=
    points["runs_conceded_so_far"]
].copy()


# ============================================================
# REMOVE DUPLICATE PREDICTION POINTS
# ============================================================

before_duplicates = len(
    points
)


points = points.drop_duplicates(
    subset=[
        "match_id",
        "innings_number",
        "bowler",
        "balls_bowled"
    ]
)


duplicate_count = (
    before_duplicates
    - len(points)
)


# ============================================================
# FINAL VALIDATION
# ============================================================

print("\n" + "=" * 70)
print("FINAL VALIDATION")
print("=" * 70)


print(
    f"Prediction rows: "
    f"{len(points):,}"
)


print(
    f"Unique matches: "
    f"{points['match_id'].nunique():,}"
)


print(
    f"Unique bowlers: "
    f"{points['bowler'].nunique():,}"
)


print(
    f"Columns: "
    f"{len(points.columns)}"
)


print(
    f"Missing values: "
    f"{points.isna().sum().sum():,}"
)


print(
    f"Duplicate prediction points removed: "
    f"{duplicate_count:,}"
)


print(
    f"Target mean: "
    f"{points['final_bowler_runs'].mean():.4f}"
)


print(
    f"Target median: "
    f"{points['final_bowler_runs'].median():.4f}"
)


print(
    f"Target minimum: "
    f"{points['final_bowler_runs'].min():.4f}"
)


print(
    f"Target maximum: "
    f"{points['final_bowler_runs'].max():.4f}"
)


print(
    f"Historical feature columns: "
    f"{len(historical_df.columns) - 3}"
)


# ============================================================
# CHECK HISTORICAL FIRST-INNINGS VALUES
# ============================================================

first_innings = points[
    points["career_bowling_innings_before"] == 0
]


historical_feature_columns = [
    "career_runs_conceded_before",
    "career_balls_before",
    "career_wickets_before",
    "career_economy_before",
    "previous_innings_runs",
    "previous_innings_wickets",
    "previous_3_economy",
    "previous_5_economy",
    "previous_10_economy",
    "previous_3_wickets",
    "previous_5_wickets",
    "previous_10_wickets",
    "previous_5_balls",
    "previous_10_balls"
]


first_history_sum = (
    first_innings[
        historical_feature_columns
    ]
    .fillna(0)
    .abs()
    .sum()
    .sum()
)


print(
    f"First-career historical feature "
    f"absolute sum: {first_history_sum:.4f}"
)


# ============================================================
# SAVE FINAL DATASET
# ============================================================

print("\nSaving final dataset...")

points.to_csv(
    OUTPUT_PATH,
    index=False
)


# ============================================================
# CLEAN TEMP FILE
# ============================================================

if os.path.exists(
    TEMP_POINTS_PATH
):

    os.remove(
        TEMP_POINTS_PATH
    )


# ============================================================
# COMPLETE
# ============================================================

print("\n" + "=" * 70)
print("CORRECTED BOWLER SCORE DATASET COMPLETE")
print("=" * 70)


print(
    f"\nSaved to:"
)


print(
    OUTPUT_PATH
)


print(
    f"\nRows: {len(points):,}"
)


print(
    f"Columns: {len(points.columns)}"
)


print(
    "\nDataset is ready for Bowler Runs Prediction training."
)