import pandas as pd

DATASET_PATH = r"D:\Final_project_cricket_data\features\batter_score_dataset.csv"

print("=" * 75)
print("INSPECTING BATTER INNINGS DUPLICATES")
print("=" * 75)

print("\nLoading dataset...")

df = pd.read_csv(
    DATASET_PATH,
    dtype={
        "match_id": "string",
        "innings_number": "int16",
        "batter": "string",
        "match_type": "string",
        "season": "string",
    },
)

key_columns = [
    "match_id",
    "innings_number",
    "batter",
]

duplicate_mask = df.duplicated(
    subset=key_columns,
    keep=False,
)

duplicates = df.loc[
    duplicate_mask
].copy()

print("\nTotal rows:", len(df))
print("Rows involved in duplicates:", len(duplicates))

duplicate_groups = (
    duplicates[key_columns]
    .drop_duplicates()
)

print(
    "Duplicate groups:",
    len(duplicate_groups)
)

print("\n" + "=" * 75)
print("DUPLICATE GROUPS")
print("=" * 75)

for _, key in duplicate_groups.iterrows():

    match_id = key["match_id"]
    innings_number = key["innings_number"]
    batter = key["batter"]

    group = duplicates[
        (duplicates["match_id"] == match_id)
        & (
            duplicates["innings_number"]
            == innings_number
        )
        & (
            duplicates["batter"]
            == batter
        )
    ]

    print("\n----------------------------------------")

    print("Match ID       :", match_id)
    print("Innings        :", innings_number)
    print("Batter         :", batter)

    print(
        "\nRows in this group:",
        len(group)
    )

    columns_to_show = [
        "match_id",
        "innings_number",
        "batter",
        "match_type",
        "season",
        "batter_runs_so_far",
        "batter_balls_faced",
        "final_batter_score",
    ]

    print(
        group[
            columns_to_show
        ].to_string(index=False)
    )


print("\n" + "=" * 75)
print("SUMMARY")
print("=" * 75)

print(
    "Duplicate groups:",
    len(duplicate_groups)
)

print(
    "Duplicate rows:",
    len(duplicates)
)

print("\nInspection complete.")