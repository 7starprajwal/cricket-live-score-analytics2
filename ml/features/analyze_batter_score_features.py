import os
import pandas as pd
import numpy as np

DATA_PATH = r"D:\Final_project_cricket_data\features\batter_score_dataset.csv"


def main():
    print("=" * 75)
    print("BATTER SCORE FEATURE DIAGNOSTIC")
    print("=" * 75)

    print(f"\nDataset: {DATA_PATH}")

    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

    print("\nLoading dataset...")
    df = pd.read_csv(DATA_PATH)

    print(f"Rows    : {len(df):,}")
    print(f"Columns : {len(df.columns)}")

    print("\n" + "=" * 75)
    print("COLUMNS")
    print("=" * 75)

    for col in df.columns:
        print(f"- {col}")

    target = "final_batter_score"

    if target not in df.columns:
        raise ValueError(
            f"Target column '{target}' not found.\n"
            f"Available columns: {list(df.columns)}"
        )

    print("\n" + "=" * 75)
    print("TARGET DISTRIBUTION")
    print("=" * 75)

    print(df[target].describe())

    print("\n" + "=" * 75)
    print("NUMERIC FEATURE CORRELATION WITH TARGET")
    print("=" * 75)

    numeric_cols = df.select_dtypes(include=[np.number]).columns

    correlations = (
        df[numeric_cols]
        .corr()[target]
        .drop(target)
        .sort_values(key=lambda x: x.abs(), ascending=False)
    )

    print(correlations.to_string())

    print("\n" + "=" * 75)
    print("CORRELATION ABSOLUTE VALUES")
    print("=" * 75)

    for feature, value in correlations.items():
        print(f"{feature:35s} : {value: .4f}")

    print("\n" + "=" * 75)
    print("MATCH FORMAT ANALYSIS")
    print("=" * 75)

    if "match_type" in df.columns:
        format_stats = (
            df.groupby("match_type")[target]
            .agg(
                count="count",
                mean="mean",
                median="median",
                std="std",
                minimum="min",
                maximum="max",
            )
            .sort_values("count", ascending=False)
        )

        print(format_stats.to_string())

    print("\n" + "=" * 75)
    print("CURRENT SCORE VS FINAL SCORE")
    print("=" * 75)

    if "batter_runs_so_far" in df.columns:
        df["remaining_runs"] = (
            df[target] - df["batter_runs_so_far"]
        )

        print(
            df[
                [
                    "batter_runs_so_far",
                    target,
                    "remaining_runs",
                ]
            ].describe()
        )

        print("\nCorrelation:")
        print(
            "batter_runs_so_far -> final_batter_score:",
            round(
                df["batter_runs_so_far"].corr(df[target]),
                4
            )
        )

    print("\n" + "=" * 75)
    print("BALL PROGRESS ANALYSIS")
    print("=" * 75)

    if "batter_balls_faced" in df.columns:
        ball_bins = pd.cut(
            df["batter_balls_faced"],
            bins=[0, 6, 12, 18, 24, 30, 40, 60, 100, 200, np.inf],
            include_lowest=True
        )

        ball_stats = (
            df.groupby(ball_bins, observed=True)[target]
            .agg(
                count="count",
                mean="mean",
                median="median",
                std="std"
            )
        )

        print(ball_stats.to_string())

    print("\n" + "=" * 75)
    print("STRIKE RATE ANALYSIS")
    print("=" * 75)

    if "batter_strike_rate" in df.columns:
        print(
            "Correlation:",
            round(
                df["batter_strike_rate"].corr(df[target]),
                4
            )
        )

    print("\n" + "=" * 75)
    print("MISSING VALUES")
    print("=" * 75)

    missing = df.isna().sum()
    missing = missing[missing > 0].sort_values(ascending=False)

    if len(missing) == 0:
        print("No missing values.")
    else:
        print(missing.to_string())

    print("\n" + "=" * 75)
    print("UNIQUE VALUES")
    print("=" * 75)

    for col in [
        "match_type",
        "season",
        "team",
        "opposition",
        "batter",
        "bowler",
        "venue",
        "city",
    ]:
        if col in df.columns:
            print(f"{col:20s}: {df[col].nunique(dropna=True):,}")

    print("\n" + "=" * 75)
    print("DIAGNOSTIC COMPLETE")
    print("=" * 75)


if __name__ == "__main__":
    main()