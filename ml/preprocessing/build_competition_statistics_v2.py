# ============================================================
# ADVANCED CRICKET COMPETITION STATISTICS V2
# ============================================================

import csv
import json
import zipfile
import sys

from collections import Counter
from pathlib import Path
from datetime import datetime


# ============================================================
# CONFIGURATION
# ============================================================

ROOT = Path(
    r"D:\Final_project_cricket_data\statistics\competition"
)

ARCHIVE = Path(
    "ml/data/raw/cricsheet/all_json.zip"
)

MAP_FILE = ROOT / "competition_match_map.json"

IPL_2025 = "indian-premier-league-2025-t20"


# ============================================================
# DISMISSALS CREDITED TO THE BOWLER
# ============================================================

CREDITED_WICKETS = {

    "caught",

    "bowled",

    "lbw",

    "caught and bowled",

    "stumped",

    "hit wicket",

}


# ============================================================
# DISMISSALS NOT COUNTED AS BATTER OUT
# ============================================================

NOT_OUT_EVENTS = {

    "retired hurt",

    "retired not out",

    "absent hurt",

}


# ============================================================
# SAFE DIVISION
# ============================================================

def ratio(numerator, denominator):

    if denominator:

        return round(
            numerator / denominator,
            6
        )

    return None


# ============================================================
# BUILD SINGLE COMPETITION STATISTICS
# ============================================================

def build_competition(event, archive, files):

    people = {}

    audit = Counter()

    match_ids = [

        str(match_id)

        for match_id in event["matchIds"]

    ]

    # --------------------------------------------------------
    # Validate match mapping
    # --------------------------------------------------------

    if not match_ids:

        raise ValueError(

            "No matches found for competition: " +

            event["competitionId"]

        )

    if len(match_ids) != len(set(match_ids)):

        raise ValueError(

            "Duplicate match IDs found: " +

            event["competitionId"]

        )

    # --------------------------------------------------------
    # Process individual matches
    # --------------------------------------------------------

    for match_id in match_ids:

        if match_id not in files:

            raise FileNotFoundError(

                "Missing original match JSON: " +

                match_id

            )

        game = json.loads(

            archive.read(

                files[match_id]

            )

        )

        info = game["info"]

        registry = info.get(

            "registry", {}

        ).get(

            "people", {}

        )

        # ----------------------------------------------------
        # Create or retrieve a player record
        # ----------------------------------------------------

        def player(name, team):

            key = (

                registry.get(name)

                or

                "name:" + name

            )

            record = people.setdefault(

                key,

                {

                    "name": name,

                    "teams": set(),

                    "games": set(),

                    "bat": Counter(),

                    "bowl": Counter(),

                    "counts": Counter(),

                }

            )

            record["teams"].add(team)

            record["games"].add(match_id)

            return record

        # ----------------------------------------------------
        # Register players from the match lineup
        # ----------------------------------------------------

        for team, names in info.get(

            "players", {}

        ).items():

            for name in names:

                player(
                    name,
                    team
                )

        # ----------------------------------------------------
        # Process innings
        # ----------------------------------------------------

        for innings_index, innings in enumerate(

            game["innings"]

        ):

            # Exclude super overs.

            if innings.get("super_over", False):

                continue

            batting_team = innings["team"]

            # Correct bowling team identification.

            bowling_team, = [

                team

                for team in info["teams"]

                if team != batting_team

            ]

            innings_key = (

                match_id,

                innings_index

            )

            # ------------------------------------------------
            # Process overs
            # ------------------------------------------------

            # V2 MISSING OVERS HANDLING

            if "overs" not in innings:

                print(
                    "[REVIEW] Missing overs",
                    "| Competition:",
                    event.get("competitionId", "Unknown"),
                    "| Match:",
                    locals().get("match_id", "Unknown"),
                    "| Team:",
                    innings.get("team", "Unknown"),
                    "| Forfeited:",
                    innings.get("forfeited", False),
                    "| Declared:",
                    innings.get("declared", False),
                    "| Fields:",
                    sorted(innings.keys())
                )

                continue

            overs = innings["overs"]

            if not isinstance(overs, list):

                raise ValueError(
                    "Invalid overs structure in match "
                    + str(locals().get("match_id", "Unknown"))
                )

            if not overs:

                print(
                    "[REVIEW] Empty overs",
                    "| Competition:",
                    event.get("competitionId", "Unknown"),
                    "| Match:",
                    locals().get("match_id", "Unknown"),
                    "| Team:",
                    innings.get("team", "Unknown")
                )

            for over in overs:

                # --------------------------------------------
                # Process every delivery
                # --------------------------------------------

                for delivery in over["deliveries"]:

                    audit["balls"] += 1

                    batter = player(

                        delivery["batter"],

                        batting_team

                    )

                    bowler = player(

                        delivery["bowler"],

                        bowling_team

                    )

                    # Register non-striker innings.

                    if delivery.get("non_striker"):

                        non_striker = player(

                            delivery["non_striker"],

                            batting_team

                        )

                        non_striker["bat"][
                            innings_key
                        ] += 0

                    extras = delivery.get(

                        "extras", {}

                    )

                    runs = delivery["runs"]["batter"]

                    # ========================================
                    # BATTING STATISTICS
                    # ========================================

                    batter["bat"][
                        innings_key
                    ] += runs

                    # Wides do not count as balls faced.

                    if "wides" not in extras:

                        batter["counts"][
                            "balls"
                        ] += 1

                    # Count actual boundaries only.

                    if (

                        not delivery["runs"].get(
                            "non_boundary"
                        )

                        and

                        runs in (4, 6)

                    ):

                        boundary = (

                            "fours"

                            if runs == 4

                            else "sixes"

                        )

                        batter["counts"][
                            boundary
                        ] += 1

                    # ========================================
                    # BOWLING STATISTICS
                    # ========================================

                    bowler["bowl"][
                        innings_key
                    ] += 0

                    # Count only legal deliveries.

                    if (

                        "wides" not in extras

                        and

                        "noballs" not in extras

                    ):

                        bowler["counts"][
                            "ballsBowled"
                        ] += 1

                    # Runs charged to the bowler.
                    # Excludes byes, leg-byes and penalties.

                    bowler["counts"][
                        "runsConceded"
                    ] += (

                        runs

                        + extras.get("wides", 0)

                        + extras.get("noballs", 0)

                    )

                    # ========================================
                    # WICKET PROCESSING
                    # ========================================

                    for wicket in delivery.get(

                        "wickets", []

                    ):

                        kind = (

                            wicket["kind"]

                            .lower()

                            .strip()

                        )

                        audit["events"] += 1

                        # Credit eligible wickets to bowler.

                        if kind in CREDITED_WICKETS:

                            bowler["bowl"][
                                innings_key
                            ] += 1

                        # Count batter dismissals.

                        if kind not in NOT_OUT_EVENTS:

                            dismissed = player(

                                wicket["player_out"],

                                batting_team

                            )

                            dismissed["bat"][
                                innings_key
                            ] += 0

                            dismissed["counts"][
                                "outs"
                            ] += 1

                        # ====================================
                        # FIELDING STATISTICS
                        # ====================================

                        if kind == "caught and bowled":

                            bowler["counts"][
                                "catches"
                            ] += 1

                        elif kind in {

                            "caught",

                            "stumped",

                        }:

                            for fielder in wicket.get(

                                "fielders", []

                            ):

                                if (

                                    fielder.get("name")

                                    and

                                    not fielder.get(
                                        "substitute"
                                    )

                                ):

                                    fielding_player = player(

                                        fielder["name"],

                                        bowling_team

                                    )

                                    field = (

                                        "catches"

                                        if kind == "caught"

                                        else "stumpings"

                                    )

                                    fielding_player["counts"][
                                        field
                                    ] += 1

    # ========================================================
    # CREATE COMBINED PLAYER RECORDS
    # ========================================================

    rows = []

    for player_id, record in people.items():

        counts = record["counts"]

        scores = record["bat"].values()

        wicket_counts = record["bowl"].values()

        total_runs = sum(scores)

        total_wickets = sum(wicket_counts)

        balls_bowled = counts["ballsBowled"]

        runs_conceded = counts["runsConceded"]

        # ----------------------------------------------------
        # Final statistics
        # ----------------------------------------------------

        row = {

            "competitionId":
                event["competitionId"],

            "competitionName":
                event["name"],

            "season":
                event["season"],

            "format":
                event["format"],

            "playerId":
                player_id,

            "player":
                record["name"],

            "team":
                " | ".join(
                    sorted(record["teams"])
                ),

            "matches":
                len(record["games"]),

            # Batting statistics

            "battingInnings":
                len(scores),

            "runs":
                total_runs,

            "balls":
                counts["balls"],

            "outs":
                counts["outs"],

            "highestScore":
                max(scores, default=0),

            "average":
                ratio(

                    total_runs,

                    counts["outs"]

                ),

            "strikeRate":
                ratio(

                    100 * total_runs,

                    counts["balls"]

                ),

            "hundreds":
                sum(

                    score >= 100

                    for score in scores

                ),

            "fifties":
                sum(

                    50 <= score < 100

                    for score in scores

                ),

            "fours":
                counts["fours"],

            "sixes":
                counts["sixes"],

            # Bowling statistics

            "bowlingInnings":
                len(wicket_counts),

            "wickets":
                total_wickets,

            "runsConceded":
                runs_conceded,

            "ballsBowled":
                balls_bowled,

            "economy":
                ratio(

                    6 * runs_conceded,

                    balls_bowled

                ),

            "bowlingAverage":
                ratio(

                    runs_conceded,

                    total_wickets

                ),

            "bowlingStrikeRate":
                ratio(

                    balls_bowled,

                    total_wickets

                ),

            "fiveWickets":
                sum(

                    wickets >= 5

                    for wickets in wicket_counts

                ),

            # Fielding statistics

            "catches":
                counts["catches"],

            "stumpings":
                counts["stumpings"],

        }

        rows.append(row)

    if not rows:

        raise ValueError(

            "Empty competition: " +

            event["competitionId"]

        )

    # ========================================================
    # IPL 2025 AUTOMATIC VALIDATION
    # ========================================================

    if event["competitionId"] == IPL_2025:

        print()
        print("=" * 70)
        print("IPL 2025 AUTOMATIC VALIDATION")
        print("=" * 70)

        actual = (

            len(match_ids),

            audit["balls"],

            audit["events"],

            sum(

                row["wickets"]

                for row in rows

            ),

            sum(

                row["bowlingInnings"] > 0

                for row in rows

            ),

            sum(

                row["wickets"] > 0

                for row in rows

            ),

        )

        expected = (

            74,

            17275,

            871,

            830,

            128,

            109,

        )

        print("Expected:", expected)

        print("Actual  :", actual)

        if actual != expected:

            raise ValueError(

                "IPL 2025 totals differ from "
                "the original raw verification."

            )

        print("PASS: All six IPL totals verified")

        # ----------------------------------------------------
        # Individual player validation
        # ----------------------------------------------------

        checks = [

            (
                "M Prasidh Krishna",
                "wickets",
                25
            ),

            (
                "JR Hazlewood",
                "wickets",
                22
            ),

            (
                "JJ Bumrah",
                "wickets",
                18
            ),

            (
                "MA Starc",
                "wickets",
                14
            ),

            (
                "V Kohli",
                "runs",
                657
            ),

            (
                "RG Sharma",
                "runs",
                418
            ),

            (
                "B Sai Sudharsan",
                "runs",
                759
            ),

            (
                "KL Rahul",
                "runs",
                539
            ),

        ]

        print()
        print("PLAYER VERIFICATION")
        print("-" * 70)

        for name, field, expected_value in checks:

            matching = [

                row

                for row in rows

                if row["player"] == name

            ]

            if len(matching) != 1:

                raise ValueError(

                    f"Unexpected player count: {name}"

                )

            row = matching[0]

            actual_value = row[field]

            if actual_value != expected_value:

                raise ValueError(

                    f"{name}: expected "
                    f"{expected_value}, "
                    f"received {actual_value}"

                )

            print(

                f"[PASS] {name} | "
                f"{field}: {actual_value} | "
                f"{row['team']}"

            )

            if name == "JR Hazlewood":

                if row["team"] != (
                    "Royal Challengers Bengaluru"
                ):

                    raise ValueError(

                        "Hazlewood bowling team "
                        "verification failed."

                    )

        # ----------------------------------------------------
        # Display leading wicket takers
        # ----------------------------------------------------

        print()
        print("=" * 70)
        print("TOP 10 IPL 2025 WICKET TAKERS")
        print("=" * 70)

        top_bowlers = sorted(

            rows,

            key=lambda item: (

                -item["wickets"],

                item["player"]

            )

        )[:10]

        for rank, row in enumerate(

            top_bowlers,

            start=1

        ):

            print(

                f"{rank}. "

                f"{row['player']} | "

                f"Wickets: {row['wickets']} | "

                f"Economy: {row['economy']}"

            )

        # ----------------------------------------------------
        # Display leading run scorers
        # ----------------------------------------------------

        print()
        print("=" * 70)
        print("TOP 10 IPL 2025 RUN SCORERS")
        print("=" * 70)

        top_batters = sorted(

            rows,

            key=lambda item: (

                -item["runs"],

                item["player"]

            )

        )[:10]

        for rank, row in enumerate(

            top_batters,

            start=1

        ):

            print(

                f"{rank}. "

                f"{row['player']} | "

                f"Runs: {row['runs']} | "

                f"Average: {row['average']}"

            )

        print()
        print("IPL 2025 VALIDATION PASSED")
        print("=" * 70)

    return rows


# ============================================================
# MAIN FUNCTION
# ============================================================

def main():

    print("=" * 75)

    print("CRICKET COMPETITION STATISTICS V2")

    print("=" * 75)

    # --------------------------------------------------------
    # Verify input files
    # --------------------------------------------------------

    if not ARCHIVE.exists():

        raise FileNotFoundError(

            f"Cricsheet ZIP not found: {ARCHIVE}"

        )

    if not MAP_FILE.exists():

        raise FileNotFoundError(

            f"Competition map not found: {MAP_FILE}"

        )

    # --------------------------------------------------------
    # Load competition mapping
    # --------------------------------------------------------

    events = json.loads(

        MAP_FILE.read_text(

            encoding="utf-8-sig"

        )

    )

    print("Total competitions:", len(events))

    print("Raw archive:", ARCHIVE)

    print("Competition map:", MAP_FILE)

    # --------------------------------------------------------
    # Select validation competition
    # --------------------------------------------------------

    pilot, = [

        event

        for event in events

        if event["competitionId"] == IPL_2025

    ]

    selected = [pilot]

    # Process every competition only when explicitly requested.

    if sys.argv[1:] == ["--all"]:

        selected += [

            event

            for event in events

            if event is not pilot

        ]

        print("MODE: ALL COMPETITIONS")

    else:

        print("MODE: IPL 2025 VALIDATION ONLY")

    # --------------------------------------------------------
    # Create a separate output directory
    # --------------------------------------------------------

    timestamp = datetime.now().strftime(

        "%Y%m%d_%H%M%S_%f"

    )

    output_directory = ROOT / (

        "candidate_" + timestamp

    )

    output_directory.mkdir(

        parents=True,

        exist_ok=False

    )

    temporary_file = (

        output_directory / "building.tmp"

    )

    total_records = 0

    # --------------------------------------------------------
    # Process original JSON archive
    # --------------------------------------------------------

    with zipfile.ZipFile(

        ARCHIVE

    ) as archive, temporary_file.open(

        "x",

        newline="",

        encoding="utf-8"

    ) as output:

        files = {

            Path(name).stem: name

            for name in archive.namelist()

            if name.lower().endswith(".json")

        }

        print("Total raw JSON matches:", len(files))

        for index, event in enumerate(

            selected,

            start=1

        ):

            rows = build_competition(

                event,

                archive,

                files

            )

            if index == 1:

                writer = csv.DictWriter(

                    output,

                    fieldnames=list(

                        rows[0]

                    )

                )

                writer.writeheader()

            writer.writerows(rows)

            total_records += len(rows)

            if index % 50 == 0:

                print(

                    f"Processed {index}/"
                    f"{len(selected)} competitions | "

                    f"Records: {total_records:,}",

                    flush=True

                )

    # --------------------------------------------------------
    # Rename only after successful processing
    # --------------------------------------------------------

    final_file = (

        output_directory /

        "competition_v2.csv"

    )

    temporary_file.rename(final_file)

    print()
    print("=" * 75)

    print("STATISTICS GENERATION COMPLETED")

    print("=" * 75)

    print(

        "Competitions processed:",

        len(selected)

    )

    print(

        "Combined player records:",

        total_records

    )

    print("Saved file:", final_file)

    print("Original CSV unchanged")

    print("MongoDB unchanged")

    print("Existing ML models unchanged")

    print("=" * 75)


# ============================================================
# APPLICATION ENTRY POINT
# ============================================================

if __name__ == "__main__":

    main()