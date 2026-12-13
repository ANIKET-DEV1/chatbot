import logging
import os
import uuid
from pathlib import Path
import aiofiles
from fastapi import UploadFile, HTTPException, status
from config.config import get_storage_config
from sqlalchemy.ext.asyncio import AsyncSession
from database.database import AsyncSessionLocal
from repository.docs_repository import (
    doc_upload,
    update_doc_status,
    get_user_doc,
    delete_user_doc,
    DocumentStatus,
)
from ai.rag.rag_workflow import ingest_pdf
from ai.rag.vectorstore import vector_store

logger = logging.getLogger("document_handler")
ALLOWED_EXTENSIONS = ["pdf"]


class DocumenthandlerService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.config = get_storage_config()

    async def store(
        self,
        file: UploadFile,
        user_id: uuid.UUID,
        thread_id: uuid.UUID | None = None,
    ):
        parts = (file.filename or "").rsplit(".", 1)
        if len(parts) < 2 or parts[-1].lower() not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file type. Allowed: pdf",
            )

        ext = parts[-1].lower()
        content = await file.read()
        doc_id = uuid.uuid4()
        unique_filename = f"{doc_id}.{ext}"

        saved_path = await self._save_local(content, unique_filename, user_id)
        try:
            result = await doc_upload(
                db=self.db,
                user_id=user_id,
                doc_id=doc_id,
                thread_id=thread_id,
                file_name=file.filename or unique_filename,
                file_path=saved_path,
            )
        except Exception:
            self._delete_file(saved_path)
            raise

        return {
            "doc_id": result.id,
            "file_path": result.file_path,
            "filename": result.filename,
            "status": result.status,
        }

    @staticmethod
    async def process_document_bg(
        doc_id: uuid.UUID, user_id: uuid.UUID, file_path: str, filename: str
    ):
        async with AsyncSessionLocal() as db:
            try:
                chunk_count = await ingest_pdf(file_path, user_id, doc_id, filename)
                await update_doc_status(
                    db, doc_id, doc_status=DocumentStatus.READY, chunk_count=chunk_count
                )
            except Exception:
                logger.exception("Failed to ingest doc_id=%s", doc_id)
                await update_doc_status(db, doc_id, doc_status=DocumentStatus.FAILED)

    async def _save_local(
        self, content: bytes, unique_filename: str, user_id: uuid.UUID
    ) -> str:
        user_folder = Path(self.config["LOCAL_STORAGE_DIR"]) / str(user_id)
        user_folder.mkdir(parents=True, exist_ok=True)
        target = user_folder / unique_filename

        async with aiofiles.open(target, "wb") as f:
            await f.write(content)
        return str(target)

    def _delete_file(self, file_path: str):
        if os.path.exists(file_path):
            os.remove(file_path)

    async def delete(self, doc_id: uuid.UUID, user_id: uuid.UUID):
        doc = await get_user_doc(db=self.db, doc_id=doc_id, user_id=user_id)
        await vector_store.adelete(
            where={"$and": [{"user_id": str(user_id)}, {"doc_id": str(doc_id)}]}
        )
        self._delete_file(doc.file_path)
        await delete_user_doc(db=self.db, doc_id=doc_id, user_id=user_id)
        return {"message": "Document deleted", "doc_id": doc_id}