import csv
import json
import zipfile
from pathlib import Path


# ============================================================
# PATHS
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

ZIP_PATH = (
    PROJECT_ROOT
    / "ml"
    / "data"
    / "raw"
    / "cricsheet"
    / "all_json.zip"
)

OUTPUT_DIR = Path(r"D:\Final_project_cricket_data\processed")

OUTPUT_FILE = OUTPUT_DIR / "deliveries.csv"


# ============================================================
# OUTPUT COLUMNS
# ============================================================

FIELDNAMES = [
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
    "wicket_kind",
    "player_out",
]


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_extra(extras, key):
    """Return a particular extra type, or 0 if unavailable."""
    if not extras:
        return 0

    return extras.get(key, 0)


def get_opposition(teams, batting_team):
    """Return the other team."""
    for team in teams:
        if team != batting_team:
            return team

    return ""


def get_wicket_data(delivery):
    """
    Extract wicket information.

    A delivery can theoretically contain more than one wicket,
    so we store the first wicket in the basic delivery dataset.
    """
    wickets = delivery.get("wickets", [])

    if not wickets:
        return 0, "", ""

    wicket = wickets[0]

    return (
        1,
        wicket.get("kind", ""),
        wicket.get("player_out", ""),
    )


# ============================================================
# MAIN PARSER
# ============================================================

def parse_cricsheet():
    if not ZIP_PATH.exists():
        raise FileNotFoundError(
            f"Cricsheet ZIP file not found:\n{ZIP_PATH}"
        )

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    json_files = []

    with zipfile.ZipFile(ZIP_PATH, "r") as zip_file:
        json_files = [
            name
            for name in zip_file.namelist()
            if name.endswith(".json")
        ]

        print("=" * 60)
        print("CRICSHEET PREPROCESSING")
        print("=" * 60)
        print(f"ZIP file       : {ZIP_PATH}")
        print(f"Match files    : {len(json_files)}")
        print(f"Output file    : {OUTPUT_FILE}")
        print("=" * 60)

        total_matches = 0
        total_innings = 0
        total_deliveries = 0
        total_wickets = 0

        with open(
            OUTPUT_FILE,
            "w",
            newline="",
            encoding="utf-8",
        ) as output_csv:

            writer = csv.DictWriter(
                output_csv,
                fieldnames=FIELDNAMES,
            )

            writer.writeheader()

            for index, file_name in enumerate(json_files, start=1):

                try:
                    match_id = Path(file_name).stem

                    data = json.loads(
                        zip_file.read(file_name)
                    )

                    info = data.get("info", {})

                    match_type = info.get(
                        "match_type",
                        "",
                    )

                    season = info.get(
                        "season",
                        "",
                    )

                    city = info.get(
                        "city",
                        "",
                    )

                    venue = info.get(
                        "venue",
                        "",
                    )

                    gender = info.get(
                        "gender",
                        "",
                    )

                    team_type = info.get(
                        "team_type",
                        "",
                    )

                    teams = info.get(
                        "teams",
                        [],
                    )

                    innings_list = data.get(
                        "innings",
                        [],
                    )

                    total_matches += 1

                    for innings_number, innings in enumerate(
                        innings_list,
                        start=1,
                    ):

                        total_innings += 1

                        batting_team = innings.get(
                            "team",
                            "",
                        )

                        opposition = get_opposition(
                            teams,
                            batting_team,
                        )

                        overs = innings.get(
                            "overs",
                            [],
                        )

                        for over in overs:

                            over_number = over.get(
                                "over",
                                0,
                            )

                            deliveries = over.get(
                                "deliveries",
                                [],
                            )

                            for delivery_index, delivery in enumerate(
                                deliveries,
                                start=1,
                            ):

                                total_deliveries += 1

                                actual_delivery = delivery.get(
                                    "actual_delivery",
                                    "",
                                )

                                batter = delivery.get(
                                    "batter",
                                    "",
                                )

                                bowler = delivery.get(
                                    "bowler",
                                    "",
                                )

                                non_striker = delivery.get(
                                    "non_striker",
                                    "",
                                )

                                runs = delivery.get(
                                    "runs",
                                    {},
                                )

                                batter_runs = runs.get(
                                    "batter",
                                    0,
                                )

                                extra_runs = runs.get(
                                    "extras",
                                    0,
                                )

                                total_runs = runs.get(
                                    "total",
                                    0,
                                )

                                extras = delivery.get(
                                    "extras",
                                    {},
                                )

                                (
                                    wicket,
                                    wicket_kind,
                                    player_out,
                                ) = get_wicket_data(
                                    delivery
                                )

                                if wicket:
                                    total_wickets += 1

                                writer.writerow(
                                    {
                                        "match_id": match_id,
                                        "match_type": match_type,
                                        "season": season,
                                        "city": city,
                                        "venue": venue,
                                        "gender": gender,
                                        "team_type": team_type,
                                        "team": batting_team,
                                        "opposition": opposition,
                                        "innings_number": innings_number,
                                        "over_number": over_number,
                                        "delivery_number": delivery_index,
                                        "actual_delivery": actual_delivery,
                                        "batter": batter,
                                        "bowler": bowler,
                                        "non_striker": non_striker,
                                        "batter_runs": batter_runs,
                                        "extra_runs": extra_runs,
                                        "total_runs": total_runs,
                                        "extra_wides": get_extra(
                                            extras,
                                            "wides",
                                        ),
                                        "extra_noballs": get_extra(
                                            extras,
                                            "noballs",
                                        ),
                                        "extra_byes": get_extra(
                                            extras,
                                            "byes",
                                        ),
                                        "extra_legbyes": get_extra(
                                            extras,
                                            "legbyes",
                                        ),
                                        "extra_penalty": get_extra(
                                            extras,
                                            "penalty",
                                        ),
                                        "wicket": wicket,
                                        "wicket_kind": wicket_kind,
                                        "player_out": player_out,
                                    }
                                )

                    # Progress every 500 matches
                    if index % 500 == 0:
                        print(
                            f"Processed {index}/{len(json_files)} "
                            f"matches | "
                            f"Deliveries: {total_deliveries:,}"
                        )

                except Exception as error:
                    print(
                        f"ERROR processing {file_name}: "
                        f"{error}"
                    )

    print("\n" + "=" * 60)
    print("PREPROCESSING COMPLETE")
    print("=" * 60)
    print(f"Matches processed     : {total_matches:,}")
    print(f"Innings processed     : {total_innings:,}")
    print(f"Deliveries processed  : {total_deliveries:,}")
    print(f"Wickets found         : {total_wickets:,}")
    print(f"Output                : {OUTPUT_FILE}")
    print("=" * 60)


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":
    parse_cricsheet()