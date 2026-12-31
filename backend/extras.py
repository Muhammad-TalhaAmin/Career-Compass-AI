"""Extra read-only endpoints for the dashboard: grouped stats, histogram, records table, model info."""
import json
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException

TABLE_COLUMNS = ["id", "year", "country", "job_role", "ai_specialization", "experience_level",
                 "experience_years", "education_required", "industry", "company_size",
                 "work_mode", "salary_usd"]
GROUPABLE = ["country", "job_role", "ai_specialization", "experience_level", "education_required",
             "industry", "company_size", "work_mode", "year"]
SEARCH_COLUMNS = ["country", "job_role", "ai_specialization", "industry", "experience_level"]


def register(app: FastAPI, df: pd.DataFrame, base_dir: Path):
    def filtered(country, job_role, experience_level, year):
        out = df
        if country: out = out[out["country"] == country]
        if job_role: out = out[out["job_role"] == job_role]
        if experience_level: out = out[out["experience_level"] == experience_level]
        if year: out = out[out["year"] == year]
        return out

    @app.get("/stats/group")
    def stats_group(by: str, country: Optional[str] = None, job_role: Optional[str] = None,
                    experience_level: Optional[str] = None, year: Optional[int] = None):
        """Average / median salary and record count for each value of one column."""
        if by not in GROUPABLE:
            raise HTTPException(422, f"'by' must be one of {GROUPABLE}")
        data = filtered(country, job_role, experience_level, year)
        if data.empty:
            raise HTTPException(404, "No records match these filters")
        g = data.groupby(by)["salary_usd"].agg(["mean", "median", "count"]).round(0)
        g = g.sort_index() if by == "year" else g.sort_values("mean", ascending=False)
        items = [{"name": str(i), "avg_salary": float(r["mean"]), "median_salary": float(r["median"]),
                  "count": int(r["count"])} for i, r in g.iterrows()]
        return {"group_by": by, "items": items}

    @app.get("/stats/distribution")
    def stats_distribution(bins: int = 20, country: Optional[str] = None, job_role: Optional[str] = None,
                           experience_level: Optional[str] = None, year: Optional[int] = None):
        """Histogram of salaries."""
        data = filtered(country, job_role, experience_level, year)
        if data.empty:
            raise HTTPException(404, "No records match these filters")
        counts, edges = np.histogram(data["salary_usd"], bins=max(5, min(bins, 50)))
        items = [{"range": f"{edges[i]/1000:.0f}k-{edges[i+1]/1000:.0f}k", "from": float(edges[i]),
                  "to": float(edges[i + 1]), "count": int(c)} for i, c in enumerate(counts)]
        return {"items": items}

    @app.get("/records")
    def records(page: int = 1, page_size: int = 25, sort_by: str = "salary_usd", order: str = "desc",
                search: Optional[str] = None, country: Optional[str] = None, job_role: Optional[str] = None,
                experience_level: Optional[str] = None, year: Optional[int] = None):
        """Paginated, sortable, searchable table of records."""
        if sort_by not in TABLE_COLUMNS:
            raise HTTPException(422, f"'sort_by' must be one of {TABLE_COLUMNS}")
        data = filtered(country, job_role, experience_level, year)
        if search:
            term = search.strip().lower()
            mask = np.zeros(len(data), dtype=bool)
            for col in SEARCH_COLUMNS:
                mask |= data[col].astype(str).str.lower().str.contains(term, regex=False).to_numpy()
            data = data[mask]
        page_size = max(1, min(page_size, 100))
        data = data.sort_values(sort_by, ascending=(order == "asc"))
        total = len(data)
        chunk = data.iloc[(max(page, 1) - 1) * page_size: max(page, 1) * page_size][TABLE_COLUMNS]
        return {"total": int(total), "page": max(page, 1), "page_size": page_size,
                "items": json.loads(chunk.to_json(orient="records"))}

    @app.get("/model-info")
    def model_info():
        """Evaluation results saved by the training notebook (models/metrics.json)."""
        path = base_dir / "models" / "metrics.json"
        if not path.exists():
            raise HTTPException(404, "metrics.json not found. Save it from the model notebook.")
        return json.loads(path.read_text(encoding="utf-8"))