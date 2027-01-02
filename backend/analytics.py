"""Rule-based router + analytics answers computed live from the dataset (no LLM, no guessing)."""
import re

ALIASES = {
    "country": {"USA": ["united states", "america", "usa"],
                "UK": ["united kingdom", "britain", "uk"],
                "UAE": ["united arab emirates", "emirates", "uae"]},
    "experience_level": {"Entry": [r"entry(?:[- ]level)?", "junior", "fresher"],
                         "Mid": [r"mid(?:[- ]level)?"], "Senior": ["senior"], "Lead": ["lead"]},
    "work_mode": {"Onsite": [r"on[- ]?site"]},
}
DIM_WORDS = {
    "country": r"countr(?:y|ies)",
    "job_role": r"(?:job )?roles?|jobs?|positions?|titles?",
    "industry": r"industr(?:y|ies)",
    "ai_specialization": r"speciali[sz]ations?|fields?",
    "company_size": r"company sizes?",
    "work_mode": r"work modes?",
    "experience_level": r"experience(?: levels?)?|levels?",
    "education_required": r"education(?: levels?)?|degrees?",
}
DIM_LABEL = {"country": "country", "job_role": "job role", "industry": "industry",
             "ai_specialization": "AI specialization", "company_size": "company size",
             "work_mode": "work mode", "experience_level": "experience level",
             "education_required": "education level"}

KNOW_OVERRIDE = re.compile(r"\b(report|wef|world economic forum|stanford|ai index|forecast|according to|skills?|by 20[2-3]\d)\b")
SALARY_WORDS = re.compile(r"\b(salary|salaries|pay|pays|paid|paying|earn|earns|earning|compensation|bonus|dataset|data set|records|rows|postings)\b")
METRIC = re.compile(r"\b(average|mean|median|how many|number of|count|total|highest|lowest|most|least|top|best|worst|maximum|minimum|range)\b")
SUPER_HI = re.compile(r"\b(most|highest|best|top|maximum|max|best-paid|highest-paying)\b")
SUPER_LO = re.compile(r"\b(lowest|least|worst|minimum|min|lowest-paying)\b")
COMPARE = re.compile(r"\b(change|affect|impact|differ|difference|differencesless|less|more|compare|comparison|versus|vs|matter|influence|by)\b")
COUNT = re.compile(r"\b(how many|number of|count)\b")

SOURCE = {"title": "Dataset analytics (computed live from the cleaned dataset)",
          "source_url": "https://doi.org/10.34740/KAGGLE/DSV/14943248", "page": None, "snippet": ""}


def _money(v):
    return f"${v:,.0f}"


def detect_filters(q, options):
    """Find dataset values mentioned in the question (one value per category)."""
    found, cands = {}, []
    for dim, values in options.items():
        if dim == "year":
            continue
        for v in values:
            pats = [re.escape(v.lower()) + "s?"] + ALIASES.get(dim, {}).get(v, [])
            cands.append((dim, v, pats))
    cands.sort(key=lambda c: -len(c[1]))               # longest names first
    for dim, v, pats in cands:
        m = re.search(r"\b(?:" + "|".join(pats) + r")\b", q)
        if m and dim not in found:
            found[dim] = v
            q = q[:m.start()] + " " * (m.end() - m.start()) + q[m.end():]   # mask it
    ym = re.search(r"\b(20[12]\d)\b", q)
    if ym and int(ym.group(1)) in options.get("year", []):
        found["year"] = int(ym.group(1))
    return found


def _unknown_place(question, options, filters):
    """'salary in Pakistan' -> the dataset has no such country."""
    if "country" in filters:
        return None
    known = {v.lower() for dim, vals in options.items() if dim != "year" for v in vals}
    for tok in re.findall(r"\bin ([A-Z][A-Za-z]+)\b", question):
        if tok.lower() not in known and tok not in {"AI", "ML", "NLP", "LLM", "The"}:
            return tok
    return None


def _apply(df, filters):
    out = df
    for dim, v in filters.items():
        out = out[out[dim] == v]
    return out


def _scope(filters):
    return " for " + ", ".join(str(v) for v in filters.values()) if filters else ""


def try_answer(question, df, options):
    """Return an answer dict if this is a data question, else None (-> use RAG)."""
    q = question.lower()
    if KNOW_OVERRIDE.search(q):
        return None
    filters = detect_filters(q, options)
    dim_word = next((d for d, rx in DIM_WORDS.items()
                     if d not in filters and re.search(r"\b(?:" + rx + r")\b", q)), None)
    if not SALARY_WORDS.search(q):
        return None
    if not (METRIC.search(q) or filters or dim_word):
        return None

    unknown = _unknown_place(question, options, filters)
    if unknown:
        return {"route": "analytics", "sources": [SOURCE], "data": None,
                "answer": f"The dataset has no records for {unknown}. It covers these countries: "
                          f"{', '.join(options['country'])}."}

    data = _apply(df, filters)
    if data.empty:
        return {"route": "analytics", "sources": [SOURCE], "data": None,
                "answer": "No records in the dataset match that combination."}
    stat = "median" if "median" in q else "mean"
    stat_word = "median" if stat == "median" else "average"
    n = len(data)

    # 1) ranking or comparison across the groups of one category
    group_dim = dim_word
    versus = re.search(r"\b(pay|pays|paid|earn|earns) (less|more)\b", q)
    if (group_dim is None or versus) and filters and COMPARE.search(q) and not SUPER_HI.search(q) and not SUPER_LO.search(q):
        group_dim = next(iter(filters))
        data = _apply(df, {k: v for k, v in filters.items() if k != group_dim})
    if group_dim and (SUPER_HI.search(q) or SUPER_LO.search(q) or COMPARE.search(q) or METRIC.search(q)):
        g = getattr(data.groupby(group_dim)["salary_usd"], stat)().round(0)
        g = g.sort_values(ascending=bool(SUPER_LO.search(q) and not SUPER_HI.search(q)))
        label = DIM_LABEL[group_dim]
        if SUPER_HI.search(q) or SUPER_LO.search(q):
            top = ", ".join(f"{k} ({_money(v)})" for k, v in g.head(3).items())
            word = "highest" if not (SUPER_LO.search(q) and not SUPER_HI.search(q)) else "lowest"
            ans = (f"Top 3 by {word} {stat_word} salary{_scope({k: v for k, v in filters.items() if k != group_dim})}: "
                   f"{top}. (Based on {len(data):,} records; grouped by {label}.)")
        else:
            rows = "; ".join(f"{k}: {_money(v)}" for k, v in g.sort_values(ascending=False).items())
            ans = f"{stat_word.capitalize()} salary by {label}{_scope({k: v for k, v in filters.items() if k != group_dim})}: {rows}."
        return {"route": "analytics", "sources": [SOURCE], "answer": ans,
                "data": {"labels": [str(i) for i in g.index], "values": [float(v) for v in g.values], "group_by": group_dim}}

    # 2) a single statistic
    if COUNT.search(q):
        return {"route": "analytics", "sources": [SOURCE], "data": None,
                "answer": f"There are {n:,} records in the dataset{_scope(filters)}."}
    value = getattr(data["salary_usd"], stat)()
    return {"route": "analytics", "sources": [SOURCE], "data": None,
            "answer": f"The {stat_word} salary{_scope(filters)} in the dataset is {_money(value)} (based on {n:,} records)."}

def interpret(result):
    data = result.get("data") if result else None
    if not data or len(data["values"]) < 2:
        return result
    pairs = sorted(zip(data["labels"], data["values"]), key=lambda p: p[1])
    (low, lv), (high, hv) = pairs[0], pairs[-1]
    gap = (hv - lv) / lv * 100
    label = DIM_LABEL[data["group_by"]]
    if gap < 5:
        note = f"the difference is small ({gap:.1f}%), so {label} alone makes little difference to salary here."
    else:
        note = f"{high} is highest at {_money(hv)}, {gap:.0f}% above {low}, the lowest at {_money(lv)}."
    result["answer"] += f"\n\nWhat this means: {note} This is a pattern in the data, not proof of cause."
    return result