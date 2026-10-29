import json
import zipfile
from pathlib import Path

import pandas as pd


# ============================================================
# PATHS
# ============================================================

ZIP_PATH = Path(
    r"C:\Users\Lenovo\OneDrive\Desktop\Final_project_cricket"
    r"\ml\data\raw\cricsheet\all_json.zip"
)

OUTPUT_PATH = Path(
    r"D:\Final_project_cricket_data\features\match_metadata.csv"
)


# ============================================================
# SETUP
# ============================================================

OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

print("=" * 75)
print("BUILDING MATCH METADATA DATASET")
print("=" * 75)

print("\nSource:")
print(ZIP_PATH)

print("\nOutput:")
print(OUTPUT_PATH)


# ============================================================
# VALIDATE SOURCE
# ============================================================

if not ZIP_PATH.exists():
    raise FileNotFoundError(
        f"\nCricsheet ZIP not found:\n{ZIP_PATH}"
    )


# ============================================================
# PROCESS MATCHES
# ============================================================

records = []

with zipfile.ZipFile(ZIP_PATH, "r") as z:

    json_files = [
        name
        for name in z.namelist()
        if name.lower().endswith(".json")
        and not name.endswith("/")
    ]

    print(f"\nJSON files found: {len(json_files):,}")

    for index, filename in enumerate(json_files, start=1):

        try:
            with z.open(filename) as f:
                data = json.load(f)

            info = data.get("info", {})

            # ------------------------------------------------
            # MATCH ID
            # ------------------------------------------------

            match_id = Path(filename).stem

            # ------------------------------------------------
            # DATE
            # ------------------------------------------------

            dates = info.get("dates")

            if isinstance(dates, list) and len(dates) > 0:
                match_date = str(dates[0])
            elif dates:
                match_date = str(dates)
            else:
                match_date = None

            # ------------------------------------------------
            # TEAMS
            # ------------------------------------------------

            teams = info.get("teams", [])

            if isinstance(teams, list):
                teams_text = " | ".join(str(team) for team in teams)
            else:
                teams_text = str(teams)

            # ------------------------------------------------
            # BASIC METADATA
            # ------------------------------------------------

            records.append(
                {
                    "match_id": str(match_id),
                    "match_date": match_date,
                    "match_type": info.get("match_type"),
                    "season": str(info.get("season"))
                    if info.get("season") is not None
                    else None,
                    "gender": info.get("gender"),
                    "team_type": info.get("team_type"),
                    "teams": teams_text,
                    "venue": info.get("venue"),
                    "city": info.get("city"),
                }
            )

            if index % 2000 == 0:
                print(
                    f"Processed matches: {index:,} | "
                    f"Metadata records: {len(records):,}"
                )

        except Exception as e:
            print(f"\nERROR processing: {filename}")
            print(e)


# ============================================================
# CREATE DATAFRAME
# ============================================================

print("\n" + "=" * 75)
print("CREATING DATAFRAME")
print("=" * 75)

df = pd.DataFrame(records)

print(f"\nRows    : {len(df):,}")
print(f"Columns : {len(df.columns)}")


# ============================================================
# DATE CONVERSION
# ============================================================

df["match_date"] = pd.to_datetime(
    df["match_date"],
    errors="coerce"
)


# ============================================================
# SORT CHRONOLOGICALLY
# ============================================================

df = df.sort_values(
    by=["match_date", "match_id"],
    kind="stable"
).reset_index(drop=True)


# ============================================================
# VALIDATION
# ============================================================

print("\n" + "=" * 75)
print("VALIDATING MATCH METADATA")
print("=" * 75)

print(f"\nTotal rows        : {len(df):,}")
print(f"Unique match IDs  : {df['match_id'].nunique():,}")
print(
    f"Missing match IDs : "
    f"{df['match_id'].isna().sum():,}"
)
print(
    f"Missing dates     : "
    f"{df['match_date'].isna().sum():,}"
)

duplicate_match_ids = df["match_id"].duplicated().sum()

print(
    f"Duplicate match IDs: "
    f"{duplicate_match_ids:,}"
)

print("\nMatch types:")
print(df["match_type"].value_counts(dropna=False))

print("\nDate range:")

if not df["match_date"].dropna().empty:
    print(
        "Earliest:",
        df["match_date"].min().date()
    )
    print(
        "Latest  :",
        df["match_date"].max().date()
    )


# ============================================================
# CHECK DATE ORDER
# ============================================================

is_sorted = df["match_date"].is_monotonic_increasing

print(
    f"\nChronological order: "
    f"{'YES' if is_sorted else 'NO'}"
)


# ============================================================
# SAMPLE
# ============================================================

print("\nFirst 10 records:")

print(
    df.head(10).to_string(index=False)
)


# ============================================================
# SAVE
# ============================================================

print("\nSaving match metadata...")

df.to_csv(
    OUTPUT_PATH,
    index=False
)


# ============================================================
# FINAL RESULT
# ============================================================

print("\n" + "=" * 75)
print("MATCH METADATA DATASET CREATED")
print("=" * 75)

print(f"Rows saved       : {len(df):,}")
print(
    f"Unique matches   : "
    f"{df['match_id'].nunique():,}"
)
print(
    f"Missing dates    : "
    f"{df['match_date'].isna().sum():,}"
)
print(f"Output           : {OUTPUT_PATH}")

print("=" * 75)