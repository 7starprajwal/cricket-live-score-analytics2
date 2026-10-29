import os
from collections import defaultdict, deque

import pandas as pd


# ============================================================
# CONFIGURATION
# ============================================================

INPUT_PATH = r"D:\Final_project_cricket_data\processed\deliveries.csv"

OUTPUT_DIR = r"D:\Final_project_cricket_data\features"

OUTPUT_PATH = os.path.join(
    OUTPUT_DIR,
    "bowler_wicket_risk_dataset.csv"
)

CHUNK_SIZE = 200_000

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ============================================================
# INPUT COLUMNS
# ============================================================

USE_COLUMNS = [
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
    "batter_runs",
    "extra_runs",
    "total_runs",
    "extra_wides",
    "extra_noballs",
    "extra_byes",
    "extra_legbyes",
    "extra_penalty",
    "wicket",
    "wicket_kind",
]


# ============================================================
# WICKET TYPES NOT CREDITED TO BOWLER
# ============================================================

EXCLUDED_WICKET_KINDS = {
    "run out",
    "retired hurt",
    "retired out",
    "obstructing the field",
}


# ============================================================
# HELPERS
# ============================================================

def clean_text(value):
    if pd.isna(value):
        return ""
    return str(value)


def is_bowler_wicket(wicket, wicket_kind):
    """
    Determine whether the wicket should be credited
    to the bowler.
    """

    if int(wicket) != 1:
        return False

    kind = clean_text(wicket_kind).strip().lower()

    if kind in EXCLUDED_WICKET_KINDS:
        return False

    return True


def is_legal_ball(extra_wides, extra_noballs):
    return (
        int(extra_wides) == 0
        and int(extra_noballs) == 0
    )


# ============================================================
# STATE
# ============================================================

# State for each bowler within each innings.
bowler_states = {}


# Recent events for each bowler.
recent_events = defaultdict(
    lambda: deque(maxlen=12)
)


# Pending prediction points.

# Each prediction remains pending until:
# - a wicket occurs within its next 12 legal balls, or
# - 12 legal balls have passed.
#
# This allows us to calculate the future target without
# storing the entire 11.6 million row dataset in memory.

pending_predictions = defaultdict(deque)


# ============================================================
# OUTPUT
# ============================================================

if os.path.exists(OUTPUT_PATH):
    os.remove(OUTPUT_PATH)


first_write = True

total_rows = 0
prediction_rows = 0
positive_targets = 0
negative_targets = 0


# ============================================================
# FEATURE COLUMNS
# ============================================================

FEATURE_COLUMNS = [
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

    # State BEFORE current delivery
    "legal_balls_before",
    "runs_conceded_before",
    "wickets_before",
    "overs_before",
    "economy_before",
    "wickets_per_over_before",

    # Recent form
    "recent_runs_12",
    "recent_wickets_12",
    "recent_runs_per_ball",
    "recent_wicket_rate",
    "recent_dot_rate",

    # Current innings bowling state
    "dot_balls_before",
    "fours_conceded_before",
    "sixes_conceded_before",

    # Target
    "target_wicket_next_12",
]


# ============================================================
# WRITE COMPLETED PREDICTIONS
# ============================================================

def write_predictions(rows):
    """
    Append completed prediction rows to CSV.
    """

    global first_write

    if not rows:
        return

    output_df = pd.DataFrame(
        rows,
        columns=FEATURE_COLUMNS
    )

    output_df.to_csv(
        OUTPUT_PATH,
        mode="a",
        header=first_write,
        index=False,
    )

    first_write = False


# ============================================================
# MAIN PROCESSING
# ============================================================

print("=" * 70)
print("BUILDING BOWLER WICKET RISK DATASET")
print("=" * 70)

print()
print("Input:")
print(INPUT_PATH)

print()
print("Output:")
print(OUTPUT_PATH)

print()
print("Prediction target:")
print(
    "Wicket during current delivery or next 12 legal deliveries"
)

print()
print("Processing delivery data...")


# ============================================================
# READ CHUNKS
# ============================================================

for chunk_number, chunk in enumerate(
    pd.read_csv(
        INPUT_PATH,
        usecols=USE_COLUMNS,
        chunksize=CHUNK_SIZE,
        low_memory=False,
    ),
    start=1,
):

    print()
    print(
        f"Processing chunk {chunk_number}..."
    )

    # --------------------------------------------------------
    # Normalize numeric columns
    # --------------------------------------------------------

    numeric_columns = [
        "innings_number",
        "over_number",
        "delivery_number",
        "batter_runs",
        "extra_runs",
        "total_runs",
        "extra_wides",
        "extra_noballs",
        "extra_byes",
        "extra_legbyes",
        "extra_penalty",
        "wicket",
    ]

    for column in numeric_columns:
        chunk[column] = pd.to_numeric(
            chunk[column],
            errors="coerce"
        ).fillna(0)

    # --------------------------------------------------------
    # Normalize text columns
    # --------------------------------------------------------

    text_columns = [
        "match_id",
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
        "wicket_kind",
    ]

    for column in text_columns:
        chunk[column] = (
            chunk[column]
            .fillna("")
            .astype(str)
        )

    completed_rows = []

    # ========================================================
    # PROCESS EVERY DELIVERY
    # ========================================================

    for row in chunk.itertuples(index=False):

        total_rows += 1

        match_id = row.match_id
        innings_number = int(row.innings_number)
        bowler = row.bowler

        if not bowler:
            continue

        state_key = (
            match_id,
            innings_number,
            bowler,
        )

        # ----------------------------------------------------
        # INITIALIZE BOWLER STATE
        # ----------------------------------------------------

        if state_key not in bowler_states:

            bowler_states[state_key] = {
                "legal_balls": 0,
                "runs_conceded": 0,
                "wickets": 0,
                "dot_balls": 0,
                "fours_conceded": 0,
                "sixes_conceded": 0,
            }

        state = bowler_states[state_key]

        recent = recent_events[state_key]

        pending = pending_predictions[state_key]

        # ----------------------------------------------------
        # STATE BEFORE CURRENT DELIVERY
        # ----------------------------------------------------

        legal_balls_before = state["legal_balls"]

        runs_before = state["runs_conceded"]

        wickets_before = state["wickets"]

        overs_before = (
            legal_balls_before / 6.0
        )

        economy_before = (
            runs_before / overs_before
            if overs_before > 0
            else 0.0
        )

        wickets_per_over_before = (
            wickets_before / overs_before
            if overs_before > 0
            else 0.0
        )

        recent_runs = sum(
            event["runs"]
            for event in recent
        )

        recent_wickets = sum(
            event["wicket"]
            for event in recent
        )

        recent_legal_balls = sum(
            event["legal"]
            for event in recent
        )

        recent_dot_balls = sum(
            event["dot"]
            for event in recent
        )

        recent_runs_per_ball = (
            recent_runs / recent_legal_balls
            if recent_legal_balls > 0
            else 0.0
        )

        recent_wicket_rate = (
            recent_wickets / recent_legal_balls
            if recent_legal_balls > 0
            else 0.0
        )

        recent_dot_rate = (
            recent_dot_balls / recent_legal_balls
            if recent_legal_balls > 0
            else 0.0
        )

        # ----------------------------------------------------
        # CREATE PREDICTION POINT
        #
        # IMPORTANT:
        # No current delivery outcome is included.
        # Everything represents state BEFORE this delivery.
        # ----------------------------------------------------

        prediction = {
            "match_id": match_id,
            "match_type": row.match_type,
            "season": row.season,
            "city": row.city,
            "venue": row.venue,
            "gender": row.gender,
            "team_type": row.team_type,
            "team": row.team,
            "opposition": row.opposition,

            "innings_number": innings_number,
            "over_number": int(row.over_number),
            "delivery_number": int(row.delivery_number),

            "batter": row.batter,
            "bowler": bowler,

            "legal_balls_before": legal_balls_before,
            "runs_conceded_before": runs_before,
            "wickets_before": wickets_before,

            "overs_before": overs_before,
            "economy_before": economy_before,
            "wickets_per_over_before": wickets_per_over_before,

            "recent_runs_12": recent_runs,
            "recent_wickets_12": recent_wickets,
            "recent_runs_per_ball": recent_runs_per_ball,
            "recent_wicket_rate": recent_wicket_rate,
            "recent_dot_rate": recent_dot_rate,

            "dot_balls_before": state["dot_balls"],
            "fours_conceded_before": state["fours_conceded"],
            "sixes_conceded_before": state["sixes_conceded"],

            "target_wicket_next_12": 0,
        }

        # Store how many legal balls had already been bowled
        # when this prediction was created.
        pending.append(
            (
                legal_balls_before,
                prediction
            )
        )

        prediction_rows += 1

        # ----------------------------------------------------
        # CURRENT DELIVERY INFORMATION
        # ----------------------------------------------------

        legal = is_legal_ball(
            row.extra_wides,
            row.extra_noballs
        )

        bowler_wicket = is_bowler_wicket(
            row.wicket,
            row.wicket_kind
        )

        # ----------------------------------------------------
        # TARGET UPDATE
        #
        # Current delivery is included in the prediction
        # window.
        # ----------------------------------------------------

        if bowler_wicket:

            # Every currently pending prediction that has
            # not yet expired gets a positive target.
            for _, prediction in pending:
                prediction[
                    "target_wicket_next_12"
                ] = 1

        # ----------------------------------------------------
        # UPDATE BOWLER STATE
        # ----------------------------------------------------

        if legal:

            # Bowler runs:
            #
            # Total runs
            # minus byes
            # minus leg-byes
            # minus penalty runs
            #
            bowler_runs = (
                int(row.total_runs)
                - int(row.extra_byes)
                - int(row.extra_legbyes)
                - int(row.extra_penalty)
            )

            bowler_runs = max(
                0,
                bowler_runs
            )

            state["legal_balls"] += 1

            state["runs_conceded"] += bowler_runs

            if int(row.batter_runs) == 0:
                state["dot_balls"] += 1

            if int(row.batter_runs) == 4:
                state["fours_conceded"] += 1

            if int(row.batter_runs) == 6:
                state["sixes_conceded"] += 1

        if bowler_wicket:
            state["wickets"] += 1

        # ----------------------------------------------------
        # RECENT EVENT
        # ----------------------------------------------------

        recent.append(
            {
                "runs": int(row.total_runs),
                "wicket": int(bowler_wicket),
                "legal": int(legal),
                "dot": int(
                    legal
                    and int(row.batter_runs) == 0
                ),
            }
        )

        # ----------------------------------------------------
        # FINALIZE EXPIRED PREDICTIONS
        #
        # A prediction created at legal ball N is valid through
        # legal ball N+11.
        #
        # After 12 legal balls have passed, it is complete.
        # ----------------------------------------------------

        while pending:

            start_legal_balls, prediction = pending[0]

            legal_balls_elapsed = (
                state["legal_balls"]
                - start_legal_balls
            )

            if legal_balls_elapsed >= 12:

                pending.popleft()

                completed_rows.append(
                    prediction
                )

                if prediction[
                    "target_wicket_next_12"
                ] == 1:

                    positive_targets += 1

                else:

                    negative_targets += 1

            else:
                break

        # ----------------------------------------------------
        # PERIODIC FLUSH
        # ----------------------------------------------------

        if len(completed_rows) >= 25_000:

            write_predictions(
                completed_rows
            )

            completed_rows = []

    # --------------------------------------------------------
    # Write completed rows from this chunk
    # --------------------------------------------------------

    if completed_rows:

        write_predictions(
            completed_rows
        )

        completed_rows = []

    print(
        f"Rows processed: {total_rows:,} | "
        f"Prediction points created: {prediction_rows:,} | "
        f"Completed positives: {positive_targets:,} | "
        f"Completed negatives: {negative_targets:,}"
    )


# ============================================================
# FINALIZE REMAINING PREDICTIONS
# ============================================================

print()
print("=" * 70)
print("FINALIZING END-OF-INNINGS PREDICTIONS")
print("=" * 70)

remaining_rows = []

for pending in pending_predictions.values():

    while pending:

        _, prediction = pending.popleft()

        remaining_rows.append(
            prediction
        )

        if prediction[
            "target_wicket_next_12"
        ] == 1:

            positive_targets += 1

        else:

            negative_targets += 1


        if len(remaining_rows) >= 25_000:

            write_predictions(
                remaining_rows
            )

            remaining_rows = []


if remaining_rows:

    write_predictions(
        remaining_rows
    )


# ============================================================
# FINAL VALIDATION
# ============================================================

print()
print("=" * 70)
print("FINAL VALIDATION")
print("=" * 70)

if not os.path.exists(OUTPUT_PATH):

    raise RuntimeError(
        "Output dataset was not created."
    )


# Read only the columns necessary for validation.
validation_df = pd.read_csv(
    OUTPUT_PATH,
    usecols=[
        "match_id",
        "innings_number",
        "delivery_number",
        "bowler",
        "target_wicket_next_12",
    ],
    low_memory=False,
)

print(
    f"Prediction rows: "
    f"{len(validation_df):,}"
)

print(
    f"Unique matches: "
    f"{validation_df['match_id'].nunique():,}"
)

print(
    f"Unique bowlers: "
    f"{validation_df['bowler'].nunique():,}"
)

print(
    f"Missing values: "
    f"{validation_df.isna().sum().sum():,}"
)

duplicates = validation_df.duplicated(
    subset=[
        "match_id",
        "innings_number",
        "delivery_number",
        "bowler",
    ]
).sum()

print(
    f"Duplicate prediction points: "
    f"{duplicates:,}"
)

positive = int(
    validation_df[
        "target_wicket_next_12"
    ].sum()
)

negative = (
    len(validation_df)
    - positive
)

positive_rate = (
    positive / len(validation_df)
    if len(validation_df) > 0
    else 0
)

print(
    f"Positive targets: "
    f"{positive:,}"
)

print(
    f"Negative targets: "
    f"{negative:,}"
)

print(
    f"Positive rate: "
    f"{positive_rate:.4%}"
)

print()
print("Target distribution:")

print(
    validation_df[
        "target_wicket_next_12"
    ].value_counts()
    .sort_index()
)

print()
print("=" * 70)
print("BOWLER WICKET RISK DATASET COMPLETE")
print("=" * 70)

print()
print("Saved to:")
print(OUTPUT_PATH)