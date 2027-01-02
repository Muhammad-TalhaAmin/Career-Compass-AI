"""Reads knowledge/*.md, splits into chunks, embeds, saves a FAISS index."""
import os, re
from pathlib import Path
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_community.document_loaders import PyPDFLoader
from pypdf import PdfReader

KNOWLEDGE_DIR = Path("knowledge")
INDEX_DIR = "faiss_index"
PDF_DIR = KNOWLEDGE_DIR / "pdfs"
# ---- WEF Future of Jobs Report 2027 (345 pages): choose text pages only ----
WEF_CORE = [
    (5, 8),                      # preface and key findings
    (10, 11),                    # introduction
    (12, 20),                    # trends driving business transformation
    (22, 25), (27, 30),          # jobs outlook (growing and declining roles)
    (34, 38), (42, 44), (46, 47), (49, 49),
    (53, 54), (57, 58), (60, 62),  # skills outlook and training
    (64, 64), (69, 69), (72, 73), (75, 75),  # job transitions
    (79, 79), (82, 84), (86, 96),
    (98, 99), (101, 102),        # workforce strategies, AI adoption, conclusion
]
WEF_PROFILES = [
    (244, 245),                  # Southern Asia region profile
    (281, 282),                  # Information and technology services industry
    (312, 313),                  # Communication and technology cluster
    (121, 122), (129, 130), (131, 132), (145, 146), (147, 148), (153, 154),
    (163, 164), (179, 180), (203, 204), (221, 222), (223, 224), (225, 226),
    # ^ economy profiles: Australia, Brazil, Canada, France, Germany, India,
    #   Japan, Netherlands, Singapore, UAE, UK, USA
]

PDF_INFO = {
    "WEF_Future_of_Jobs_Report_2027.pdf": {
        "title": "WEF Future of Jobs Report 2027",
        "source_url": "https://reports.weforum.org/docs/WEF_Future_of_Jobs_Report_2027.pdf",
        "pages": WEF_CORE + [(244, 245), (281, 282), (312, 313)],   # drop the country profiles,
    },
    "ai_index_2026_chapter_4_economy.pdf": {
        "title": "Stanford AI Index 2026, Chapter 4: Economy",
        "source_url": "https://hai.stanford.edu/ai-index/2026-ai-index-report",
        "pages": [(1, 4), (23, 23), (27, 27), (29, 30), (32, 32),
                  (34, 35), (39, 40), (42, 42), (44, 44), (49, 54)],
    },
    # Short documents: no "pages" key, so every page is indexed
    "technology_careers_rag_knowledge_base_2026.pdf": {
        "title": "Technology Careers Knowledge Base 2026",
        "source_url": "https://github.com/Muhammad-TalhaAmin/Career-Compass-AI/blob/main/backend/knowledge/pdfs/technology_careers_rag_knowledge_base_2026.pdf",
    },
    "US_ComputerScience.pdf": {
        "title": "BLS Occupational Outlook Handbook: Computer and Information Research Scientists",
        "source_url": "https://www.bls.gov/ooh/computer-and-information-technology/home.htm",
    },
    "US_Data_Scientists.pdf": {
        "title": "BLS Occupational Outlook Handbook: Data Scientists",
        "source_url": "https://www.bls.gov/ooh/math/data-scientists.htm?src_trk=em661b6554223363.981022152021289871&utm_source=chatgpt.com",
    },
        "UWB-Interview-Preperation-Guide.pdf": {
        "title": "University of Washington Bothell: Interview Preparation Guide",
        "source_url": "https://www.uwb.edu/career-services/wp-content/uploads/sites/41/2026/09/UWB-Interview-Preperation-Guide.pdf",
    },
        # ---- Pakistan job market ----
    "pk_pasha_skills_2025.pdf": {
        "title": "P@SHA Skills Survey 2025 (Pakistan IT industry)",
        "source_url": "https://www.pasha.org.pk/pasha-publication/skills-development/",
        "pages": [(9, 11), (13, 19), (21, 22), (26, 28), (30, 31)],
    },
    "pk_it_profile_2026.pdf": {
        "title": "Pakistan IT/ICT Sector Profile 2026",
        "source_url": "https://business.gov.pk/wp-content/uploads/2026/08/3.-Information-Technology-Sector-Profile-final.pdf",
        "pages": [(6, 10), (13, 13)],
    },
    "pk_job_ads_2023.pdf": {
        "title": "Pakistan IT Job Ads, 2023 LinkedIn data (preprint, not peer-reviewed)",
        "source_url": "https://doi.org/10.20944/preprints202609.0274.v2",
        "pages": [(6, 13), (15, 15)],
    },
    "pk_worldbank_2019.pdf": {
        "title": "World Bank: Pakistani Online Job Portal Analysis (2019, older data)",
        "source_url": "https://doi.org/10.1596/1813-9450-9063",
        "pages": [(2, 2), (12, 13), (15, 15), (22, 23), (31, 33), (35, 35)],
    },
}

def in_ranges(n, ranges):
    return any(a <= n <= b for a, b in ranges)

def load_pdfs():
    docs = []
    for path in sorted(PDF_DIR.glob("*.pdf")):
        info = PDF_INFO.get(path.name)
        if not info:
            print("skipping (add it to PDF_INFO):", path.name)
            continue
        ranges = info.get("pages", [(1, 10**6)])
        for page in PyPDFLoader(str(path)).load():
            n = page.metadata["page"] + 1          # n = PDF page number, as in your preview
            if in_ranges(n, ranges) and len(page.page_content.strip()) >= 150:
                docs.append(Document(page_content=page.page_content.strip(),
                    metadata={"title": info["title"], "source_url": info["source_url"],
                              "file": path.name, "page": n}))
    return docs
class LocalEmbeddings(Embeddings):
    """Small wrapper around fastembed (runs on your CPU, no API key needed).
    We use fastembed directly because LangChain's FastEmbedEmbeddings wrongly rejects
    fastembed 0.10.0 (it compares version numbers as text: "0.10.0" < "0.2.0")."""

    def __init__(self, model_name="BAAI/bge-small-en-v1.5"):
        from fastembed import TextEmbedding
        self.model = TextEmbedding(model_name=model_name)

    def embed_documents(self, texts):
        return [v.tolist() for v in self.model.embed(texts)]

    def embed_query(self, text):
        return next(iter(self.model.query_embed(text))).tolist()


def get_embeddings():
    return LocalEmbeddings()


def load_documents():
    docs = []
    for path in sorted(KNOWLEDGE_DIR.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        meta = {"title": path.stem, "source_url": "", "file": path.name}
        m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
        if m:                                   # read the title/source from the header
            for line in m.group(1).splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
            text = m.group(2)
        docs.append(Document(page_content=text.strip(), metadata=meta))
    return docs


def load_career_roles(pdf_path):
    """Read the role names from the career-family table in the source PDF."""
    reader = PdfReader(str(pdf_path))
    page = reader.pages[1]
    text = page.extract_text(extraction_mode="layout") or ""
    lines = text.splitlines()
    header = next(
        (line for line in lines if "Career family" in line and "Typical roles" in line and "Main purpose" in line),
        None,
    )
    if header is None:
        raise ValueError("The career-family role table could not be found in the knowledge-base PDF.")

    roles_start = header.index("Typical roles")
    purpose_start = header.index("Main purpose")
    role_rows = []
    current_row = []
    for line in lines[lines.index(header) + 1:]:
        if "Educational guide" in line or "Page 2" in line:
            break
        if not line.strip():
            if current_row:
                role_rows.append(" ".join(current_row))
                current_row = []
            continue
        role = line[roles_start:purpose_start].strip()
        if role:
            current_row.append(role)
    if current_row:
        role_rows.append(" ".join(current_row))

    raw_roles = [
        role.strip()
        for row in role_rows
        for role in re.split(r",\s*", row)
        if role.strip()
    ]
    labels = []
    for raw_role in raw_roles:
        words = re.sub(r"\s+", " ", raw_role).strip().title()
        words = re.sub(r"\bAi\b", "AI", words)
        words = re.sub(r"\bGenai\b", "GenAI", words)
        words = re.sub(r"\bMl\b", "ML", words)
        words = re.sub(r"\bBi\b", "BI", words)
        words = re.sub(r"\bQa\b", "QA", words)
        words = re.sub(r"\bDevops\b", "DevOps", words)
        words = re.sub(r"\s*/\s*", " / ", words)
        if words == "Software Developer" and "Software Engineer" in (
            reader.pages[22].extract_text() or ""
        ):
            words = "Software Engineer / Developer"
        if words:
            labels.append(words)
    if not labels:
        raise ValueError("No career roles were extracted from the knowledge-base PDF.")
    return labels


if __name__ == "__main__":
    docs = load_documents() + load_pdfs()
    splitter = RecursiveCharacterTextSplitter(chunk_size=600, chunk_overlap=80)
    chunks = splitter.split_documents(docs)
    print(f"{len(docs)} documents -> {len(chunks)} chunks")
    store = FAISS.from_documents(chunks, get_embeddings())
    store.save_local(INDEX_DIR)
    print("index saved to", INDEX_DIR)