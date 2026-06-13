import os
import shutil
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

# Ensure target directories exist
os.makedirs('../data', exist_ok=True)
os.makedirs('../output', exist_ok=True)

# Define source paths
LEADERBOARD_SOURCE = r"C:\Users\user\Downloads\titanic-publicleaderboard-2026-06-02T03_09_21.csv"
PASSENGERS_SOURCE = r"C:\Users\user\.gemini\antigravity\scratch\titanic_passengers.csv"

# Destination paths
LEADERBOARD_DEST = '../data/leaderboard.csv'
PASSENGERS_DEST = '../data/passengers.csv'

# Copy source datasets to the project directory
print("Copying datasets to data/ directory...")
if os.path.exists(LEADERBOARD_SOURCE):
    shutil.copy(LEADERBOARD_SOURCE, LEADERBOARD_DEST)
    print(f"Copied leaderboard to {LEADERBOARD_DEST}")
else:
    print(f"Warning: Source leaderboard not found at {LEADERBOARD_SOURCE}")

if os.path.exists(PASSENGERS_SOURCE):
    shutil.copy(PASSENGERS_SOURCE, PASSENGERS_DEST)
    print(f"Copied passengers to {PASSENGERS_DEST}")
else:
    print(f"Warning: Source passengers not found at {PASSENGERS_SOURCE}")

# Configure Seaborn style for modern premium look
sns.set_theme(style="darkgrid", rc={
    "axes.facecolor": "#1e293b",
    "figure.facecolor": "#0f172a",
    "text.color": "#f1f5f9",
    "axes.labelcolor": "#cbd5e1",
    "xtick.color": "#94a3b8",
    "ytick.color": "#94a3b8",
    "grid.color": "#334155",
    "axes.edgecolor": "#475569",
    "font.family": "sans-serif"
})
plt.rcParams['figure.dpi'] = 150

# ----------------------------------------------------
# 1. LEADERBOARD DATA CLEANING AND ANALYSIS
# ----------------------------------------------------
print("\n--- Processing Leaderboard Dataset ---")
if os.path.exists(LEADERBOARD_DEST):
    df_ld = pd.read_csv(LEADERBOARD_DEST)
    print(f"Loaded Leaderboard: {df_ld.shape[0]} rows, {df_ld.shape[1]} columns")
    
    # Check for missing values
    print("Null values count in Leaderboard:")
    print(df_ld.isnull().sum())
    
    # Data Cleaning: Parse Date
    df_ld['LastSubmissionDate'] = pd.to_datetime(df_ld['LastSubmissionDate'])
    
    # Feature Engineering: Team Size
    # Split TeamMemberUserNames by comma to count team members
    df_ld['TeamSize'] = df_ld['TeamMemberUserNames'].apply(
        lambda x: len(str(x).split(',')) if pd.notnull(x) else 1
    )
    
    # Display basic descriptive stats
    print("\nLeaderboard Descriptive Stats:")
    print(df_ld[['Score', 'SubmissionCount', 'TeamSize']].describe())
    
    # Score distribution visualization
    plt.figure(figsize=(10, 6))
    sns.histplot(df_ld['Score'], bins=50, kde=True, color="#38bdf8", edgecolor="#0284c7")
    plt.title("Titanic Kaggle Public Leaderboard: Score Distribution", fontsize=14, color="#f8fafc", pad=15)
    plt.xlabel("Score (Accuracy)", fontsize=12)
    plt.ylabel("Number of Teams", fontsize=12)
    plt.tight_layout()
    plt.savefig('../output/leaderboard_score_dist.png', facecolor='#0f172a')
    plt.close()
    
    # Score vs Submission Count scatter plot
    plt.figure(figsize=(10, 6))
    # Using hexbin or scatter with low alpha due to dense points
    sns.scatterplot(data=df_ld, x='SubmissionCount', y='Score', alpha=0.4, color="#a855f7")
    plt.title("Submission Count vs Score", fontsize=14, color="#f8fafc", pad=15)
    plt.xlabel("Submission Count", fontsize=12)
    plt.ylabel("Score", fontsize=12)
    plt.tight_layout()
    plt.savefig('../output/leaderboard_subs_vs_score.png', facecolor='#0f172a')
    plt.close()

    # Submission dates activity over time
    plt.figure(figsize=(12, 6))
    df_ld['SubmissionMonthYear'] = df_ld['LastSubmissionDate'].dt.to_period('M')
    submissions_by_month = df_ld.groupby('SubmissionMonthYear').size().reset_index(name='Count')
    submissions_by_month['SubmissionMonthYear'] = submissions_by_month['SubmissionMonthYear'].astype(str)
    
    # Only show last 24 months to avoid overcrowded labels if history is long
    recent_subs = submissions_by_month.tail(24)
    sns.lineplot(data=recent_subs, x='SubmissionMonthYear', y='Count', marker='o', color="#10b981", linewidth=2.5)
    plt.xticks(rotation=45, ha='right')
    plt.title("Active Team Submissions Over Time (Recent 24 Months)", fontsize=14, color="#f8fafc", pad=15)
    plt.xlabel("Month", fontsize=12)
    plt.ylabel("Number of Teams Submitting", fontsize=12)
    plt.tight_layout()
    plt.savefig('../output/leaderboard_activity_over_time.png', facecolor='#0f172a')
    plt.close()

    # Analyze perfect scores (1.0) vs other scores
    perfect_scores = df_ld[df_ld['Score'] == 1.0]
    print(f"\nPerfect Scores (1.00000): {len(perfect_scores)} teams ({len(perfect_scores)/len(df_ld)*100:.2f}%)")
    print(f"Median Submission Count for perfect scores: {perfect_scores['SubmissionCount'].median()}")
    print(f"Median Submission Count for all teams: {df_ld['SubmissionCount'].median()}")
    
    # Save cleaned leaderboard
    cleaned_ld_path = '../data/cleaned_leaderboard.csv'
    df_ld.to_csv(cleaned_ld_path, index=False)
    print(f"Saved cleaned leaderboard to {cleaned_ld_path}")

# ----------------------------------------------------
# 2. PASSENGER DATA CLEANING AND ANALYSIS
# ----------------------------------------------------
print("\n--- Processing Passenger Survival Dataset ---")
if os.path.exists(PASSENGERS_DEST):
    df_ps = pd.read_csv(PASSENGERS_DEST)
    print(f"Loaded Passengers: {df_ps.shape[0]} rows, {df_ps.shape[1]} columns")
    
    # Check for missing values
    print("Null values count in Passenger Dataset:")
    print(df_ps.isnull().sum())
    
    # Extract titles from name (e.g. Mr, Mrs, Miss, Master, etc.)
    df_ps['Title'] = df_ps['Name'].str.extract(r' ([A-Za-z]+)\.', expand=False)
    
    # Consolidate rare titles
    title_mapping = {
        'Mlle': 'Miss', 'Ms': 'Miss', 'Mme': 'Mrs',
        'Lady': 'Noble', 'Countess': 'Noble', 'Don': 'Noble', 'Dona': 'Noble',
        'Sir': 'Noble', 'Jonkheer': 'Noble', 'Capt': 'Officer', 'Col': 'Officer',
        'Major': 'Officer', 'Rev': 'Officer', 'Dr': 'Officer'
    }
    df_ps['Title'] = df_ps['Title'].replace(title_mapping)
    
    # Impute missing Ages using the median age of their Title group
    median_ages = df_ps.groupby('Title')['Age'].median()
    print("\nMedian ages by Title group:")
    print(median_ages)
    
    df_ps['Age'] = df_ps.apply(
        lambda row: median_ages[row['Title']] if pd.isnull(row['Age']) else row['Age'],
        axis=1
    )
    
    # Impute missing Embarked with the mode
    mode_embarked = df_ps['Embarked'].mode()[0]
    df_ps['Embarked'] = df_ps['Embarked'].fillna(mode_embarked)
    
    # Impute missing Cabin with 'Unknown' and extract cabin deck
    df_ps['Cabin'] = df_ps['Cabin'].fillna('Unknown')
    df_ps['Deck'] = df_ps['Cabin'].apply(lambda x: x[0] if x != 'Unknown' else 'U')
    
    # Feature Engineering: Family Size and IsAlone
    df_ps['FamilySize'] = df_ps['SibSp'] + df_ps['Parch'] + 1
    df_ps['IsAlone'] = (df_ps['FamilySize'] == 1).astype(int)
    
    # Verify missing values are resolved
    print("\nNull values after cleaning:")
    print(df_ps.isnull().sum())
    
    # Visualizations:
    # 1. Survival Rate by Gender and Class
    plt.figure(figsize=(10, 6))
    sns.barplot(data=df_ps, x='Pclass', y='Survived', hue='Sex', palette={'male': '#0284c7', 'female': '#f43f5e'}, errorbar=None)
    plt.title("Survival Rate by Passenger Class and Gender", fontsize=14, color="#f8fafc", pad=15)
    plt.xlabel("Passenger Class (Pclass)", fontsize=12)
    plt.ylabel("Survival Rate", fontsize=12)
    plt.legend(title="Gender", facecolor='#1e293b', edgecolor='#475569', labelcolor='#f1f5f9')
    plt.ylim(0, 1)
    plt.tight_layout()
    plt.savefig('../output/passenger_survival_by_gender_class.png', facecolor='#0f172a')
    plt.close()
    
    # 2. Age distribution by Survival Status
    plt.figure(figsize=(10, 6))
    sns.kdeplot(data=df_ps[df_ps['Survived'] == 1], x='Age', fill=True, color='#10b981', label='Survived', alpha=0.4)
    sns.kdeplot(data=df_ps[df_ps['Survived'] == 0], x='Age', fill=True, color='#f43f5e', label='Died', alpha=0.4)
    plt.title("Age Distribution of Survivors vs. Deceased", fontsize=14, color="#f8fafc", pad=15)
    plt.xlabel("Age", fontsize=12)
    plt.ylabel("Density", fontsize=12)
    plt.legend(facecolor='#1e293b', edgecolor='#475569', labelcolor='#f1f5f9')
    plt.tight_layout()
    plt.savefig('../output/passenger_age_dist.png', facecolor='#0f172a')
    plt.close()
    
    # 3. Family Size vs. Survival Rate
    plt.figure(figsize=(10, 6))
    family_survival = df_ps.groupby('FamilySize')['Survived'].mean().reset_index()
    sns.barplot(data=family_survival, x='FamilySize', y='Survived', color='#38bdf8', edgecolor='#0284c7')
    plt.title("Survival Rate by Family Size", fontsize=14, color="#f8fafc", pad=15)
    plt.xlabel("Family Size", fontsize=12)
    plt.ylabel("Survival Rate", fontsize=12)
    plt.ylim(0, 1)
    plt.tight_layout()
    plt.savefig('../output/passenger_survival_by_familysize.png', facecolor='#0f172a')
    plt.close()
    
    # Save cleaned passenger data
    cleaned_ps_path = '../data/cleaned_passengers.csv'
    df_ps.to_csv(cleaned_ps_path, index=False)
    print(f"Saved cleaned passenger dataset to {cleaned_ps_path}")

print("\nEDA and data cleaning scripts completed successfully. Plots saved to output/ directory.")
