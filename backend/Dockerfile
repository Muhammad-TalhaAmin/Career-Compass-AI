FROM mirror.gcr.io/library/python:3.12-slim
WORKDIR /app
ENV FASTEMBED_CACHE_PATH=/app/model_cache

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# download the embedding model during the build, not at every startup
RUN python -c "from fastembed import TextEmbedding; TextEmbedding('BAAI/bge-small-en-v1.5')"

COPY . .
EXPOSE 8000
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]