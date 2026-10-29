from pathlib import Path
import pandas as pd


# ============================================================
# PATHS
# ============================================================

INPUT_FILE = Path(
    r"D:\Final_project_cricket_data\processed\deliveries.csv"
)

OUTPUT_DIR = Path(
    r"D:\Final_project_cricket_data\features"
)

OUTPUT_FILE = OUTPUT_DIR / "delivery_features.csv"

CHUNK_SIZE = 200_000


# ============================================================
# COLUMNS
# ============================================================

USECOLS = [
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
    "player_out",
]


# ============================================================
# MAIN FEATURE BUILDER
# ============================================================

def main():

    print("=" * 60)
    print("STATEFUL CRICKET FEATURE ENGINEERING")
    print("=" * 60)

    print(f"Input : {INPUT_FILE}")
    print(f"Output: {OUTPUT_FILE}")
    print()

    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Input file not found:\n{INPUT_FILE}"
        )

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    if OUTPUT_FILE.exists():
        OUTPUT_FILE.unlink()

    # --------------------------------------------------------
    # Persistent state
    # --------------------------------------------------------

    innings_runs = {}
    innings_wickets = {}
    innings_balls = {}

    batter_runs = {}
    batter_balls = {}

    recent_runs = {}
    recent_wickets = {}

    # --------------------------------------------------------
    # Reader
    # --------------------------------------------------------

    reader = pd.read_csv(
        INPUT_FILE,
        usecols=USECOLS,
        chunksize=CHUNK_SIZE,
        low_memory=False,
    )

    total_rows = 0
    chunk_number = 0
    first_chunk = True

    for df in reader:

        chunk_number += 1

        # ----------------------------------------------------
        # Numeric conversion
        # ----------------------------------------------------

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

            df[column] = pd.to_numeric(
                df[column],
                errors="coerce"
            ).fillna(0)

        # ----------------------------------------------------
        # Feature containers
        # ----------------------------------------------------

        runs_so_far = []
        wickets_lost = []
        balls_bowled = []

        batter_runs_so_far = []
        batter_balls_faced = []

        current_run_rate = []
        batter_strike_rate = []

        recent_runs_values = []
        recent_wickets_values = []

        # ----------------------------------------------------
        # Process delivery by delivery
        # ----------------------------------------------------

        for row in df.itertuples(index=False):

            match_id = str(row.match_id)
            innings_number = int(row.innings_number)

            innings_key = (
                match_id,
                innings_number
            )

            batter_key = (
                match_id,
                innings_number,
                row.batter
            )

            # ----------------------------------------------
            # Initialize innings state
            # ----------------------------------------------

            if innings_key not in innings_runs:

                innings_runs[innings_key] = 0
                innings_wickets[innings_key] = 0
                innings_balls[innings_key] = 0

                recent_runs[innings_key] = []
                recent_wickets[innings_key] = []

            # ----------------------------------------------
            # Current state BEFORE this delivery
            # ----------------------------------------------

            current_runs = innings_runs[innings_key]
            current_wickets = innings_wickets[innings_key]
            current_balls = innings_balls[innings_key]

            runs_so_far.append(current_runs)
            wickets_lost.append(current_wickets)
            balls_bowled.append(current_balls)

            # ----------------------------------------------
            # Batter state BEFORE this delivery
            # ----------------------------------------------

            if batter_key not in batter_runs:

                batter_runs[batter_key] = 0
                batter_balls[batter_key] = 0

            current_batter_runs = batter_runs[batter_key]
            current_batter_balls = batter_balls[batter_key]

            batter_runs_so_far.append(
                current_batter_runs
            )

            batter_balls_faced.append(
                current_batter_balls
            )

            # ----------------------------------------------
            # Current run rate
            # ----------------------------------------------

            if current_balls > 0:

                run_rate = (
                    current_runs
                    / current_balls
                    * 6
                )

            else:

                run_rate = 0.0

            current_run_rate.append(run_rate)

            # ----------------------------------------------
            # Batter strike rate
            # ----------------------------------------------

            if current_batter_balls > 0:

                strike_rate = (
                    current_batter_runs
                    / current_batter_balls
                    * 100
                )

            else:

                strike_rate = 0.0

            batter_strike_rate.append(
                strike_rate
            )

            # ----------------------------------------------
            # Recent 12 deliveries BEFORE current delivery
            # ----------------------------------------------

            run_history = recent_runs[innings_key]
            wicket_history = recent_wickets[innings_key]

            recent_runs_values.append(
                sum(run_history[-12:])
            )

            recent_wickets_values.append(
                sum(wicket_history[-12:])
            )

            # ----------------------------------------------
            # Determine LEGAL ball
            #
            # Wide  -> illegal
            # No-ball -> illegal
            # Everything else -> legal
            # ----------------------------------------------

            is_legal_ball = (
                row.extra_wides == 0
                and row.extra_noballs == 0
            )

            # ----------------------------------------------
            # Update innings state AFTER delivery
            # ----------------------------------------------

            innings_runs[innings_key] += int(
                row.total_runs
            )

            innings_wickets[innings_key] += int(
                row.wicket
            )

            if is_legal_ball:

                innings_balls[innings_key] += 1

            # ----------------------------------------------
            # Update batter state
            #
            # IMPORTANT:
            # Batter balls faced must use the SAME legal-ball
            # definition as innings_balls.
            # ----------------------------------------------

            batter_runs[batter_key] += int(
                row.batter_runs
            )

            if is_legal_ball:

                batter_balls[batter_key] += 1

            # ----------------------------------------------
            # Update recent history
            # ----------------------------------------------

            run_history.append(
                int(row.total_runs)
            )

            wicket_history.append(
                int(row.wicket)
            )

            # Keep memory small

            if len(run_history) > 12:

                del run_history[:-12]

            if len(wicket_history) > 12:

                del wicket_history[:-12]

        # ----------------------------------------------------
        # Add calculated features
        # ----------------------------------------------------

        df["legal_ball"] = (
            (
                (df["extra_wides"] == 0)
                &
                (df["extra_noballs"] == 0)
            )
            .astype("int8")
        )

        df["runs_so_far"] = runs_so_far

        df["wickets_lost"] = wickets_lost

        df["balls_bowled"] = balls_bowled

        df["current_run_rate"] = current_run_rate

        df["batter_runs_so_far"] = (
            batter_runs_so_far
        )

        df["batter_balls_faced"] = (
            batter_balls_faced
        )

        df["batter_strike_rate"] = (
            batter_strike_rate
        )

        df["recent_runs"] = (
            recent_runs_values
        )

        df["recent_wickets"] = (
            recent_wickets_values
        )

        # ----------------------------------------------------
        # Write chunk
        # ----------------------------------------------------

        df.to_csv(
            OUTPUT_FILE,
            mode="w" if first_chunk else "a",
            header=first_chunk,
            index=False,
        )

        first_chunk = False

        total_rows += len(df)

        print(
            f"Processed chunks: {chunk_number:>3} | "
            f"Rows: {total_rows:,}"
        )

    print()

    print("=" * 60)
    print("STATEFUL FEATURE ENGINEERING COMPLETE")
    print("=" * 60)

    print(f"Chunks processed : {chunk_number}")
    print(f"Rows generated   : {total_rows:,}")
    print(f"Output file      : {OUTPUT_FILE}")

    print("=" * 60)


if __name__ == "__main__":
    main()