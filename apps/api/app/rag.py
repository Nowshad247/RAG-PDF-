import chromadb

from app.config import settings
from app.providers import get_embedding_provider


def get_collection():
    host = settings.CHROMA_URL.removeprefix("http://").removeprefix("https://")
    secure = settings.CHROMA_URL.startswith("https://")
    if ":" in host:
        hostname, port = host.rsplit(":", 1)
    else:
        hostname, port = host, "8000"
    client = chromadb.HttpClient(host=hostname, port=int(port), ssl=secure)
    return client.get_or_create_collection(settings.CHROMA_COLLECTION)


async def store_chunks(document_id: str, user_id: str, file_name: str, chunks: list[dict]) -> None:
    if not chunks:
        return
    provider = get_embedding_provider()
    vectors = await provider.embed([chunk["text"] for chunk in chunks])
    collection = get_collection()
    collection.upsert(
        ids=[f"{document_id}:{chunk['chunk_index']}" for chunk in chunks],
        embeddings=vectors,
        documents=[chunk["text"] for chunk in chunks],
        metadatas=[{
            "user_id": str(user_id),
            "document_id": str(document_id),
            "page_number": int(chunk["page_number"]),
            "chunk_index": int(chunk["chunk_index"]),
            "file_name": file_name,
        } for chunk in chunks],
    )


async def retrieve(document_id: str, user_id: str, question: str) -> list[dict]:
    provider = get_embedding_provider()
    query_vector = (await provider.embed([question]))[0]
    collection = get_collection()
    result = collection.query(
        query_embeddings=[query_vector],
        n_results=settings.RAG_TOP_K,
        where={"$and": [{"document_id": str(document_id)}, {"user_id": str(user_id)}]},
        include=["documents", "metadatas", "distances"],
    )

    passages = []
    for document, metadata, distance in zip(
        result.get("documents", [[]])[0],
        result.get("metadatas", [[]])[0],
        result.get("distances", [[]])[0],
    ):
        if distance <= settings.RAG_DISTANCE_THRESHOLD:
            passages.append({"text": document, "metadata": metadata, "distance": distance})
    return passages


def delete_document_vectors(document_id: str) -> None:
    collection = get_collection()
    collection.delete(where={"document_id": str(document_id)})
