import fitz

from app.config import settings


def extract_pages(file_path: str) -> list[dict]:
    pages = []
    with fitz.open(file_path) as pdf:
        for index, page in enumerate(pdf, start=1):
            text = " ".join((page.get_text("text") or "").split())
            if text:
                pages.append({"page_number": index, "text": text})
    if not pages:
        raise ValueError("No extractable text found. Scanned or image-only PDFs are not supported in this release.")
    return pages


def chunk_pages(pages: list[dict]) -> list[dict]:
    chunk_size = settings.CHUNK_SIZE
    overlap = settings.CHUNK_OVERLAP
    chunks = []
    chunk_index = 0

    for page in pages:
        text = page["text"]
        start = 0
        while start < len(text):
            end = min(start + chunk_size, len(text))
            chunks.append({
                "text": text[start:end],
                "page_number": page["page_number"],
                "chunk_index": chunk_index,
            })
            chunk_index += 1
            if end == len(text):
                break
            start = end - overlap
    return chunks
