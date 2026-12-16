import fitz

from app.database import SessionLocal
from app.models import Document, DocumentSummary
from app.pdf_processor import extract_pages, chunk_pages
from app.rag import store_chunks, delete_document_vectors
from app.providers import get_llm_provider


def process_document(document_id: str) -> None:
    db = SessionLocal()
    try:
        document = db.get(Document, document_id)
        if not document:
            return
        document.status = "processing"
        document.error_message = None
        db.commit()

        delete_document_vectors(document_id)
        pages = extract_pages(document.file_path)
        chunks = chunk_pages(pages)

        import asyncio
        asyncio.run(store_chunks(document_id, document.user_id, document.original_file_name, chunks))

        llm = get_llm_provider()
        content = "\n\n".join(chunk["text"] for chunk in chunks[:20])
        prompt = (
            "Summarize the following PDF content in concise sections. "
            "Use only the supplied text, identify key points, conclusions, and note uncertainty.\n\n"
            f"PDF CONTENT:\n{content[:18000]}"
        )
        summary = asyncio.run(llm.generate(prompt))

        existing = db.query(DocumentSummary).filter_by(document_id=document_id).first()
        if existing:
            existing.summary = summary
            existing.key_points = []
            existing.model = llm.__class__.__name__
        else:
            db.add(DocumentSummary(
                document_id=document_id,
                user_id=document.user_id,
                summary=summary,
                key_points=[],
                model=llm.__class__.__name__,
            ))

        with fitz.open(document.file_path) as pdf:
            document.page_count = pdf.page_count
        document.status = "completed"
        db.commit()
    except Exception as exc:
        db.rollback()
        document = db.get(Document, document_id)
        if document:
            document.status = "failed"
            document.error_message = str(exc)[:2000]
            db.commit()
    finally:
        db.close()

