import logging
from models.model import Thread, User, Document, DocumentStatus
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update
import uuid
from fastapi import status, HTTPException
from models import model as models

logger = logging.getLogger("docs_repository")


async def verify_detail(db: AsyncSession, user_id: uuid.UUID, thread_id: uuid.UUID | None):
    try:
        if thread_id is not None:
            result = await db.execute(
                select(models.Thread).where(
                    (models.Thread.id == thread_id) & (models.Thread.user_id == user_id)
                )
            )
            if not result.scalar_one_or_none():
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found")
        else:
            result = await db.execute(
                select(models.User).where(models.User.id == user_id)
            )
            if not result.scalar_one_or_none():
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Error: {e}")


async def doc_upload(
    db: AsyncSession,
    user_id: uuid.UUID,
    doc_id: uuid.UUID,
    file_name: str,
    file_path: str,
    thread_id: uuid.UUID | None = None,
):
    try:
        await verify_detail(db=db, user_id=user_id, thread_id=thread_id)
        new_dataset = Document(
            user_id=user_id,
            id=doc_id,
            filename=file_name,
            file_path=file_path,
            thread_id=thread_id,
            status=DocumentStatus.PROCESSING,
        )

        db.add(new_dataset)
        await db.commit()
        await db.refresh(new_dataset)
        return new_dataset
    except HTTPException:
        raise
    except Exception:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save dataset record.",
        )


async def update_doc_status(
    db: AsyncSession,
    doc_id: uuid.UUID,
    doc_status: DocumentStatus = DocumentStatus.READY,
    chunk_count: int | None = None,
):
    try:
        values: dict = {"status": doc_status}
        if chunk_count is not None:
            values["chunk_count"] = chunk_count

        await db.execute(
            update(models.Document)
            .where(models.Document.id == doc_id)
            .values(**values)
        )
        await db.commit()
    except Exception:
        await db.rollback()
        logger.exception("Failed to update status for doc_id=%s", doc_id)


async def list_user_docs(
    db: AsyncSession,
    user_id: uuid.UUID,
    thread_id: uuid.UUID | None = None,
) -> list[Document]:
    stmt = select(models.Document).where(models.Document.user_id == user_id)
    if thread_id is not None:
        stmt = stmt.where(
            (models.Document.thread_id == thread_id)
            | (models.Document.thread_id.is_(None))
        )
    stmt = stmt.order_by(models.Document.created_at.desc())
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_user_doc(
    db: AsyncSession,
    doc_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Document:
    result = await db.execute(
        select(models.Document).where(
            (models.Document.id == doc_id) & (models.Document.user_id == user_id)
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return doc


async def delete_user_doc(
    db: AsyncSession,
    doc_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Document:
    doc = await get_user_doc(db=db, doc_id=doc_id, user_id=user_id)
    await db.delete(doc)
    await db.commit()
    return doc