from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc,asc
import uuid
from datetime import datetime
from fastapi import status,HTTPException
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import model as models
from schemas.chat_schemas import MessageIn,ThreadOut,MessageOut

async def add_new_thread(db:AsyncSession,user_id:uuid.UUID,thread_id:uuid.UUID,thread_title:str)->ThreadOut:
    try:
        valid_data=await db.execute(
            select(models.User).where(
                user_id==models.User.id
            ))
        user=valid_data.scalar()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        thread = models.Thread(
            user_id=user_id,
            id=thread_id,
            title=thread_title
        )
        db.add(thread)
        await db.commit()
        await db.refresh(thread)

        return ThreadOut(
            id=thread_id,
            title=thread_title
        )
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail=f"Error: {e}")

async def store_message(db:AsyncSession ,
                        message_input:MessageIn,
                        user_id:uuid.UUID):
    try:
            valid_data=await db.execute(
                select(models.Thread).where(
                    (models.Thread.user_id == user_id) &
                    (message_input.thread_id == models.Thread.id
                )))
            thread=valid_data.scalar()
            if not thread:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No Conversation found!")
            message = models.Message(
                thread_id=message_input.thread_id,
                role=message_input.role,
                content=message_input.content,
                checkpoint=message_input.checkpoint
            )
            db.add(message)
            await db.commit()
            await db.refresh(message)
    
            return {
                 "message_id":message.id,
                 "content":message.content,
                 "checkpoint":message.checkpoint,
                 "create_at":message.created_at
            }
    except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail=f"Error: {e}")

async def load_message(db:AsyncSession,
                       thread_id:uuid.UUID,
                       user_id:uuid.UUID,
                        before: datetime|None = None):
    try:
        query=(select(models.Message)
            .join(models.Thread, models.Message.thread_id == models.Thread.id)
            .where(
                (models.Message.thread_id == thread_id)
                & (models.Thread.user_id == user_id)
            )
        )
        if before is not None:
            query = query.where(models.Message.created_at < before)

        query = query.order_by(desc(models.Message.created_at)).limit(31)

        result=await db.execute(query)  
        rows = result.scalars().all()
        has_more = len(rows) > 30

        messages = rows[:30][::-1]

        return {
            "message":[MessageOut.model_validate(m) for m in messages],
            "pagination":{
            "last_created_at":messages[0].created_at if messages else None,
            "has_more": has_more
            }
        }
    
    except Exception as e:
        raise  HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail=f"Error: {e}")

async def load_threads(db:AsyncSession,user_id:uuid.UUID):
    try:
        query=(select(models.Thread)
               .where(models.Thread.user_id==user_id)
               .order_by(desc(models.Thread.updated_at))
        )
        result=await db.execute(query)
        rows = result.scalars().all()
        if not rows:
            return {'conversation':
                0
            }
        return {
             'conversation': [ThreadOut.model_validate(t) for t in rows]
            }
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,detail=f"Error occured: {e}")


async def update_thread_title(
    db: AsyncSession,
    thread_id: uuid.UUID,
    user_id: uuid.UUID,
    title: str,
) -> ThreadOut:
    try:
        result = await db.execute(
            select(models.Thread).where(
                (models.Thread.id == thread_id) & (models.Thread.user_id == user_id)
            )
        )
        thread = result.scalar_one_or_none()
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found",
            )
        thread.title = title.strip()
        await db.commit()
        await db.refresh(thread)
        return ThreadOut.model_validate(thread)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error occured: {e}",
        )


async def delete_thread(
    db: AsyncSession,
    thread_id: uuid.UUID,
    user_id: uuid.UUID,
) -> bool:
    try:
        result = await db.execute(
            select(models.Thread).where(
                (models.Thread.id == thread_id) & (models.Thread.user_id == user_id)
            )
        )
        thread = result.scalar_one_or_none()
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found",
            )
        await db.delete(thread)
        await db.commit()
        return True
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error occured: {e}",
        )