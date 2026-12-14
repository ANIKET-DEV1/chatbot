import asyncio
import uuid
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from ai.rag.vectorstore import vector_store


def _load_and_split(file_path: str, user_id: uuid.UUID, doc_id: uuid.UUID, filename: str):
    loader = PyPDFLoader(file_path)
    docs = loader.load()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=100,
    )
    chunks = splitter.split_documents(docs)

    valid_chunks = [c for c in chunks if c.page_content.strip()]
    if not valid_chunks:
        return [], []

    ids = []
    for i, chunk in enumerate(valid_chunks):
        chunk.metadata.update({
            "user_id": str(user_id),
            "doc_id": str(doc_id),
            "filename": filename,
        })
        ids.append(f"{doc_id}_{i}")

    return valid_chunks, ids


async def ingest_pdf(
    file_path: str,
    user_id: uuid.UUID,
    doc_id: uuid.UUID,
    filename: str,
) -> int:
    
    chunks, ids = await asyncio.to_thread(_load_and_split, file_path, user_id, doc_id, filename)
    if not chunks:
        raise ValueError("No readable text found in PDF (it may be scanned/image-only).")

    await vector_store.aadd_documents(documents=chunks, ids=ids)
    return len(chunks)

