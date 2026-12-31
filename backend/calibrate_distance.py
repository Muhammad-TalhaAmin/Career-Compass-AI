"""Helps you choose RAG_MAX_DISTANCE: shows the best distance for in-scope vs out-of-scope questions."""
import warnings; warnings.filterwarnings("ignore")
from langchain_community.vectorstores import FAISS
from ingest import get_embeddings, INDEX_DIR

IN_SCOPE = [
    "What does a data scientist do?",
    "Which skills will matter most by 2032?",
    "Which jobs are growing fastest?",
    "How is AI changing jobs?",
    "Does remote work change salary in the dataset?",
]
OUT_OF_SCOPE = [
    "Who won the cricket world cup?",
    "What is the recipe for biryani?",
    "How do I fix my car engine?",
    "What is the capital of France?",
    "Tell me a joke about football",
]
store = FAISS.load_local(INDEX_DIR, get_embeddings(), allow_dangerous_deserialization=True)

def best(q):
    return store.similarity_search_with_score(q, k=1)[0][1]

for name, qs in [("IN SCOPE", IN_SCOPE), ("OUT OF SCOPE", OUT_OF_SCOPE)]:
    print(f"\n{name}")
    for q in qs:
        print(f"  {best(q):.3f}  {q}")
print("\nSet RAG_MAX_DISTANCE between the worst in-scope value and the best out-of-scope value.")
