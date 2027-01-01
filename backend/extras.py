"""Extra read-only endpoints for the dashboard: grouped stats, histogram, records table, model info."""
import json
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pandas.api.types import is_integer_dtype, is_numeric_dtype

TABLE_COLUMNS = ["id", "year", "country", "job_role", "ai_specialization", "experience_level",
                 "experience_years", "education_required", "industry", "company_size",
                 "work_mode", "salary_usd"]
GROUPABLE = ["country", "job_role", "ai_specialization", "experience_level", "education_required",
             "industry", "company_size", "work_mode", "year", "experience_years"]
SEARCH_COLUMNS = ["country", "job_role", "ai_specialization", "industry", "experience_level"]


def register(
    app: FastAPI,
    df: pd.DataFrame,
    base_dir: Path,
    model,
    prediction_target: str,
    input_bounds: dict,
):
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

    @app.get("/stats/scatter")
    def stats_scatter(
        limit: int = 1200,
        country: Optional[str] = None,
        job_role: Optional[str] = None,
        experience_level: Optional[str] = None,
        year: Optional[int] = None,
    ):
        """A reproducible sample of real experience-year and salary observations."""
        data = filtered(country, job_role, experience_level, year)
        if data.empty:
            raise HTTPException(404, "No records match these filters")
        limit = max(100, min(limit, 3000))
        sample = data.sample(n=min(limit, len(data)), random_state=42)
        return {
            "x": "experience_years",
            "y": "salary_usd",
            "total_records": int(len(data)),
            "sampled_records": int(len(sample)),
            "items": [
                {"experience_years": int(row.experience_years), "salary_usd": float(row.salary_usd)}
                for row in sample[["experience_years", "salary_usd"]].itertuples(index=False)
            ],
        }

    @app.get("/stats/boxplot")
    def stats_boxplot(
        by: str = "experience_level",
        country: Optional[str] = None,
        job_role: Optional[str] = None,
        experience_level: Optional[str] = None,
        year: Optional[int] = None,
    ):
        """Five-number salary summaries grouped by an observed dataset category."""
        if by not in {"experience_level", "job_role"}:
            raise HTTPException(422, "'by' must be 'experience_level' or 'job_role'")
        data = filtered(country, job_role, experience_level, year)
        if data.empty:
            raise HTTPException(404, "No records match these filters")
        groups = data.groupby(by)["salary_usd"]
        items = []
        for name, salaries in groups:
            quartiles = salaries.quantile([0.25, 0.5, 0.75])
            items.append({
                "name": str(name),
                "min": float(salaries.min()),
                "q1": float(quartiles.loc[0.25]),
                "median": float(quartiles.loc[0.5]),
                "q3": float(quartiles.loc[0.75]),
                "max": float(salaries.max()),
                "count": int(salaries.count()),
            })
        return {"group_by": by, "measure": "salary_usd", "items": items}

    @app.get("/stats/correlation")
    def stats_correlation(
        country: Optional[str] = None,
        job_role: Optional[str] = None,
        experience_level: Optional[str] = None,
        year: Optional[int] = None,
    ):
        """Correlations among numeric dataset columns; descriptive, not causal."""
        data = filtered(country, job_role, experience_level, year)
        if len(data) < 2:
            raise HTTPException(404, "At least two matching records are needed for correlations")
        numeric = data.select_dtypes(include=np.number).drop(columns=["id"], errors="ignore")
        correlations = numeric.corr()
        ranked = correlations[prediction_target].drop(labels=[prediction_target], errors="ignore")
        ranked = ranked.dropna().abs().sort_values(ascending=False)
        columns = [prediction_target, *ranked.head(9).index.tolist()]
        matrix = correlations.loc[columns, columns].fillna(0).round(3)
        return {
            "columns": columns,
            "matrix": matrix.values.tolist(),
            "records": int(len(data)),
        }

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
        """Training metrics and input schema derived from the loaded model and dataset."""
        path = base_dir / "models" / "metrics.json"
        if not path.exists():
            raise HTTPException(404, "metrics.json not found. Save it from the model notebook.")
        result = json.loads(path.read_text(encoding="utf-8"))
        feature_names = getattr(model, "feature_names_in_", None)
        if feature_names is None:
            raise HTTPException(500, "The loaded model does not expose its training feature names.")

        features = []
        for name in feature_names:
            if name not in df.columns:
                raise HTTPException(500, f"Model feature '{name}' is missing from the training dataset.")
            series = df[name]
            label = " ".join(
                part.upper() if part.lower() == "ai" else part.title()
                for part in name.split("_")
            )
            feature = {"name": name, "label": label, "required": True}
            if not is_numeric_dtype(series.dtype):
                feature.update({
                    "type": "categorical",
                    "options": sorted(series.dropna().unique().tolist()),
                })
            else:
                default = series.median()
                feature.update({
                    "type": "integer" if is_integer_dtype(series.dtype) else "number",
                    "default": int(round(default)) if is_integer_dtype(series.dtype) else float(default),
                    "training_range": {
                        "min": float(series.min()),
                        "max": float(series.max()),
                    },
                })
                if name in input_bounds:
                    feature.update(input_bounds[name])
            features.append(feature)

        result["input_features"] = features
        result["target"] = {
            "name": prediction_target,
            "label": "Predicted annual salary",
            "unit": "USD",
            "kind": "regression",
        }
        return result