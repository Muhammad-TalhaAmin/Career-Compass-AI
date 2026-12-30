import sys
from langchain_community.document_loaders import PyPDFLoader

for page in PyPDFLoader(sys.argv[1]).load():
    text = page.page_content
    letters = sum(c.isalpha() for c in text)
    share = letters / max(len(text), 1)           # high share = mostly words
    n = page.metadata["page"] + 1
    print(f"p{n:>3} | {len(text):>5} chars | {share:.0%} letters | {text[:90]!r}")