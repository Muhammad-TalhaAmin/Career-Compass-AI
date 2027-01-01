"""Career roadmaps generated only from the technology-careers knowledge-base PDF."""
import json
import logging
import re
from urllib.parse import urlparse

from ingest import load_career_roles
from rag import get_llm

logger = logging.getLogger(__name__)
CAREER_GUIDE_FILE = "technology_careers_rag_knowledge_base_2026.pdf"
ROADMAP_PROMPT = """You create educational career roadmaps using only the supplied excerpts.
Return one valid JSON object, without markdown, with this shape:
{"summary":"short role-specific overview","stages":[{"id":"lowercase-kebab-id","title":"stage title","type":"foundation|skill|tool|project|milestone","description":"specific explanation grounded in the excerpts","prerequisites":["earlier-stage-id"],"project_suggestions":["practical project"],"resource_urls":["exact URL from excerpts"],"source_ids":[1]}]}
Create 5 to 8 role-specific stages in a sensible dependency order. Adapt stages to this role; do not force unrelated technologies or a generic sequence. Include foundational prerequisites, role-specific skills/tools, practice or portfolio evidence, and job-readiness where supported. Make project suggestions specific to the role. Connect each stage after the first to one or more earlier stages. Only use resource URLs and source IDs present in the excerpts. Do not invent learning durations, mandatory certifications, hiring guarantees, or claims absent from the source. Keep descriptions concise and the summary to 12-18 words. Cite sources using the supplied integer IDs."""


def _clean_generated_text(value, max_length):
    text = re.sub(r"【\s*\d+[^】]*】|\[\d+\]", "", value)
    return re.sub(r"\s+", " ", text).strip()[:max_length]


class RoadmapServiceError(Exception):
    def __init__(self, status_code, detail):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


class CareerRoadmapService:
    def __init__(self, rag, source_pdf):
        self.rag = rag
        self.roles = load_career_roles(source_pdf)

    def generate(self, role):
        canonical_role = next((item for item in self.roles if item.casefold() == role.casefold()), None)
        if canonical_role is None:
            raise RoadmapServiceError(422, "Choose a career role listed in the knowledge-base document.")
        if self.rag is None:
            raise RoadmapServiceError(503, "The knowledge base is not available. Run ingest.py first.")

        query_sets = [
            (
                f"{canonical_role} role responsibilities skills tools learning roadmap prerequisites "
                "portfolio projects employer interview preparation",
                10,
            ),
            (f"{canonical_role} practical exercises portfolio projects and job preparation", 5),
            (
                f"official learning resources for {canonical_role} programming data cloud AI software security",
                5,
            ),
            ("shared technology career foundations programming databases software delivery communication", 3),
        ]
        documents = {}
        for query, limit in query_sets:
            for document, distance in self.rag.retrieve_from_file(
                query, CAREER_GUIDE_FILE, k=24
            )[:limit]:
                key = (document.metadata.get("page"), document.page_content)
                previous = documents.get(key)
                if previous is None or distance < previous[1]:
                    documents[key] = (document, distance)

        ranked = sorted(documents.values(), key=lambda item: item[1])[:12]
        if not ranked:
            raise RoadmapServiceError(
                404, "The knowledge base has no relevant passages for this role."
            )
        sources = self.rag._sources(ranked)
        context = "\n\n".join(
            f"[{source['id']}] (page {source['page']}) {document.page_content.strip()}"
            for source, (document, _) in zip(sources, ranked)
        )

        llm = get_llm(max_tokens=1600)
        if llm is None:
            raise RoadmapServiceError(
                503, "The AI model is not configured on the server (missing API key)."
            )
        if not self.rag.limiter.allow():
            raise RoadmapServiceError(
                429, "Too many AI requests right now. Please wait a minute and try again."
            )

        try:
            reply = llm.invoke(
                [
                    ("system", ROADMAP_PROMPT),
                    ("human", f"Selected career: {canonical_role}\n\nSource excerpts:\n{context}"),
                ]
            )
            content = reply.content if isinstance(reply.content, str) else str(reply.content)
            match = re.search(r"\{.*\}", content, re.DOTALL)
            if not match:
                raise ValueError("The model response did not contain a JSON object.")
            generated = json.loads(match.group())
            result = self._validate_output(generated, sources, ranked, canonical_role)
        except RoadmapServiceError:
            raise
        except Exception as error:
            logger.exception("Career roadmap generation failed for role %s", canonical_role)
            raise RoadmapServiceError(
                502, "The AI service could not produce a valid grounded roadmap. Please regenerate."
            ) from error
        return result

    def _validate_output(self, generated, sources, ranked, role):
        if not isinstance(generated, dict) or not isinstance(generated.get("stages"), list):
            raise ValueError("Roadmap output must contain a stages list.")
        stages = generated["stages"]
        if not 5 <= len(stages) <= 8:
            raise ValueError("Roadmap output must contain between 5 and 8 stages.")

        valid_types = {"foundation", "skill", "tool", "project", "milestone"}
        valid_source_ids = {source["id"] for source in sources}
        allowed_urls = {
            url
            for document, _ in ranked
            for url in re.findall(r"https?://[^\s<>\"')\]]+", document.page_content)
        }
        normalized = []
        seen_ids = set()
        for index, stage in enumerate(stages):
            if not isinstance(stage, dict):
                raise ValueError("Every roadmap stage must be an object.")
            stage_id = stage.get("id")
            title = stage.get("title")
            description = stage.get("description")
            stage_type = stage.get("type")
            if (
                not isinstance(stage_id, str)
                or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", stage_id)
                or stage_id in seen_ids
                or not isinstance(title, str)
                or not title.strip()
                or not isinstance(description, str)
                or not description.strip()
                or stage_type not in valid_types
            ):
                raise ValueError("A roadmap stage is missing valid required fields.")
            seen_ids.add(stage_id)

            prerequisites = stage.get("prerequisites", [])
            if not isinstance(prerequisites, list):
                raise ValueError("Stage prerequisites must be a list.")
            earlier_ids = {item["id"] for item in normalized}
            prerequisites = [
                item for item in prerequisites
                if isinstance(item, str) and item in earlier_ids
            ]
            if index and not prerequisites:
                prerequisites = [normalized[-1]["id"]]

            source_ids = stage.get("source_ids", [])
            if not isinstance(source_ids, list):
                source_ids = []
            source_ids = [
                item for item in source_ids
                if isinstance(item, int) and item in valid_source_ids
            ]
            if not source_ids:
                source_ids = [sources[min(index, len(sources) - 1)]["id"]]

            project_suggestions = stage.get("project_suggestions", [])
            if not isinstance(project_suggestions, list):
                project_suggestions = []
            resource_urls = stage.get("resource_urls", [])
            if not isinstance(resource_urls, list):
                resource_urls = []
            normalized.append({
                "id": stage_id,
                "title": _clean_generated_text(title, 100),
                "type": stage_type,
                "description": _clean_generated_text(description, 600),
                "prerequisites": prerequisites,
                "project_suggestions": [
                    item.strip()[:240] for item in project_suggestions
                    if isinstance(item, str) and item.strip()
                ][:4],
                "resource_urls": [
                    item for item in resource_urls
                    if isinstance(item, str) and item in allowed_urls
                ][:4],
                "source_ids": source_ids,
            })

        for index, stage in enumerate(normalized, 1):
            stage["number"] = index

        learning_resources = []
        seen_urls = set()
        for document, _ in ranked:
            lines = [line.strip(" •-\t") for line in document.page_content.splitlines() if line.strip()]
            for line_index, line in enumerate(lines):
                for url in re.findall(r"https?://[^\s<>\"')\]]+", line):
                    url = url.rstrip(".,;")
                    if url in seen_urls or url not in allowed_urls:
                        continue
                    seen_urls.add(url)
                    label = lines[line_index - 1] if line_index else urlparse(url).netloc
                    learning_resources.append({
                        "title": label[:120],
                        "url": url,
                    })

        return {
            "role": role,
            "summary": " ".join(
                _clean_generated_text(
                    generated.get("summary", "")
                    if isinstance(generated.get("summary", ""), str) else "",
                    300,
                ).split()[:18]
            ),
            "stages": normalized,
            "learning_resources": learning_resources[:12],
            "sources": sources,
        }
