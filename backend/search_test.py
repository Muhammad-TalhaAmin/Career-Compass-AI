import sys
from langchain_community.vectorstores import FAISS
from ingest import get_embeddings, INDEX_DIR
import warnings
warnings.filterwarnings("ignore")
store = FAISS.load_local(INDEX_DIR, get_embeddings(), allow_dangerous_deserialization=True)
query = " ".join(sys.argv[1:]) or "What skills does a machine learning engineer need?"
for doc, score in store.similarity_search_with_score(query, k=3):
    print(f"\n[{score:.3f}] {doc.metadata['title']}  ({doc.metadata['source_url']})")
    print(doc.page_content[:300].replace("\n", " "))
