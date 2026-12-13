import uuid
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from config.deps import get_current_user
from database.session import get_db
from repository.docs_repository import get_user_doc, list_user_docs
from service.DocumenthandlerService import DocumenthandlerService

docs = APIRouter(prefix="/api/docs", tags=["Documents"])


@docs.post("/upload", status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    thread_id: uuid.UUID | None = Form(default=None),
    user_id: uuid.UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    handler = DocumenthandlerService(db)
    saved = await handler.store(file=file, user_id=user_id, thread_id=thread_id)

    background_tasks.add_task(
        DocumenthandlerService.process_document_bg,
        saved["doc_id"],
        user_id,
        saved["file_path"],
        saved["filename"],
    )

    return {
        "doc_id": saved["doc_id"],
        "filename": saved["filename"],
        "status": saved["status"],
    }


@docs.get("/")
async def get_documents(
    thread_id: uuid.UUID | None = None,
    user_id: uuid.UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items = await list_user_docs(db=db, user_id=user_id, thread_id=thread_id)
    return [
        {
            "doc_id": doc.id,
            "thread_id": doc.thread_id,
            "filename": doc.filename,
            "status": doc.status,
            "chunk_count": doc.chunk_count,
            "created_at": doc.created_at,
        }
        for doc in items
    ]


@docs.get("/{doc_id}")
async def get_document_status(
    doc_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    doc = await get_user_doc(db=db, doc_id=doc_id, user_id=user_id)
    return {
        "doc_id": doc.id,
        "thread_id": doc.thread_id,
        "filename": doc.filename,
        "status": doc.status,
        "chunk_count": doc.chunk_count,
        "created_at": doc.created_at,
    }


@docs.delete("/{doc_id}")
async def remove_document(
    doc_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    handler = DocumenthandlerService(db)
    return await handler.delete(doc_id=doc_id, user_id=user_id)
