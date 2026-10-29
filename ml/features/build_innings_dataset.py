from pathlib import Path
import pandas as pd


INPUT_FILE = Path(
    r"D:\Final_project_cricket_data\features\delivery_features.csv"
)

OUTPUT_DIR = Path(
    r"D:\Final_project_cricket_data\features"
)

OUTPUT_FILE = OUTPUT_DIR / "innings_score_dataset.csv"

CHUNK_SIZE = 200_000


USECOLS = [
    "match_id",
    "match_type",
    "season",
    "team",
    "opposition",
    "innings_number",
    "over_number",
    "delivery_number",
    "batter",
    "bowler",
    "runs_so_far",
    "wickets_lost",
    "balls_bowled",
    "current_run_rate",
    "recent_runs",
    "recent_wickets",
]


def main():

    print("=" * 60)
    print("BUILDING INNINGS SCORE DATASET")
    print("=" * 60)

    print(f"Input : {INPUT_FILE}")
    print(f"Output: {OUTPUT_FILE}")
    print()

    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Feature file not found:\n{INPUT_FILE}"
        )

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    if OUTPUT_FILE.exists():
        OUTPUT_FILE.unlink()

    # --------------------------------------------------------
    # First pass
    # Find final score for every innings
    # --------------------------------------------------------

    print("PASS 1: Calculating final innings scores...")

    final_scores = {}

    reader = pd.read_csv(
        INPUT_FILE,
        usecols=[
            "match_id",
            "innings_number",
            "total_runs",
        ],
        chunksize=CHUNK_SIZE,
        low_memory=False,
    )

    for chunk in reader:

        chunk["innings_number"] = pd.to_numeric(
            chunk["innings_number"],
            errors="coerce"
        ).fillna(0).astype(int)

        chunk["total_runs"] = pd.to_numeric(
            chunk["total_runs"],
            errors="coerce"
        ).fillna(0)

        grouped = chunk.groupby(
            ["match_id", "innings_number"]
        )["total_runs"].sum()

        for key, value in grouped.items():

            final_scores[key] = (
                final_scores.get(key, 0)
                + float(value)
            )

    print(
        f"Final innings scores found: "
        f"{len(final_scores):,}"
    )

    # --------------------------------------------------------
    # Second pass
    # Create prediction examples
    # --------------------------------------------------------

    print()
    print("PASS 2: Creating prediction examples...")

    reader = pd.read_csv(
        INPUT_FILE,
        usecols=USECOLS,
        chunksize=CHUNK_SIZE,
        low_memory=False,
    )

    total_rows = 0
    selected_rows = 0
    chunk_number = 0

    first_chunk = True

    for chunk in reader:

        chunk_number += 1

        chunk["innings_number"] = pd.to_numeric(
            chunk["innings_number"],
            errors="coerce"
        ).fillna(0).astype(int)

        chunk["over_number"] = pd.to_numeric(
            chunk["over_number"],
            errors="coerce"
        ).fillna(0)

        chunk["balls_bowled"] = pd.to_numeric(
            chunk["balls_bowled"],
            errors="coerce"
        ).fillna(0)

        chunk["runs_so_far"] = pd.to_numeric(
            chunk["runs_so_far"],
            errors="coerce"
        ).fillna(0)

        chunk["wickets_lost"] = pd.to_numeric(
            chunk["wickets_lost"],
            errors="coerce"
        ).fillna(0)

        # ----------------------------------------------------
        # Attach final score
        # ----------------------------------------------------

        chunk["final_innings_score"] = [
            final_scores.get(
                (match_id, innings_number),
                0
            )
            for match_id, innings_number
            in zip(
                chunk["match_id"],
                chunk["innings_number"]
            )
        ]

        # ----------------------------------------------------
        # Remove invalid/empty innings
        # ----------------------------------------------------

        chunk = chunk[
            chunk["final_innings_score"] > 0
        ].copy()

        # ----------------------------------------------------
        # Keep useful prediction points
        #
        # This prevents millions of almost-identical
        # training rows from one innings.
        # ----------------------------------------------------

        chunk = chunk[
            (
                chunk["balls_bowled"] > 0
            )
            &
            (
                chunk["balls_bowled"] % 6 == 0
            )
        ].copy()

        # ----------------------------------------------------
        # Don't predict an innings after it has effectively
        # finished.
        # ----------------------------------------------------

        chunk = chunk[
            chunk["runs_so_far"]
            < chunk["final_innings_score"]
        ].copy()

        if len(chunk) == 0:
            continue

        # ----------------------------------------------------
        # Select final columns
        # ----------------------------------------------------

        output_columns = [
            "match_id",
            "match_type",
            "season",
            "team",
            "opposition",
            "innings_number",
            "over_number",
            "balls_bowled",
            "runs_so_far",
            "wickets_lost",
            "current_run_rate",
            "recent_runs",
            "recent_wickets",
            "final_innings_score",
        ]

        chunk = chunk[output_columns]

        # ----------------------------------------------------
        # Write
        # ----------------------------------------------------

        chunk.to_csv(
            OUTPUT_FILE,
            mode="w" if first_chunk else "a",
            header=first_chunk,
            index=False,
        )

        first_chunk = False

        selected_rows += len(chunk)
        total_rows += len(chunk)

        print(
            f"Processed chunks: {chunk_number:>3} | "
            f"Training rows: {total_rows:,}"
        )

    print()
    print("=" * 60)
    print("INNINGS DATASET COMPLETE")
    print("=" * 60)

    print(
        f"Final innings : {len(final_scores):,}"
    )

    print(
        f"Training rows : {selected_rows:,}"
    )

    print(
        f"Output        : {OUTPUT_FILE}"
    )

    print("=" * 60)


if __name__ == "__main__":
    main()