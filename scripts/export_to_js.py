import pandas as pd
import json
import os

# Define paths
CLEANED_LEADERBOARD = '../data/cleaned_leaderboard.csv'
CLEANED_PASSENGERS = '../data/cleaned_passengers.csv'
LEADERBOARD_JS = '../data/leaderboard_data.js'
PASSENGERS_JS = '../data/passengers_data.js'

print("Exporting cleaned CSV data to JavaScript variables...")

# 1. Leaderboard
if os.path.exists(CLEANED_LEADERBOARD):
    df_ld = pd.read_csv(CLEANED_LEADERBOARD)
    # Convert LastSubmissionDate back to string for JSON serialization
    df_ld['LastSubmissionDate'] = df_ld['LastSubmissionDate'].astype(str)
    
    # We can downsample the leaderboard a bit or just use all of it. Let's use all of it since 12k records is easily handled by js.
    records = df_ld.to_dict(orient='records')
    
    with open(LEADERBOARD_JS, 'w', encoding='utf-8') as f:
        f.write("window.leaderboardData = ")
        json.dump(records, f, ensure_ascii=False, indent=2)
        f.write(";")
    print(f"Exported {len(records)} leaderboard records to {LEADERBOARD_JS}")

# 2. Passengers
if os.path.exists(CLEANED_PASSENGERS):
    df_ps = pd.read_csv(CLEANED_PASSENGERS)
    records = df_ps.to_dict(orient='records')
    
    with open(PASSENGERS_JS, 'w', encoding='utf-8') as f:
        f.write("window.passengerData = ")
        json.dump(records, f, ensure_ascii=False, indent=2)
        f.write(";")
    print(f"Exported {len(records)} passenger records to {PASSENGERS_JS}")

print("Export complete.")
