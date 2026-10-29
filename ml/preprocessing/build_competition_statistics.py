from pathlib import Path
from collections import defaultdict
import pandas as pd

INPUT = Path(r"D:\Final_project_cricket_data\processed\deliveries.csv")
OUTPUT_DIR = Path(r"D:\Final_project_cricket_data\statistics\competition")
OUTPUT = OUTPUT_DIR / "competition_player_statistics.csv"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

CHUNK_SIZE = 250_000

print("=" * 70)
print("CRICSHEET COMPETITION PLAYER STATISTICS")
print("=" * 70)

required = [
    "match_id",
    "match_type",
    "season",
    "team",
    "opposition",
    "innings_number",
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
    "player_out",
]

# ------------------------------------------------------------
# Temporary aggregation dictionaries
# ------------------------------------------------------------

batting = defaultdict(lambda: {
    "matches": set(),
    "innings": set(),
    "runs": 0,
    "balls": 0,
    "fours": 0,
    "sixes": 0,
})

bowling = defaultdict(lambda: {
    "matches": set(),
    "innings": set(),
    "runs_conceded": 0,
    "balls_bowled": 0,
    "wickets": 0,
})

innings_scores = defaultdict(int)

print("\nReading deliveries in chunks...")

reader = pd.read_csv(
    INPUT,
    chunksize=CHUNK_SIZE,
    low_memory=False,
)

total_rows = 0
chunk_number = 0

for df in reader:
    chunk_number += 1
    total_rows += len(df)

    print(
        f"Processing chunk {chunk_number} | "
        f"rows processed: {total_rows:,}"
    )

    missing = [column for column in required if column not in df.columns]

    if missing:
        raise ValueError(f"Missing required columns: {missing}")

    # Normalize
    df["match_id"] = df["match_id"].astype(str)
    df["season"] = df["season"].astype(str)
    df["match_type"] = (
        df["match_type"]
        .astype(str)
        .str.lower()
    )

    df["team"] = df["team"].fillna("").astype(str)
    df["batter"] = df["batter"].fillna("").astype(str)
    df["bowler"] = df["bowler"].fillna("").astype(str)
    df["wicket"] = df["wicket"].fillna("").astype(str)
    df["wicket_kind"] = (
        df["wicket_kind"]
        .fillna("")
        .astype(str)
        .str.lower()
    )

    numeric_columns = [
        "innings_number",
        "batter_runs",
        "extra_runs",
        "total_runs",
        "extra_wides",
        "extra_noballs",
        "extra_byes",
        "extra_legbyes",
        "extra_penalty",
    ]

    for column in numeric_columns:
        df[column] = pd.to_numeric(
            df[column],
            errors="coerce"
        ).fillna(0)

    # --------------------------------------------------------
    # Competition key
    # --------------------------------------------------------

    df["competition_key"] = (
        df["match_type"]
        + "_"
        + df["season"]
    )

    # --------------------------------------------------------
    # Batting
    # --------------------------------------------------------

    batter_rows = df[df["batter"] != ""]

    for row in batter_rows.itertuples(index=False):

        key = (
            row.competition_key,
            row.batter,
            row.team,
        )

        batting[key]["matches"].add(row.match_id)

        batting[key]["innings"].add(
            (
                row.match_id,
                row.innings_number,
                row.batter,
            )
        )

        batting[key]["runs"] += float(row.batter_runs)

        # Wides do not count as balls faced.
        if row.extra_wides == 0:
            batting[key]["balls"] += 1

        if row.batter_runs == 4:
            batting[key]["fours"] += 1

        if row.batter_runs == 6:
            batting[key]["sixes"] += 1

        innings_key = (
            row.competition_key,
            row.match_id,
            row.innings_number,
            row.batter,
        )

        innings_scores[innings_key] += float(row.batter_runs)

    # --------------------------------------------------------
    # Bowling
    # --------------------------------------------------------

    bowler_rows = df[df["bowler"] != ""]

    for row in bowler_rows.itertuples(index=False):

        key = (
            row.competition_key,
            row.bowler,
            row.team,
        )

        bowling[key]["matches"].add(row.match_id)

        bowling[key]["innings"].add(
            (
                row.match_id,
                row.innings_number,
            )
        )

        conceded = (
            row.total_runs
            - row.extra_byes
            - row.extra_legbyes
            - row.extra_penalty
        )

        bowling[key]["runs_conceded"] += max(
            0,
            float(conceded)
        )

        if (
            row.extra_wides == 0
            and row.extra_noballs == 0
        ):
            bowling[key]["balls_bowled"] += 1

        if (
            row.wicket.lower() == "yes"
            and row.wicket_kind in {
                "bowled",
                "caught",
                "caught and bowled",
                "lbw",
                "stumped",
                "hit wicket",
            }
        ):
            bowling[key]["wickets"] += 1


print("\nCreating final statistics...")

# ------------------------------------------------------------
# Highest score / 50s / 100s
# ------------------------------------------------------------

player_innings = defaultdict(list)

for key, score in innings_scores.items():

    competition_key = key[0]
    batter = key[3]

    player_innings[
        (competition_key, batter)
    ].append(score)

# ------------------------------------------------------------
# Final records
# ------------------------------------------------------------

records = []

for key, stats in batting.items():

    competition_key, player, team = key

    match_type, season = competition_key.split(
        "_",
        1
    )

    scores = player_innings.get(
        (competition_key, player),
        [],
    )

    highest_score = max(scores) if scores else 0

    hundreds = sum(
        1 for score in scores
        if score >= 100
    )

    fifties = sum(
        1 for score in scores
        if 50 <= score < 100
    )

    runs = stats["runs"]
    balls = stats["balls"]
    innings = len(stats["innings"])

    average = (
        runs / innings
        if innings > 0
        else 0
    )

    strike_rate = (
        (runs / balls) * 100
        if balls > 0
        else 0
    )

    records.append({
        "competition_key": competition_key,
        "match_type": match_type,
        "season": season,
        "player": player,
        "team": team,
        "player_role": "batting",
        "matches": len(stats["matches"]),
        "innings": innings,
        "runs": runs,
        "balls": balls,
        "highest_score": highest_score,
        "average": average,
        "strike_rate": strike_rate,
        "hundreds": hundreds,
        "fifties": fifties,
        "fours": stats["fours"],
        "sixes": stats["sixes"],
        "wickets": 0,
        "runs_conceded": 0,
        "balls_bowled": 0,
        "economy": 0,
        "bowling_average": 0,
        "bowling_strike_rate": 0,
    })


for key, stats in bowling.items():

    competition_key, player, team = key

    match_type, season = competition_key.split(
        "_",
        1
    )

    runs_conceded = stats["runs_conceded"]
    balls_bowled = stats["balls_bowled"]
    wickets = stats["wickets"]

    economy = (
        (runs_conceded / balls_bowled) * 6
        if balls_bowled > 0
        else 0
    )

    bowling_average = (
        runs_conceded / wickets
        if wickets > 0
        else 0
    )

    bowling_strike_rate = (
        balls_bowled / wickets
        if wickets > 0
        else 0
    )

    records.append({
        "competition_key": competition_key,
        "match_type": match_type,
        "season": season,
        "player": player,
        "team": team,
        "player_role": "bowling",
        "matches": len(stats["matches"]),
        "innings": len(stats["innings"]),
        "runs": 0,
        "balls": 0,
        "highest_score": 0,
        "average": 0,
        "strike_rate": 0,
        "hundreds": 0,
        "fifties": 0,
        "fours": 0,
        "sixes": 0,
        "wickets": wickets,
        "runs_conceded": runs_conceded,
        "balls_bowled": balls_bowled,
        "economy": economy,
        "bowling_average": bowling_average,
        "bowling_strike_rate": bowling_strike_rate,
    })


result = pd.DataFrame(records)

result.to_csv(
    OUTPUT,
    index=False,
)

print("\n" + "=" * 70)
print("COMPETITION STATISTICS COMPLETE")
print("=" * 70)

print(f"Rows processed: {total_rows:,}")
print(f"Statistics records: {len(result):,}")
print(f"Unique players: {result['player'].nunique():,}")
print(
    f"Competition keys: "
    f"{result['competition_key'].nunique():,}"
)
print(f"Output: {OUTPUT}")

print("\nPlayer roles:")
print(result["player_role"].value_counts())

print("=" * 70)
