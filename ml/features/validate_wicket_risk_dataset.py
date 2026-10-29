import os
import pandas as pd


INPUT_PATH = r"D:\Final_project_cricket_data\features\batter_wicket_risk_dataset.csv"

CHUNK_SIZE = 200_000


print("=" * 60)
print("BATTER WICKET RISK DATASET VALIDATION")
print("=" * 60)
print(f"Input: {INPUT_PATH}")
print()


required_columns = {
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
    "wicket_risk_target",
}


if not os.path.exists(INPUT_PATH):
    raise FileNotFoundError(INPUT_PATH)


total_rows = 0
positive_rows = 0
negative_rows = 0
missing_rows = 0
duplicate_rows = 0

unique_matches = set()
unique_batters = set()

first_columns = None

chunk_number = 0


for chunk in pd.read_csv(
    INPUT_PATH,
    chunksize=CHUNK_SIZE,
    low_memory=False,
):

    chunk_number += 1

    if first_columns is None:
        first_columns = set(chunk.columns)

        missing_columns = required_columns - first_columns

        if missing_columns:
            print("ERROR: Missing columns:")
            print(sorted(missing_columns))
            raise ValueError("Required columns are missing.")

    total_rows += len(chunk)

    positive_rows += int(
        (chunk["wicket_risk_target"] == 1).sum()
    )

    negative_rows += int(
        (chunk["wicket_risk_target"] == 0).sum()
    )

    missing_rows += int(
        chunk.isna().any(axis=1).sum()
    )

    unique_matches.update(
        chunk["match_id"].astype(str).unique()
    )

    unique_batters.update(
        chunk["batter"].astype(str).unique()
    )

    if chunk_number % 10 == 0:
        print(
            f"Chunks: {chunk_number:3d} | "
            f"Rows: {total_rows:,}"
        )


print()
print("=" * 60)
print("VALIDATION RESULTS")
print("=" * 60)

print(f"Total rows          : {total_rows:,}")
print(f"Positive targets    : {positive_rows:,}")
print(f"Negative targets    : {negative_rows:,}")
print(f"Missing-value rows  : {missing_rows:,}")
print(f"Unique matches      : {len(unique_matches):,}")
print(f"Unique batters      : {len(unique_batters):,}")

print()

if total_rows > 0:
    print(
        f"Positive rate       : "
        f"{positive_rows / total_rows:.4%}"
    )

print()

print("Target values found:")

target_values = set()

for chunk in pd.read_csv(
    INPUT_PATH,
    usecols=["wicket_risk_target"],
    chunksize=CHUNK_SIZE,
):
    target_values.update(
        chunk["wicket_risk_target"].dropna().unique()
    )

print(sorted(target_values))

print()
print("=" * 60)

if (
    total_rows == 11_615_100
    and positive_rows > 0
    and negative_rows > 0
    and missing_rows == 0
    and target_values.issubset({0, 1})
):
    print("VALIDATION STATUS: PASSED")
else:
    print("VALIDATION STATUS: REVIEW REQUIRED")

print("=" * 60)