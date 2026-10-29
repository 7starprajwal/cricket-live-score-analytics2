import os
import pandas as pd


INPUT_PATH = r"D:\Final_project_cricket_data\features\delivery_features.csv"
OUTPUT_PATH = r"D:\Final_project_cricket_data\features\batter_wicket_risk_dataset.csv"

CHUNK_SIZE = 200_000
WINDOW_LEGAL_BALLS = 12


print("=" * 60)
print("BATTER WICKET RISK DATASET BUILDER")
print("=" * 60)
print(f"Input : {INPUT_PATH}")
print(f"Output: {OUTPUT_PATH}")
print()


# ============================================================
# PASS 1
# Find the dismissal delivery for every batter in every innings
# ============================================================

print("PASS 1: Finding batter dismissal events...")
print()

dismissals = {}

pass1_columns = [
    "match_id",
    "innings_number",
    "batter",
    "player_out",
    "delivery_index",
    "balls_bowled",
    "legal_ball",
]


# The current feature file does not yet contain delivery_index.
# Therefore we calculate the delivery sequence ourselves while
# reading each innings in CSV order.

delivery_counters = {}

rows_processed = 0
dismissal_count = 0
chunks = 0

for chunk in pd.read_csv(
    INPUT_PATH,
    usecols=[
        "match_id",
        "innings_number",
        "batter",
        "player_out",
        "balls_bowled",
        "legal_ball",
    ],
    chunksize=CHUNK_SIZE,
):

    chunks += 1
    rows_processed += len(chunk)

    for row in chunk.itertuples(index=False):

        innings_key = (
            row.match_id,
            row.innings_number,
        )

        current_delivery_index = delivery_counters.get(
            innings_key,
            0,
        ) + 1

        delivery_counters[innings_key] = current_delivery_index

        if pd.notna(row.player_out):

            player_out = str(row.player_out)

            dismissal_key = (
                row.match_id,
                row.innings_number,
                player_out,
            )

            # A batter should normally have only one dismissal
            # in an innings. Keep the first one if duplicates occur.
            if dismissal_key not in dismissals:

                dismissals[dismissal_key] = (
                    current_delivery_index,
                    int(row.balls_bowled),
                    int(row.legal_ball),
                )

                dismissal_count += 1

    if chunks % 5 == 0:
        print(
            f"Processed chunks: {chunks:3d} | "
            f"Rows: {rows_processed:,} | "
            f"Dissmissals: {dismissal_count:,}"
        )


print()
print("PASS 1 COMPLETE")
print(f"Rows scanned       : {rows_processed:,}")
print(f"Dismissal events   : {dismissal_count:,}")
print()


# ============================================================
# PASS 2
# Generate current-state features + wicket-risk target
# ============================================================

print("PASS 2: Building wicket-risk training dataset...")
print()

feature_columns = [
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


output_columns = feature_columns + [
    "wicket_risk_target"
]


if os.path.exists(OUTPUT_PATH):
    os.remove(OUTPUT_PATH)


total_rows = 0
positive_rows = 0
output_chunks = 0


# We need delivery sequence again for each innings.
delivery_counters = {}


for chunk in pd.read_csv(
    INPUT_PATH,
    usecols=feature_columns + ["player_out"],
    chunksize=CHUNK_SIZE,
):

    output_chunks += 1

    targets = []

    for row in chunk.itertuples(index=False):

        innings_key = (
            row.match_id,
            row.innings_number,
        )

        current_delivery_index = delivery_counters.get(
            innings_key,
            0,
        ) + 1

        delivery_counters[innings_key] = current_delivery_index

        dismissal_key = (
            row.match_id,
            row.innings_number,
            str(row.batter),
        )

        target = 0

        dismissal = dismissals.get(dismissal_key)

        if dismissal is not None:

            (
                dismissal_delivery_index,
                dismissal_balls_before,
                dismissal_is_legal,
            ) = dismissal

            # Dismissal must be on the current delivery or later.
            if dismissal_delivery_index >= current_delivery_index:

                # Number of legal deliveries from the current
                # delivery through the dismissal delivery.
                legal_balls_to_dismissal = (
                    dismissal_balls_before
                    - int(row.balls_bowled)
                    + dismissal_is_legal
                )

                if legal_balls_to_dismissal <= WINDOW_LEGAL_BALLS:
                    target = 1

        targets.append(target)

    chunk["wicket_risk_target"] = targets

    # player_out is only needed internally for target creation.
    chunk = chunk[output_columns]

    total_rows += len(chunk)
    positive_rows += int(chunk["wicket_risk_target"].sum())

    chunk.to_csv(
        OUTPUT_PATH,
        mode="a",
        header=not os.path.exists(OUTPUT_PATH),
        index=False,
    )

    if output_chunks % 5 == 0:
        print(
            f"Processed chunks: {output_chunks:3d} | "
            f"Rows: {total_rows:,} | "
            f"Positive: {positive_rows:,}"
        )


print()
print("=" * 60)
print("WICKET RISK DATASET COMPLETE")
print("=" * 60)

print(f"Rows generated     : {total_rows:,}")
print(f"Positive targets   : {positive_rows:,}")
print(f"Negative targets   : {total_rows - positive_rows:,}")

if total_rows > 0:
    positive_rate = positive_rows / total_rows
    print(f"Positive rate      : {positive_rate:.4%}")

print()
print(f"Output file        : {OUTPUT_PATH}")
print("=" * 60)