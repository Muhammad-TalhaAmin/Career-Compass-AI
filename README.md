# CareerCompass AI

<div align="center">

**Explore the global AI & data job market, estimate salaries, and ask grounded career questions.**

[Live Dashboard](https://career-compass-ai-amn3.onrender.com) · [Features](#features) · [Architecture](#architecture) · [Local setup](#local-setup) · [Model results](#key-findings)

</div>

> **Project:** Introduction to Data Science<br>
> **Creator:** M. Talha Amin<br>
> **Repository:** [Muhammad-TalhaAmin/Career-Compass-AI](https://github.com/Muhammad-TalhaAmin/Career-Compass-AI)

---

## Overview

CareerCompass AI is a full-stack data science project for exploring AI and data careers worldwide. It combines data cleaning, EDA, machine learning, interactive dashboards, and a source-citing RAG career assistant.

The cleaned dataset contains **90,000 records**, **35 columns**, **12 countries**, **8 job roles**, and records from **2020–2026**.

### Dataset

**Global AI & Data Jobs Salary Dataset** — Kaggle, 2026

- Primary target: `salary_usd`
- Example inputs: country, job role, specialization, education, industry, company size, work mode, and experience
- Known limitation: the data appears simulated; categories are highly balanced and salary trends are unusually flat across years

> Findings below describe this dataset, not necessarily real-world market guarantees.

---

## Features

| Area | What users can do |
|---|---|
| **Market Dashboard** | View KPIs and filter by country, role, experience, work mode, and year |
| **EDA** | Explore distributions, country comparisons, experience trends, correlations, and work-mode effects |
| **Salary Predictor** | Enter career attributes and receive an estimated USD salary |
| **Career Assistant** | Ask AI career questions and receive answers with retrieved source references |
| **Career Roadmap Maker** | Generate an interactive, source-cited learning roadmap for any role listed in the technology careers PDF and track completed stages |
| **Numeric Questions** | Get dataset calculations through analytics instead of model guesswork |
| **Interactive Tables** | Search and sort filtered job records |

### Dashboard data and model contract

The training notebook and running API both load `backend/Data/global_ai_jobs_cleaned.csv`
(90,000 rows, 35 columns). The Random Forest regressor predicts `salary_usd` from these
nine model inputs: `country`, `job_role`, `experience_level`, `ai_specialization`,
`education_required`, `industry`, `company_size`, `work_mode`, and integer
`experience_years`. The predictor obtains its feature names, category choices, and
numeric validation bounds from `GET /model-info`; it sends those fields to `POST /predict`.
The response is a salary estimate in USD, not a class probability or confidence score.

Dashboard visualizations query the same filtered API dataframe: `/stats/group` provides
salary summaries and role counts, `/stats/distribution` provides the full salary histogram,
`/stats/scatter` returns a reproducible sample of real records, `/stats/boxplot` provides
salary quartiles, and `/stats/correlation` calculates numeric correlations. Correlation is
descriptive and may include salary-related outcomes; it is not a causal or model-importance
measure.

Career roadmap roles are read from the career-family table in
`backend/knowledge/pdfs/technology_careers_rag_knowledge_base_2026.pdf`. `GET /roadmap/roles`
returns those source-derived choices; `POST /roadmap` accepts `{"role": "<listed role>"}`
and returns stages, prerequisite edges, suggested projects, retrieved learning links, and
PDF page references. The endpoint uses the existing FAISS index and Groq configuration,
and does not assign durations unless the source supports them. Roadmap completion is saved
in the browser for the selected role. For deployment, set `VITE_API_URL` to the FastAPI
service and include the frontend origin in backend `ALLOWED_ORIGINS`; keep `GROQ_API_KEY`
only in the backend environment.

<details>
<summary><b>Try these example questions</b></summary>

- What skills should I learn to become a machine learning engineer?
- How does experience affect salary in this dataset?
- Which countries have the highest average salaries?
- Does remote work change salary?
- What education is common for senior AI roles?

</details>

---

## Architecture

```mermaid
%%{init: {theme: 'base', themeVariables: {fontSize: '18px'}, flowchart: {nodeSpacing: 60, rankSpacing: 90}}}%%
flowchart TB
    subgraph DATA[Data and analytics pipeline]
        direction LR
        A[Kaggle CSV] --> B[Pandas cleaning] --> C[Clean dataset]
        C --> D[EDA and statistics]
        C --> E[Salary prediction<br/>Scikit-learn]
    end

    subgraph KNOWLEDGE[Career knowledge pipeline]
        direction LR
        F[Career documents] --> G[Chunking and embeddings] --> H[FAISS vector store] --> J[RAG assistant]
    end

    subgraph APP[Application]
        direction LR
        I[FastAPI<br/>analytics, prediction, and RAG APIs] --> K[React dashboard] --> L[Recharts<br/>interactive visualizations]
    end

    D --> I
    E --> I
    J --> I
```

| Layer | Technology | Purpose |
|---|---|---|
| Data analysis | Python, Pandas, NumPy | Cleaning, statistics, feature preparation |
| Visualization | Matplotlib, Seaborn | 10+ analytical EDA charts |
| Machine learning | Scikit-learn | Linear Regression baseline and Random Forest salary prediction |
| Retrieval | LangChain, FAISS | Career-document retrieval, source citation, and roadmap context |
| Backend | FastAPI | Data APIs, analytics, prediction, chat, and roadmap generation |
| Frontend | React, Recharts, React Flow | Filters, dashboards, prediction, chat, and interactive roadmaps |
| Deployment | Docker, Render | Containerized backend and deployed dashboard |

---

## Key Findings

- **Experience years are the model's most influential input:** the Random Forest assigns it 56.4% of feature importance. Feature importance is not evidence of causation.
- **Country averages vary in this dataset:** the USA averages about **$133k**, compared with about **$43k** for India.
- **Role medians vary:** Data Analyst is lowest at about **$63k**, while Research Scientist is highest at about **$100k**.
- **Salaries are right-skewed:** the mean is about **$96.5k** and the median about **$87.5k**.
- **Salary-related outcomes are excluded from the model** to prevent leakage, including bonus, employee satisfaction, and job-security fields.

The saved evaluation metrics use a held-out test set of 18,000 records:

| Model | MAE (USD) | RMSE (USD) | R² |
|---|---:|---:|---:|
| Linear Regression | 11,795 | 15,001 | 0.883 |
| Random Forest | 9,440 | 12,080 | 0.924 |

<details>
<summary><b>View project methodology</b></summary>

1. Inspect schema, types, missing values, duplicates, and invalid records.
2. Clean the messy CSV and preserve a reproducible cleaned dataset.
3. Build at least 10 EDA visualizations using Matplotlib and Seaborn.
4. Use a baseline and Linear Regression; compare with Random Forest where suitable.
5. Use an 80/20 train/test split with preprocessing in a Scikit-learn pipeline.
6. Expose analytics and prediction results through FastAPI.
7. Retrieve trusted documents with LangChain and FAISS, and cite sources in answers.
8. Build the React interface and deploy both services on Render.

</details>

---

## Project Structure

```text
Career-Compass-AI/
├── backend/
│   ├── Data/                 # Source and cleaned job datasets
│   ├── Notebooks/            # Cleaning, EDA, and model-training notebooks
│   ├── faiss_index/          # Prebuilt document index
│   ├── knowledge/pdfs/       # Career and reference documents
│   ├── models/               # Salary model and evaluation metrics
│   ├── Dockerfile
│   ├── main.py               # FastAPI application
│   ├── roadmap.py
│   ├── rag.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── package.json
└── README.md
```

The backend serves the analytics, prediction, assistant, and roadmap APIs. The frontend is a
Vite-powered React application that consumes those APIs.

---

## Local Setup

### Requirements

- Python 3.12
- Node.js and npm
- Docker (optional, for running the backend as a container)
- A Groq API key for LLM-generated assistant responses and roadmaps

### 1. Clone the repository

```bash
git clone https://github.com/Muhammad-TalhaAmin/Career-Compass-AI.git
cd Career-Compass-AI
```

### 2. Start the backend

Create and activate a Python virtual environment, then install the backend dependencies:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item env.example .env
```

On macOS or Linux, use `python3.12 -m venv .venv`, activate with
`source .venv/bin/activate`, and copy the environment template with `cp env.example .env`.
Set `GROQ_API_KEY` in `backend/.env` to enable LLM-generated responses and roadmaps. Then,
from the `backend` directory, start the API:

```bash
uvicorn main:app --reload
```

The API is available at `http://127.0.0.1:8000`; interactive API documentation is at
`http://127.0.0.1:8000/docs`.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
```

Copy `frontend/.env.example` to `frontend/.env` (PowerShell: `Copy-Item .env.example .env`;
macOS/Linux: `cp .env.example .env`) and keep `VITE_API_URL` pointed at
`http://127.0.0.1:8000`. Start the development server:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The backend's
`ALLOWED_ORIGINS` must include the frontend origin; the supplied backend template allows
`http://localhost:5173`.

### Optional: Run the backend with Docker

From the repository root, create `backend/.env` from `backend/env.example`, set the
environment values, then build and run the backend:

```bash
docker build -t career-compass-api ./backend
docker run --rm --name career-compass-api --env-file backend/.env -p 8000:8000 career-compass-api
```

Do not commit either `.env` file or API keys. Only the example environment files belong in Git.

---

## Submission Links

| Submission item | Link |
|---|---|
| GitHub repository | [View repository](https://github.com/Muhammad-TalhaAmin/Career-Compass-AI) |
| Live dashboard | [Open CareerCompass AI](https://career-compass-ai-amn3.onrender.com) |

The hosted service may take a short time to wake after inactivity.

---

## Screenshots

<details open>
<summary><b>Dashboard preview</b></summary>

Open the [live dashboard](https://career-compass-ai-amn3.onrender.com) to view the current interface.

</details>

<details>
<summary><b>Salary predictor</b></summary>

Choose **Predict salary** in the live dashboard to try the predictor.

</details>

<details>
<summary><b>RAG assistant</b></summary>

Choose **Career assistant** in the live dashboard to explore answers with retrieved sources.

</details>

---

## Limitations

- The dataset is likely synthetic: balanced categories and flat yearly salaries may not represent real market behavior.
- Predictions are estimates for this dataset and should not be treated as compensation offers or career guarantees.
- Country, role, and experience patterns do not establish causation.
- Assistant responses are grounded in retrieved documents or dataset calculations; review cited
  sources and treat generated guidance as informational, not a guarantee.
