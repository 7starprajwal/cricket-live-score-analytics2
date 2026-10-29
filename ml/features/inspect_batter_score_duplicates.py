import os
import pandas as pd

DATA_PATH = r"D:\Final_project_cricket_data\features\batter_score_dataset.csv"

DUPLICATE_KEY = [
    "match_id",
    "innings_number",
    "batter",
    "batter_balls_faced",
]


def main():

    print("=" * 75)
    print("INSPECTING BATTER SCORE DUPLICATE PREDICTION POINTS")
    print("=" * 75)

    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(DATA_PATH)

    print("\nLoading dataset...")

    df = pd.read_csv(
        DATA_PATH,
        low_memory=False
    )

    print(f"Rows loaded: {len(df):,}")

    # ---------------------------------------------------------------
    # FIND DUPLICATES
    # ---------------------------------------------------------------

    print("\nFinding duplicate prediction points...")

    duplicate_mask = df.duplicated(
        subset=DUPLICATE_KEY,
        keep=False
    )

    duplicates = df[duplicate_mask].copy()

    print(
        f"Duplicate rows involved: "
        f"{len(duplicates):,}"
    )

    duplicate_groups = (
        duplicates
        .groupby(DUPLICATE_KEY, dropna=False)
        .size()
        .reset_index(name="duplicate_count")
    )

    print(
        f"Duplicate groups: "
        f"{len(duplicate_groups):,}"
    )

    # ---------------------------------------------------------------
    # DISTRIBUTION OF DUPLICATE GROUP SIZE
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("DUPLICATE GROUP SIZE DISTRIBUTION")
    print("=" * 75)

    print(
        duplicate_groups["duplicate_count"]
        .value_counts()
        .sort_index()
        .to_string()
    )

    # ---------------------------------------------------------------
    # SHOW EXAMPLES
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("EXAMPLE DUPLICATE GROUPS")
    print("=" * 75)

    example_groups = (
        duplicate_groups
        .sort_values("duplicate_count", ascending=False)
        .head(10)
    )

    for index, group in example_groups.iterrows():

        mask = (
            (duplicates["match_id"].astype(str)
             == str(group["match_id"]))
            & (
                duplicates["innings_number"]
                == group["innings_number"]
            )
            & (
                duplicates["batter"].astype(str)
                == str(group["batter"])
            )
            & (
                duplicates["batter_balls_faced"]
                == group["batter_balls_faced"]
            )
        )

        sample = duplicates[mask]

        print("\n" + "-" * 75)

        print(
            f"Match ID       : {group['match_id']}"
        )

        print(
            f"Innings        : {group['innings_number']}"
        )

        print(
            f"Batter         : {group['batter']}"
        )

        print(
            f"Balls faced    : {group['batter_balls_faced']}"
        )

        print(
            f"Duplicate rows : {group['duplicate_count']}"
        )

        columns_to_show = [
            "match_id",
            "match_type",
            "season",
            "team",
            "opposition",
            "innings_number",
            "over_number",
            "delivery_number",
            "actual_delivery",
            "batter",
            "bowler",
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

        columns_to_show = [
            c for c in columns_to_show
            if c in sample.columns
        ]

        print(
            sample[columns_to_show]
            .to_string(index=False)
        )

    # ---------------------------------------------------------------
    # ARE DUPLICATES CAUSED BY SAME DELIVERY?
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("CHECKING DELIVERY IDENTIFIERS")
    print("=" * 75)

    delivery_key = [
        "match_id",
        "innings_number",
        "over_number",
        "delivery_number",
    ]

    same_delivery_groups = (
        duplicates
        .groupby(delivery_key, dropna=False)
        .size()
    )

    print(
        "Rows sharing the same match/innings/over/delivery:",
        int((same_delivery_groups > 1).sum())
    )

    # ---------------------------------------------------------------
    # CHECK ACTUAL DELIVERY
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("ACTUAL DELIVERY DISTRIBUTION")
    print("=" * 75)

    if "actual_delivery" in duplicates.columns:

        print(
            duplicates["actual_delivery"]
            .value_counts(dropna=False)
            .to_string()
        )

    # ---------------------------------------------------------------
    # CHECK NON-LEGAL DELIVERIES
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("DUPLICATES BY DELIVERY NUMBER")
    print("=" * 75)

    delivery_counts = (
        duplicates
        .groupby(
            ["over_number", "delivery_number"],
            dropna=False
        )
        .size()
        .reset_index(name="count")
    )

    print(
        delivery_counts
        .sort_values("count", ascending=False)
        .head(30)
        .to_string(index=False)
    )

    # ---------------------------------------------------------------
    # CHECK FINAL SCORE CONSISTENCY
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("FINAL SCORE CONSISTENCY")
    print("=" * 75)

    score_variation = (
        duplicates
        .groupby(DUPLICATE_KEY)["final_batter_score"]
        .nunique()
    )

    print(
        "Duplicate groups with different final scores:",
        int((score_variation > 1).sum())
    )

    # ---------------------------------------------------------------
    # CHECK CURRENT SCORE CONSISTENCY
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("CURRENT SCORE CONSISTENCY")
    print("=" * 75)

    current_score_variation = (
        duplicates
        .groupby(DUPLICATE_KEY)["batter_runs_so_far"]
        .nunique()
    )

    print(
        "Duplicate groups with different current scores:",
        int((current_score_variation > 1).sum())
    )

    # ---------------------------------------------------------------
    # CHECK BOWLER CONSISTENCY
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("BOWLER CONSISTENCY")
    print("=" * 75)

    bowler_variation = (
        duplicates
        .groupby(DUPLICATE_KEY)["bowler"]
        .nunique()
    )

    print(
        "Duplicate groups with different bowlers:",
        int((bowler_variation > 1).sum())
    )

    # ---------------------------------------------------------------
    # CHECK OVER / DELIVERY CONSISTENCY
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("OVER / DELIVERY CONSISTENCY")
    print("=" * 75)

    over_variation = (
        duplicates
        .groupby(DUPLICATE_KEY)["over_number"]
        .nunique()
    )

    delivery_variation = (
        duplicates
        .groupby(DUPLICATE_KEY)["delivery_number"]
        .nunique()
    )

    print(
        "Groups with different over numbers:",
        int((over_variation > 1).sum())
    )

    print(
        "Groups with different delivery numbers:",
        int((delivery_variation > 1).sum())
    )

    # ---------------------------------------------------------------
    # SUMMARY
    # ---------------------------------------------------------------

    print("\n" + "=" * 75)
    print("DUPLICATE INVESTIGATION SUMMARY")
    print("=" * 75)

    print(
        f"Total dataset rows             : {len(df):,}"
    )

    print(
        f"Rows involved in duplicates    : {len(duplicates):,}"
    )

    print(
        f"Duplicate prediction groups    : {len(duplicate_groups):,}"
    )

    print(
        "Different final scores          : "
        f"{int((score_variation > 1).sum()):,}"
    )

    print(
        "Different current scores        : "
        f"{int((current_score_variation > 1).sum()):,}"
    )

    print(
        "Different bowlers               : "
        f"{int((bowler_variation > 1).sum()):,}"
    )

    print(
        "Different over numbers          : "
        f"{int((over_variation > 1).sum()):,}"
    )

    print(
        "Different delivery numbers     : "
        f"{int((delivery_variation > 1).sum()):,}"
    )

    print("\n" + "=" * 75)
    print("INSPECTION COMPLETE")
    print("=" * 75)


if __name__ == "__main__":
    main()