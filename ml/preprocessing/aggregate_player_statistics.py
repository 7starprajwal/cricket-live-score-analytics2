from pathlib import Path
import pandas as pd
import numpy as np

INPUT = Path(r"D:\Final_project_cricket_data\processed\deliveries.csv")
OUTPUT_DIR = Path(r"D:\Final_project_cricket_data\statistics")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

print("=" * 60)
print("CRICSHEET PLAYER STATISTICS AGGREGATION")
print("=" * 60)

print("\nLoading deliveries...")

df = pd.read_csv(INPUT, low_memory=False)

print(f"Rows loaded: {len(df):,}")
print(f"Columns: {len(df.columns)}")

required = [
    "match_id",
    "match_type",
    "season",
    "innings_number",
    "over_number",
    "delivery_number",
    "actual_delivery",
    "batter",
    "bowler",
    "batter_runs",
    "extra_runs",
    "total_runs",
    "wicket",
    "wicket_kind",
    "player_out",
]

missing = [c for c in required if c not in df.columns]

if missing:
    raise ValueError(f"Missing required columns: {missing}")

# ---------------------------------------------------------
# CLEAN DATA
# ---------------------------------------------------------

for column in [
    "batter_runs",
    "extra_runs",
    "total_runs",
]:
    df[column] = pd.to_numeric(
        df[column],
        errors="coerce"
    ).fillna(0)

df["batter"] = df["batter"].fillna("").astype(str)
df["bowler"] = df["bowler"].fillna("").astype(str)

df["match_type"] = (
    df["match_type"]
    .fillna("unknown")
    .astype(str)
    .str.lower()
)

df["wicket_kind"] = (
    df["wicket_kind"]
    .fillna("")
    .astype(str)
    .str.lower()
)

df["player_out"] = (
    df["player_out"]
    .fillna("")
    .astype(str)
)

# A legal delivery is one without a wide or no-ball.
df["legal_ball"] = (
    (pd.to_numeric(df["extra_wides"], errors="coerce").fillna(0) == 0)
    &
    (pd.to_numeric(df["extra_noballs"], errors="coerce").fillna(0) == 0)
).astype(int)

print("\nMatch types:")
print(df["match_type"].value_counts())

# ---------------------------------------------------------
# BATTING INNINGS
# ---------------------------------------------------------

print("\nBuilding batting innings statistics...")

batting = (
    df.groupby(
        [
            "match_type",
            "match_id",
            "innings_number",
            "batter",
        ],
        dropna=False,
    )
    .agg(
        runs=("batter_runs", "sum"),
        deliveries=("batter_runs", "size"),
        legal_balls=("legal_ball", "sum"),
        fours=("batter_runs", lambda x: int((x == 4).sum())),
        sixes=("batter_runs", lambda x: int((x == 6).sum())),
    )
    .reset_index()
)

dismissal_kinds = {
    "bowled",
    "caught",
    "caught and bowled",
    "lbw",
    "stumped",
    "hit wicket",
}

dismissals = (
    df[
        (df["player_out"] == df["batter"])
        &
        (df["wicket_kind"].isin(dismissal_kinds))
    ]
    .groupby(
        [
            "match_type",
            "match_id",
            "innings_number",
            "batter",
        ]
    )
    .size()
    .reset_index(name="dismissed")
)

batting = batting.merge(
    dismissals,
    on=[
        "match_type",
        "match_id",
        "innings_number",
        "batter",
    ],
    how="left",
)

batting["dismissed"] = batting["dismissed"].fillna(0)

batting["strike_rate"] = np.where(
    batting["legal_balls"] > 0,
    batting["runs"] * 100 / batting["legal_balls"],
    0,
)

batting["fifty"] = (
    (batting["runs"] >= 50)
    &
    (batting["runs"] < 100)
).astype(int)

batting["hundred"] = (
    batting["runs"] >= 100
).astype(int)

batting.to_csv(
    OUTPUT_DIR / "player_batting_innings.csv",
    index=False,
)

print(
    f"Batting innings records: {len(batting):,}"
)

# ---------------------------------------------------------
# BOWLING INNINGS
# ---------------------------------------------------------

print("\nBuilding bowling innings statistics...")

# Runs conceded by bowler:
# total runs minus byes, leg-byes and penalty runs.
bowler_runs = (
    df["total_runs"]
    - pd.to_numeric(
        df["extra_byes"],
        errors="coerce"
    ).fillna(0)
    - pd.to_numeric(
        df["extra_legbyes"],
        errors="coerce"
    ).fillna(0)
    - pd.to_numeric(
        df["extra_penalty"],
        errors="coerce"
    ).fillna(0)
)

df["bowler_runs_conceded"] = bowler_runs.clip(lower=0)

bowling = (
    df.groupby(
        [
            "match_type",
            "match_id",
            "innings_number",
            "bowler",
        ],
        dropna=False,
    )
    .agg(
        deliveries=("total_runs", "size"),
        legal_balls=("legal_ball", "sum"),
        runs_conceded=("bowler_runs_conceded", "sum"),
    )
    .reset_index()
)

bowler_wickets = (
    df[
        (df["player_out"] != "")
        &
        (df["wicket_kind"].isin(dismissal_kinds))
    ]
    .groupby(
        [
            "match_type",
            "match_id",
            "innings_number",
            "bowler",
        ]
    )
    .size()
    .reset_index(name="wickets")
)

bowling = bowling.merge(
    bowler_wickets,
    on=[
        "match_type",
        "match_id",
        "innings_number",
        "bowler",
    ],
    how="left",
)

bowling["wickets"] = bowling["wickets"].fillna(0)

bowling["economy"] = np.where(
    bowling["legal_balls"] > 0,
    bowling["runs_conceded"] * 6 /
    bowling["legal_balls"],
    0,
)

bowling.to_csv(
    OUTPUT_DIR / "player_bowling_innings.csv",
    index=False,
)

print(
    f"Bowling innings records: {len(bowling):,}"
)

# ---------------------------------------------------------
# FORMAT-WISE BATTING
# ---------------------------------------------------------

print("\nBuilding format-wise batting statistics...")

batting_format = (
    batting.groupby(
        [
            "match_type",
            "batter",
        ],
        dropna=False,
    )
    .agg(
        matches=("match_id", "nunique"),
        innings=("match_id", "size"),
        runs=("runs", "sum"),
        balls=("legal_balls", "sum"),
        highest_score=("runs", "max"),
        hundreds=("hundred", "sum"),
        fifties=("fifty", "sum"),
        fours=("fours", "sum"),
        sixes=("sixes", "sum"),
        dismissals=("dismissed", "sum"),
    )
    .reset_index()
)

batting_format["average"] = np.where(
    batting_format["dismissals"] > 0,
    batting_format["runs"] /
    batting_format["dismissals"],
    batting_format["runs"],
)

batting_format["strike_rate"] = np.where(
    batting_format["balls"] > 0,
    batting_format["runs"] * 100 /
    batting_format["balls"],
    0,
)

batting_format.to_csv(
    OUTPUT_DIR / "player_format_batting.csv",
    index=False,
)

print(
    f"Format batting records: {len(batting_format):,}"
)

# ---------------------------------------------------------
# FORMAT-WISE BOWLING
# ---------------------------------------------------------

print("\nBuilding format-wise bowling statistics...")

bowling_format = (
    bowling.groupby(
        [
            "match_type",
            "bowler",
        ],
        dropna=False,
    )
    .agg(
        matches=("match_id", "nunique"),
        innings=("match_id", "size"),
        wickets=("wickets", "sum"),
        runs_conceded=("runs_conceded", "sum"),
        balls=("legal_balls", "sum"),
    )
    .reset_index()
)

bowling_format["economy"] = np.where(
    bowling_format["balls"] > 0,
    bowling_format["runs_conceded"] * 6 /
    bowling_format["balls"],
    0,
)

bowling_format["bowling_average"] = np.where(
    bowling_format["wickets"] > 0,
    bowling_format["runs_conceded"] /
    bowling_format["wickets"],
    0,
)

bowling_format["bowling_strike_rate"] = np.where(
    bowling_format["wickets"] > 0,
    bowling_format["balls"] /
    bowling_format["wickets"],
    0,
)

bowling_format.to_csv(
    OUTPUT_DIR / "player_format_bowling.csv",
    index=False,
)

print(
    f"Format bowling records: {len(bowling_format):,}"
)

# ---------------------------------------------------------
# CAREER BATTING
# ---------------------------------------------------------

print("\nBuilding career batting statistics...")

career_batting = (
    batting.groupby("batter")
    .agg(
        matches=("match_id", "nunique"),
        innings=("match_id", "size"),
        runs=("runs", "sum"),
        balls=("legal_balls", "sum"),
        highest_score=("runs", "max"),
        hundreds=("hundred", "sum"),
        fifties=("fifty", "sum"),
        fours=("fours", "sum"),
        sixes=("sixes", "sum"),
        dismissals=("dismissed", "sum"),
    )
    .reset_index()
)

career_batting["average"] = np.where(
    career_batting["dismissals"] > 0,
    career_batting["runs"] /
    career_batting["dismissals"],
    career_batting["runs"],
)

career_batting["strike_rate"] = np.where(
    career_batting["balls"] > 0,
    career_batting["runs"] * 100 /
    career_batting["balls"],
    0,
)

career_batting.to_csv(
    OUTPUT_DIR / "player_career_batting.csv",
    index=False,
)

# ---------------------------------------------------------
# CAREER BOWLING
# ---------------------------------------------------------

print("\nBuilding career bowling statistics...")

career_bowling = (
    bowling.groupby("bowler")
    .agg(
        matches=("match_id", "nunique"),
        innings=("match_id", "size"),
        wickets=("wickets", "sum"),
        runs_conceded=("runs_conceded", "sum"),
        balls=("legal_balls", "sum"),
    )
    .reset_index()
)

career_bowling["economy"] = np.where(
    career_bowling["balls"] > 0,
    career_bowling["runs_conceded"] * 6 /
    career_bowling["balls"],
    0,
)

career_bowling["bowling_average"] = np.where(
    career_bowling["wickets"] > 0,
    career_bowling["runs_conceded"] /
    career_bowling["wickets"],
    0,
)

career_bowling["bowling_strike_rate"] = np.where(
    career_bowling["wickets"] > 0,
    career_bowling["balls"] /
    career_bowling["wickets"],
    0,
)

career_bowling.to_csv(
    OUTPUT_DIR / "player_career_bowling.csv",
    index=False,
)

# ---------------------------------------------------------
# FINAL SUMMARY
# ---------------------------------------------------------

print("\n" + "=" * 60)
print("STATISTICS AGGREGATION COMPLETE")
print("=" * 60)

print(
    f"Unique batters: {batting['batter'].nunique():,}"
)

print(
    f"Unique bowlers: {bowling['bowler'].nunique():,}"
)

print(
    f"Career batting records: {len(career_batting):,}"
)

print(
    f"Career bowling records: {len(career_bowling):,}"
)

print(
    f"\nOutput directory: {OUTPUT_DIR}"
)
