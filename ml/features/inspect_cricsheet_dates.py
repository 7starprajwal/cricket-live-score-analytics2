import json
import zipfile
from collections import Counter

ZIP_PATH = r"C:\Users\Lenovo\OneDrive\Desktop\Final_project_cricket\ml\data\raw\cricsheet\all_json.zip"

print("=" * 75)
print("CRICSHEET MATCH DATE INSPECTION")
print("=" * 75)

print("\nSource:")
print(ZIP_PATH)

date_formats = Counter()
matches_with_dates = 0
matches_without_dates = 0
sample_matches = []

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

            dates = info.get("dates")

            if dates:
                matches_with_dates += 1

                if isinstance(dates, list):
                    for date in dates:
                        date_formats[str(date)] += 1
                else:
                    date_formats[str(dates)] += 1

                if len(sample_matches) < 10:
                    sample_matches.append({
                        "file": filename,
                        "match_type": info.get("match_type"),
                        "season": info.get("season"),
                        "dates": dates,
                        "teams": info.get("teams"),
                        "venue": info.get("venue"),
                        "city": info.get("city"),
                    })

            else:
                matches_without_dates += 1

            if index % 2000 == 0:
                print(
                    f"Processed: {index:,} | "
                    f"With dates: {matches_with_dates:,} | "
                    f"Without dates: {matches_without_dates:,}"
                )

        except Exception as e:
            print(f"\nERROR: {filename}")
            print(e)

print("\n" + "=" * 75)
print("DATE INSPECTION RESULT")
print("=" * 75)

print(f"\nMatches with dates    : {matches_with_dates:,}")
print(f"Matches without dates : {matches_without_dates:,}")

print("\nSample matches:")

for i, match in enumerate(sample_matches, start=1):
    print(f"\n{i}. File       : {match['file']}")
    print(f"   Match type : {match['match_type']}")
    print(f"   Season     : {match['season']}")
    print(f"   Dates      : {match['dates']}")
    print(f"   Teams      : {match['teams']}")
    print(f"   Venue      : {match['venue']}")
    print(f"   City       : {match['city']}")

print("\n" + "=" * 75)
print("DATE VALUE SUMMARY")
print("=" * 75)

print(f"\nDistinct date values observed: {len(date_formats):,}")

if date_formats:
    print("\nFirst 20 date values:")

    for date, count in list(date_formats.items())[:20]:
        print(f"  {date} -> {count:,}")

print("\n" + "=" * 75)
print("INSPECTION COMPLETE")
print("=" * 75)