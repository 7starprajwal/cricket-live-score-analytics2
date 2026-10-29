from pathlib import Path
from collections import defaultdict
import json
import pandas as pd

INPUT = Path(r"D:\Final_project_cricket_data\processed\deliveries.csv")
MAP_FILE = Path(
    r"D:\Final_project_cricket_data\statistics\competition\competition_match_map.json"
)
OUTPUT_DIR = Path(
    r"D:\Final_project_cricket_data\statistics\competition"
)
OUTPUT = OUTPUT_DIR / "competition_player_statistics_real.csv"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

CHUNK_SIZE = 250_000

print("=" * 70)
print("REAL COMPETITION PLAYER STATISTICS")
print("=" * 70)

# ------------------------------------------------------------
# Load competition -> match mapping
# ------------------------------------------------------------

print("\nLoading competition match mapping...")

with open(MAP_FILE, "r", encoding="utf-8") as file:
    competitions = json.load(file)

match_to_competitions = defaultdict(list)

for competition in competitions:
    competition_id = competition["competitionId"]

    for match_id in competition.get("matchIds", []):
        match_to_competitions[str(match_id)].append(
            competition
        )

print(f"Competitions: {len(competitions):,}")
print(f"Mapped matches: {len(match_to_competitions):,}")

# ------------------------------------------------------------
# Aggregation structures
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

# ------------------------------------------------------------
# Process CSV
# ------------------------------------------------------------

print("\nReading deliveries in chunks...")

reader = pd.read_csv(
    INPUT,
    chunksize=CHUNK_SIZE,
    low_memory=False,
)

total_rows = 0
matched_rows = 0
chunk_number = 0

for df in reader:

    chunk_number += 1
    total_rows += len(df)

    print(
        f"Processing chunk {chunk_number} | "
        f"rows processed: {total_rows:,}"
    )

    df["match_id"] = df["match_id"].astype(str)

    # Only retain matches that belong to a real competition.
    df = df[
        df["match_id"].isin(match_to_competitions)
    ].copy()

    if df.empty:
        continue

    matched_rows += len(df)

    df["season"] = df["season"].astype(str)
    df["match_type"] = (
        df["match_type"]
        .astype(str)
        .str.lower()
    )

    df["team"] = df["team"].fillna("").astype(str)
    df["batter"] = df["batter"].fillna("").astype(str)
    df["bowler"] = df["bowler"].fillna("").astype(str)

    df["wicket"] = (
        df["wicket"]
        .fillna("")
        .astype(str)
        .str.lower()
    )

    df["wicket_kind"] = (
        df["wicket_kind"]
        .fillna("")
        .astype(str)
        .str.lower()
    )

    numeric_columns = [
        "innings_number",
        "batter_runs",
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
    # Process each delivery
    # --------------------------------------------------------

    for row in df.itertuples(index=False):

        competitions_for_match = match_to_competitions.get(
            row.match_id,
            []
        )

        for competition in competitions_for_match:

            competition_id = competition["competitionId"]

            competition_key = (
                competition_id,
                competition["name"],
                competition.get("season", ""),
                competition.get("format", "unknown"),
            )

            # ------------------------------------------------
            # Batting
            # ------------------------------------------------

            if row.batter:

                batting_key = (
                    competition_key,
                    row.batter,
                    row.team,
                )

                batting[batting_key]["matches"].add(
                    row.match_id
                )

                batting[batting_key]["innings"].add(
                    (
                        row.match_id,
                        row.innings_number,
                    )
                )

                batting[batting_key]["runs"] += float(
                    row.batter_runs
                )

                if row.extra_wides == 0:
                    batting[batting_key]["balls"] += 1

                if row.batter_runs == 4:
                    batting[batting_key]["fours"] += 1

                if row.batter_runs == 6:
                    batting[batting_key]["sixes"] += 1

                innings_key = (
                    competition_key,
                    row.match_id,
                    row.innings_number,
                    row.batter,
                )

                innings_scores[innings_key] += float(
                    row.batter_runs
                )

            # ------------------------------------------------
            # Bowling
            # ------------------------------------------------

            if row.bowler:

                bowling_key = (
                    competition_key,
                    row.bowler,
                    row.team,
                )

                bowling[bowling_key]["matches"].add(
                    row.match_id
                )

                bowling[bowling_key]["innings"].add(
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

                bowling[bowling_key]["runs_conceded"] += max(
                    0,
                    float(conceded)
                )

                if (
                    row.extra_wides == 0
                    and row.extra_noballs == 0
                ):
                    bowling[bowling_key]["balls_bowled"] += 1

                if (
                    row.wicket == "yes"
                    and row.wicket_kind in {
                        "bowled",
                        "caught",
                        "caught and bowled",
                        "lbw",
                        "stumped",
                        "hit wicket",
                    }
                ):
                    bowling[bowling_key]["wickets"] += 1


print("\nCreating final competition statistics...")

# ------------------------------------------------------------
# Build innings score lookup
# ------------------------------------------------------------

player_innings = defaultdict(list)

for key, score in innings_scores.items():

    competition_key = key[0]
    batter = key[3]

    player_innings[
        (competition_key, batter)
    ].append(score)

records = []

# ------------------------------------------------------------
# Batting records
# ------------------------------------------------------------

for key, stats in batting.items():

    competition_key, player, team = key

    competition_id = competition_key[0]
    competition_name = competition_key[1]
    season = competition_key[2]
    format_name = competition_key[3]

    scores = player_innings.get(
        (competition_key, player),
        [],
    )

    highest_score = (
        max(scores)
        if scores
        else 0
    )

    hundreds = sum(
        1
        for score in scores
        if score >= 100
    )

    fifties = sum(
        1
        for score in scores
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
        "competitionId": competition_id,
        "competitionName": competition_name,
        "season": season,
        "format": format_name,
        "player": player,
        "team": team,
        "playerRole": "batting",
        "matches": len(stats["matches"]),
        "innings": innings,
        "runs": runs,
        "balls": balls,
        "highestScore": highest_score,
        "average": average,
        "strikeRate": strike_rate,
        "hundreds": hundreds,
        "fifties": fifties,
        "fours": stats["fours"],
        "sixes": stats["sixes"],
        "wickets": 0,
        "runsConceded": 0,
        "ballsBowled": 0,
        "economy": 0,
        "bowlingAverage": 0,
        "bowlingStrikeRate": 0,
    })

# ------------------------------------------------------------
# Bowling records
# ------------------------------------------------------------

for key, stats in bowling.items():

    competition_key, player, team = key

    competition_id = competition_key[0]
    competition_name = competition_key[1]
    season = competition_key[2]
    format_name = competition_key[3]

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
        "competitionId": competition_id,
        "competitionName": competition_name,
        "season": season,
        "format": format_name,
        "player": player,
        "team": team,
        "playerRole": "bowling",
        "matches": len(stats["matches"]),
        "innings": len(stats["innings"]),
        "runs": 0,
        "balls": 0,
        "highestScore": 0,
        "average": 0,
        "strikeRate": 0,
        "hundreds": 0,
        "fifties": 0,
        "fours": 0,
        "sixes": 0,
        "wickets": wickets,
        "runsConceded": runs_conceded,
        "ballsBowled": balls_bowled,
        "economy": economy,
        "bowlingAverage": bowling_average,
        "bowlingStrikeRate": bowling_strike_rate,
    })

# ------------------------------------------------------------
# Save
# ------------------------------------------------------------

result = pd.DataFrame(records)

result.to_csv(
    OUTPUT,
    index=False,
)

print("\n" + "=" * 70)
print("REAL COMPETITION STATISTICS COMPLETE")
print("=" * 70)

print(f"Rows processed: {total_rows:,}")
print(f"Competition delivery rows: {matched_rows:,}")
print(f"Statistics records: {len(result):,}")
print(f"Unique players: {result['player'].nunique():,}")
print(
    f"Unique competitions: "
    f"{result['competitionId'].nunique():,}"
)
print(f"Output: {OUTPUT}")

print("\nPlayer roles:")
print(result["playerRole"].value_counts())

print("=" * 70)
