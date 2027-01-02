import ingest
from langchain_community.vectorstores import FAISS

store = FAISS.load_local("faiss_index", ingest.get_embeddings(), allow_dangerous_deserialization=True)
for q in ["How can I start freelancing from Pakistan?",
          "How can I find an internship as a CS student?",
          "What is the starting salary of a software engineer in Pakistan?"]:
    print("\n" + q)
    for d, score in store.similarity_search_with_score(q, k=6):
        print(round(float(score), 2), d.metadata["file"], d.metadata.get("page", ""))