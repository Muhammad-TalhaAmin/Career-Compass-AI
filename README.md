# CareerCompass AI

<div align="center">

**Explore the global AI & data job market, estimate salaries, and ask grounded career questions.**

[Live Dashboard](#submission-links) · [Features](#features) · [Architecture](#architecture) · [Setup](#local-setup) · [Results](#key-findings)

</div>

> **Semester Project:** Introduction to Data Science  
> **Student:** Muhammad Talha Amin  
> **Repository:** [Muhammad-TalhaAmin/Career-Compass-AI](https://github.com/Muhammad-TalhaAmin/Career-Compass-AI)

---

## Overview

CareerCompass AI is a full-stack data science project for exploring AI and data careers worldwide. It combines data cleaning, EDA, machine learning, interactive dashboards, and a source-citing RAG career assistant.

The dataset contains **90,000 records**, **35 columns**, **12 countries**, **8 job roles**, and records for **2020–2026**.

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
service and include the Vercel site origin in backend `ALLOWED_ORIGINS`; keep `GROQ_API_KEY`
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
| Machine learning | Scikit-learn | Linear Regression baseline and salary prediction |
| Retrieval | LangChain, FAISS | Career-document retrieval, source citation, and roadmap context |
| Backend | FastAPI | Data APIs, analytics, prediction, chat, and roadmap generation |
| Frontend | React, Recharts, React Flow | Filters, dashboards, prediction, chat, and interactive roadmaps |
| Deployment | Docker, Render | Containerized backend and hosted frontend/backend |

---

## Key Findings

- **Experience is the strongest legitimate salary driver:** average pay rises from about **$61k** for Entry roles to **$142k** for Lead roles.
- **Country matters:** the USA has the highest average in the dataset at about **$133k**, while India is about **$43k**.
- **Role matters moderately:** Data Analyst has the lowest median salary, around **$63k**, while Research Scientist is highest at around **$100k**.
- **Industry, work mode, company size, education, specialization, and year have little variation**—all differ by less than 3% on average.
- **Salaries are right-skewed:** mean = **$96.5k**, median = **$87.5k**.
- **Salary-related outcomes are excluded from the model** to prevent data leakage, including bonus, employee satisfaction, and job-security fields.
- The initial Linear Regression model achieved **R² = 0.88** on the test set.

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

## Current Project Structure

```text
Semester Project_IDS/
├── data_cleaning.ipynb
├── eda.ipynb
├── model_training.ipynb
├── guidlines.txt
├── Semester Project(IDS).pdf
└── Data/
    ├── global_ai_jobs_messy.csv
    ├── global_ai_jobs_cleaned.csv
    └── cleaned_global_ai_jobs_1.csv
```

The React frontend, FastAPI backend, RAG implementation, Docker configuration, and deployed demo should be added in later project folders.

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/Muhammad-TalhaAmin/Career-Compass-AI.git
cd Career-Compass-AI
cd "Semester Project_IDS"
```

### 2. Create a virtual environment

**Windows**

```powershell
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
```

**macOS/Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
```

### 3. Install notebook dependencies

```bash
pip install pandas numpy matplotlib seaborn scikit-learn jupyter
```

### 4. Open the notebooks

```bash
jupyter notebook
```

Run notebooks in this order:

1. `data_cleaning.ipynb`
2. `eda.ipynb`
3. `model_training.ipynb`

<details>
<summary><b>Future full-stack setup</b></summary>

After the backend and frontend are created, use separate environment files:

```text
backend/.env
frontend/.env
```

Never commit API keys or passwords. Add an `.env.example` file containing variable names only.

The final stack will support Docker-based local execution and separate Render services for the React static site and FastAPI web service.

</details>

---

## Submission Links

| Submission item | Link |
|---|---|
| GitHub repository | [View repository](https://github.com/Muhammad-TalhaAmin/Career-Compass-AI) |
| Live dashboard | **Add Render URL** |
| LinkedIn project post | **Add LinkedIn post URL** |

> The Render free tier may take time to wake up after inactivity. Numeric and career-assistant features should be tested after the backend is warm.

---

## Screenshots

<details open>
<summary><b>Dashboard preview</b></summary>

> Add a dashboard screenshot after deployment.

</details>

<details>
<summary><b>Salary predictor</b></summary>

> Add a screenshot showing a prediction, model metric, and limitation note.

</details>

<details>
<summary><b>RAG assistant</b></summary>

> Add a screenshot showing a cited answer and retrieved sources.

</details>

---

## Limitations

- The dataset is likely synthetic: balanced categories and flat yearly salaries may not represent real market behavior.
- Predictions are estimates for this dataset and should not be treated as compensation offers or career guarantees.
- MAE and RMSE should be reported alongside R² in the final model section.
- Country, role, and experience patterns do not establish causation.
- A RAG answer should disclose when information comes from a document versus a dataset calculation.

---

## Team and Academic Context

This is a team-friendly, individual-evaluation-ready semester project. Both team members should be able to explain the cleaning decisions, EDA findings, model pipeline, API endpoints, RAG retrieval, deployment, and source code.

---

## License

Add a license only if you want reuse permissions. Kaggle dataset terms and any source documents should be reviewed before redistribution.
