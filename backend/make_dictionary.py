"""Generates knowledge/00_data_dictionary.md from the real dataset (no guessing)."""
from pathlib import Path
import pandas as pd

df = pd.read_csv("data/global_ai_jobs_cleaned.csv")
lines = [
    "---",
    "title: Dataset Data Dictionary",
    "source_url: https://doi.org/10.34740/KAGGLE/DSV/14943248",
    "---",
    "# Data dictionary: Global AI & Data Jobs Salary Dataset",
    f"The dataset has {len(df):,} records and {df.shape[1]} columns covering "
    f"{df['year'].min()} to {df['year'].max()}. Salaries are in USD.",
    "",
]
for col in df.columns:
    s = df[col]
    if s.dtype == object or str(s.dtype).startswith("str"):
        vals = ", ".join(sorted(s.unique())[:15])
        lines.append(f"- **{col}** (category, {s.nunique()} values): {vals}")
    else:
        lines.append(f"- **{col}** (numeric): ranges from {s.min():g} to {s.max():g}, average {s.mean():.2f}")
Path("knowledge").mkdir(exist_ok=True)
Path("knowledge/00_data_dictionary.md").write_text("\n".join(lines), encoding="utf-8")
print("written", len(lines), "lines")
