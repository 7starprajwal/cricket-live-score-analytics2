import os
import re
import pandas as pd

FEATURE_PATH = r"D:\Final_project_cricket_data\features\delivery_features.csv"
OUTPUT_PATH = r"D:\Final_project_cricket_data\features\batter_score_dataset.csv"

CHUNK_SIZE = 200_000


def normalize_match_id(value):
    if pd.isna(value):
        return ""

    value = str(value).strip()

    if re.fullmatch(r"-?\d+\.0+", value):
        value = value.split(".")[0]

    return value


def make_key(match_id, innings_number, batter):
    return (
        normalize_match_id(match_id),
        int(innings_number),
        str(batter)
    )


def main():

    print("=" * 75)
    print("BUILDING CLEAN BATTER SCORE DATASET")
    print("=" * 75)

    print(f"\nSource:")
    print(FEATURE_PATH)

    print(f"\nOutput:")
    print(OUTPUT_PATH)

    if not os.path.exists(FEATURE_PATH):
        raise FileNotFoundError(FEATURE_PATH)

    os.makedirs(
        os.path.dirname(OUTPUT_PATH),
        exist_ok=True
    )

    # ================================================================
    # PASS 1
    # FINAL SCORE FOR EVERY BATTER INNINGS
    # ================================================================

    print("\n" + "=" * 75)
    print("PASS 1: CALCULATING FINAL BATTER SCORES")
    print("=" * 75)

    batter_scores = {}

    total_rows = 0
    chunks = 0

    usecols = [
        "match_id",
        "innings_number",
        "batter",
        "batter_runs_so_far",
    ]

    for chunk in pd.read_csv(
        FEATURE_PATH,
        usecols=usecols,
        chunksize=CHUNK_SIZE,
        low_memory=False
    ):

        chunks += 1
        total_rows += len(chunk)

        for row in chunk.itertuples(index=False):

            if pd.isna(row.batter_runs_so_far):
                continue

            key = make_key(
                row.match_id,
                row.innings_number,
                row.batter
            )

            score = int(row.batter_runs_so_far)

            previous = batter_scores.get(key)

            if previous is None or score > previous:
                batter_scores[key] = score

        if chunks % 10 == 0:
            print(
                f"Processed rows: {total_rows:,} | "
                f"Batter innings: {len(batter_scores):,}"
            )

    print("\nPass 1 complete.")

    print(
        f"Rows scanned   : {total_rows:,}"
    )

    print(
        f"Batter innings : {len(batter_scores):,}"
    )

    # ================================================================
    # PASS 2
    # SELECT FIRST ROW AT EACH 6-BALL MILESTONE
    # ================================================================

    print("\n" + "=" * 75)
    print("PASS 2: SELECTING UNIQUE 6-BALL PREDICTION POINTS")
    print("=" * 75)

    read_columns = [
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
        "actual_delivery",
        "batter",
        "bowler",
        "non_striker",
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

    output_columns = [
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
        "actual_delivery",
        "batter",
        "bowler",
        "non_striker",
        "batter_runs_so_far",
        "batter_balls_faced",
        "batter_strike_rate",
        "runs_so_far",
        "wickets_lost",
        "balls_bowled",
        "current_run_rate",
        "recent_runs",
        "recent_wickets",
        "final_batter_score",
    ]

    prediction_rows = []

    # Track which milestones have already been selected
    selected_milestones = set()

    total_rows = 0
    selected_rows = 0
    chunks = 0

    for chunk in pd.read_csv(
        FEATURE_PATH,
        usecols=read_columns,
        chunksize=CHUNK_SIZE,
        low_memory=False
    ):

        chunks += 1
        total_rows += len(chunk)

        for row in chunk.itertuples(index=False):

            if pd.isna(row.batter_balls_faced):
                continue

            balls_faced = int(row.batter_balls_faced)

            if balls_faced <= 0:
                continue

            # Only 6-ball milestones.
            if balls_faced % 6 != 0:
                continue

            key = make_key(
                row.match_id,
                row.innings_number,
                row.batter
            )

            final_score = batter_scores.get(key)

            if final_score is None:
                continue

            # --------------------------------------------------------
            # Unique milestone key
            #
            # Example:
            # match 123, innings 1, batter X, 18 balls
            #
            # Once selected, later rows with the same 18-ball state
            # are ignored.
            # --------------------------------------------------------

            milestone_key = (
                normalize_match_id(row.match_id),
                int(row.innings_number),
                str(row.batter),
                balls_faced,
            )

            if milestone_key in selected_milestones:
                continue

            selected_milestones.add(milestone_key)

            prediction_rows.append([
                row.match_id,
                row.match_type,
                row.season,
                row.city,
                row.venue,
                row.gender,
                row.team_type,
                row.team,
                row.opposition,
                row.innings_number,
                row.over_number,
                row.delivery_number,
                row.actual_delivery,
                row.batter,
                row.bowler,
                row.non_striker,
                row.batter_runs_so_far,
                row.batter_balls_faced,
                row.batter_strike_rate,
                row.runs_so_far,
                row.wickets_lost,
                row.balls_bowled,
                row.current_run_rate,
                row.recent_runs,
                row.recent_wickets,
                final_score,
            ])

            selected_rows += 1

        if chunks % 10 == 0:
            print(
                f"Processed rows: {total_rows:,} | "
                f"Unique prediction points: {selected_rows:,}"
            )

    print("\nPass 2 complete.")

    print(
        f"Rows scanned          : {total_rows:,}"
    )

    print(
        f"Prediction points     : {selected_rows:,}"
    )

    # ================================================================
    # DATAFRAME
    # ================================================================

    print("\nCreating dataframe...")

    df = pd.DataFrame(
        prediction_rows,
        columns=output_columns
    )

    print(
        f"Rows    : {len(df):,}"
    )

    print(
        f"Columns : {len(df.columns)}"
    )

    # ================================================================
    # VALIDATION
    # ================================================================

    print("\n" + "=" * 75)
    print("VALIDATING DATASET")
    print("=" * 75)

    # Current score cannot exceed final score.
    invalid_current_score = (
        df["batter_runs_so_far"]
        > df["final_batter_score"]
    )

    invalid_count = int(
        invalid_current_score.sum()
    )

    print(
        f"Current score > final score: "
        f"{invalid_count:,}"
    )

    if invalid_count > 0:
        df = df[
            ~invalid_current_score
        ].copy()

    # Check duplicate prediction points.
    prediction_key = [
        "match_id",
        "innings_number",
        "batter",
        "batter_balls_faced",
    ]

    duplicate_count = int(
        df.duplicated(
            subset=prediction_key
        ).sum()
    )

    print(
        f"Duplicate prediction points: "
        f"{duplicate_count:,}"
    )

    # Check all prediction points are 6-ball milestones.
    invalid_milestones = (
        df["batter_balls_faced"] % 6 != 0
    )

    invalid_milestone_count = int(
        invalid_milestones.sum()
    )

    print(
        f"Invalid ball milestones: "
        f"{invalid_milestone_count:,}"
    )

    # Check missing values.
    missing = df.isna().sum()
    missing = missing[missing > 0]

    print(
        f"Columns with missing values: "
        f"{len(missing)}"
    )

    if len(missing) > 0:
        print(missing.to_string())

    # ================================================================
    # SAVE
    # ================================================================

    print("\nSaving clean dataset...")

    df.to_csv(
        OUTPUT_PATH,
        index=False
    )

    print("\n" + "=" * 75)
    print("CLEAN BATTER SCORE DATASET CREATED")
    print("=" * 75)

    print(
        f"Rows saved       : {len(df):,}"
    )

    print(
        f"Columns saved    : {len(df.columns)}"
    )

    print(
        f"Unique matches   : {df['match_id'].nunique():,}"
    )

    print(
        f"Unique batters   : {df['batter'].nunique():,}"
    )

    print(
        f"Prediction points: {len(df):,}"
    )

    print("\nTarget statistics:")

    print(
        df["final_batter_score"].describe()
    )

    print("\nMatch types:")

    print(
        df["match_type"]
        .value_counts()
        .to_string()
    )

    print("\nOutput:")
    print(OUTPUT_PATH)

    print("=" * 75)


if __name__ == "__main__":
    main()