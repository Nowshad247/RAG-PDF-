# PDF Summary Chat

Docker-first PDF summarization and RAG chat application built with Next.js, Payload CMS, FastAPI, PostgreSQL, Redis, RQ, and ChromaDB.

## Start

1. Copy the example environment file and update real credentials:

   ```bash
   cp .env.example .env
   ```

2. Update `PAYLOAD_SECRET`, database passwords, and Gemini model/API settings in `.env`.

3. Start all services:

   ```bash
   docker compose up -d --build
   ```

4. Open:
   - Application: http://localhost:3000
   - Payload admin: http://localhost:3000/admin
   - FastAPI health: http://localhost:8000/health
   - FastAPI docs: http://localhost:8000/docs

## Operations

```bash
docker compose ps
docker compose logs -f
docker compose down
docker compose up -d --build
```

Do not use `docker compose down -v`; it deletes named volumes and persistent application data.

## Environment

Keep secrets in `.env`, which is excluded by Git. The example file contains placeholders only. `GEMINI_EMBEDDING_MODEL` and `GEMINI_LLM_MODEL` must match currently available Gemini model IDs.

## Processing

Uploads are validated and saved to the persistent `uploads` volume. RQ workers extract text with PyMuPDF, chunk it, embed it through the configurable provider adapter, and store vectors in ChromaDB. Large-document summarization is completed from bounded chunk groups and stored in PostgreSQL.

## Security

- Payload owns user authentication and CMS access rules.
- FastAPI validates Payload JWTs and enforces document ownership.
- Chroma retrieval is filtered by both user ID and document ID.
- Uploads are limited by `MAX_UPLOAD_SIZE_MB`.
- API keys remain server-side.
- PDF text is treated as untrusted reference material.

The initial release rejects image-only or scanned PDFs because OCR is not included.
