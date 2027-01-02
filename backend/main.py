import logging
import os
from pathlib import Path
from typing import Optional

import extras
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import analytics
from ingest import PDF_INFO, get_embeddings
from rag import RagService
from roadmap import CareerRoadmapService, RoadmapServiceError

BASE_DIR = Path(__file__).parent

load_dotenv()
logger = logging.getLogger(__name__)

# ---- load data and model ONCE when the server starts ----
df = pd.read_csv(BASE_DIR / "Data" / "global_ai_jobs_cleaned.csv")
model = joblib.load(BASE_DIR / "models" / "salary_model.joblib")

CAT_COLS = ["country", "job_role", "ai_specialization", "experience_level",
            "education_required", "industry", "company_size", "work_mode"]
EXPERIENCE_YEARS_MIN = 0
EXPERIENCE_YEARS_MAX = 40
PREDICTION_TARGET = "salary_usd"
OPTIONS = {c: sorted(df[c].unique().tolist()) for c in CAT_COLS}
OPTIONS["year"] = sorted(int(y) for y in df["year"].unique())

try:
    rag = RagService.load(str(BASE_DIR / "faiss_index"), get_embeddings())
except Exception as e:
    print("RAG disabled:", e)
    rag = None

CAREER_GUIDE_FILE = "technology_careers_rag_knowledge_base_2026.pdf"
try:
    roadmaps = CareerRoadmapService(
        rag,
        BASE_DIR / "knowledge" / "pdfs" / CAREER_GUIDE_FILE,
    )
except Exception:
    logger.exception("Career roadmap service could not read the career-guide PDF")
    roadmaps = None

app = FastAPI(title="CareerCompass AI API", version="0.1.0")

# ---- CORS: lets the React app (a different address) call this API ----
origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins,
                   allow_methods=["*"], allow_headers=["*"])


# ---------- helpers ----------
def filter_data(country=None, job_role=None, experience_level=None, year=None):
    out = df
    if country:
        out = out[out["country"] == country]
    if job_role:
        out = out[out["job_role"] == job_role]
    if experience_level:
        out = out[out["experience_level"] == experience_level]
    if year:
        out = out[out["year"] == year]
    return out


class PredictRequest(BaseModel):
    country: str
    job_role: str
    ai_specialization: str
    experience_level: str
    education_required: str
    industry: str
    company_size: str
    work_mode: str
    experience_years: int = Field(ge=EXPERIENCE_YEARS_MIN, le=EXPERIENCE_YEARS_MAX)


# ---------- endpoints ----------
@app.get("/")
def root():
    return {"message": "CareerCompass AI API is running", "docs": "/docs"}
@app.get("/health")
def health():
    return {"status": "ok", "records": len(df)}


@app.get("/options")
def options():
    """Allowed values for every dropdown (the React form will use this)."""
    return {**OPTIONS, "year": sorted(df["year"].unique().tolist())}


@app.get("/stats")
def stats(country: Optional[str] = None, job_role: Optional[str] = None,
          experience_level: Optional[str] = None, year: Optional[int] = None):
    data = filter_data(country, job_role, experience_level, year)
    if data.empty:
        raise HTTPException(status_code=404, detail="No records match these filters")
    by_country = data.groupby("country")["salary_usd"].mean().round(0)
    by_role = data.groupby("job_role")["salary_usd"].mean().round(0)
    return {
        "total_records": int(len(data)),
        "avg_salary": round(float(data["salary_usd"].mean())),
        "median_salary": round(float(data["salary_usd"].median())),
        "min_salary": float(data["salary_usd"].min()),
        "max_salary": float(data["salary_usd"].max()),
        "top_country": by_country.idxmax(),
        "top_role": by_role.idxmax(),
        "salary_by_country": by_country.sort_values(ascending=False).to_dict(),
        "salary_by_experience_level": data.groupby("experience_level")["salary_usd"]
                                          .mean().round(0).to_dict(),
    }


@app.post("/predict")
def predict(req: PredictRequest):
    for col in CAT_COLS:
        if getattr(req, col) not in OPTIONS[col]:
            raise HTTPException(status_code=422,
                detail=f"Invalid {col}: '{getattr(req, col)}'. Allowed: {OPTIONS[col]}")
    row = pd.DataFrame([req.model_dump()])
    prediction = float(model.predict(row)[0])
    return {
        "predicted_salary_usd": round(prediction),
        "note": "Estimate from a model trained on a dataset that appears to be simulated; "
                "not a guarantee of real-world pay.",
    }

class ChatRequest(BaseModel):
    question: str = Field(min_length=3, max_length=500)
    

class RoadmapRequest(BaseModel):
    role: str = Field(min_length=2, max_length=100)


@app.get("/roadmap/roles")
def roadmap_roles():
    if roadmaps is None:
        raise HTTPException(status_code=503, detail="The career-guide PDF is not available.")
    return {
        "roles": roadmaps.roles,
        "source": {
            "title": PDF_INFO[CAREER_GUIDE_FILE]["title"],
            "source_url": PDF_INFO[CAREER_GUIDE_FILE]["source_url"],
        },
    }


@app.post("/roadmap")
def career_roadmap(req: RoadmapRequest):
    if roadmaps is None:
        raise HTTPException(status_code=503, detail="The career-guide PDF is not available.")
    try:
        return roadmaps.generate(req.role)
    except RoadmapServiceError as error:
        raise HTTPException(status_code=error.status_code, detail=error.detail) from error


extras.register(
    app,
    df,
    BASE_DIR,
    model,
    PREDICTION_TARGET,
    {"experience_years": {"min": EXPERIENCE_YEARS_MIN, "max": EXPERIENCE_YEARS_MAX}},
)
@app.post("/chat")
def chat(req: ChatRequest):
    result = None if "cost of living" in req.question.lower() else analytics.interpret(
    analytics.try_answer(req.question, df, OPTIONS))
    if result:
        return result
    if rag is None:
        raise HTTPException(status_code=503, detail="Knowledge base is not available. Run ingest.py first.")
    return rag.answer(req.question)