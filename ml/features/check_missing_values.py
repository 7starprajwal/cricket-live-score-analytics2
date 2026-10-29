import pandas as pd

INPUT_PATH = r"D:\Final_project_cricket_data\features\batter_wicket_risk_dataset.csv"

missing_counts = {}
total_rows = 0

print("Checking missing values by column...")
print()

for chunk in pd.read_csv(
    INPUT_PATH,
    chunksize=200_000,
    low_memory=False
):
    total_rows += len(chunk)

    for column in chunk.columns:
        count = int(chunk[column].isna().sum())

        if count > 0:
            missing_counts[column] = (
                missing_counts.get(column, 0) + count
            )

print("Total rows:", total_rows)
print()

print("Columns containing missing values:")

if missing_counts:
    for column, count in missing_counts.items():
        print(f"{column}: {count:,}")
else:
    print("None")