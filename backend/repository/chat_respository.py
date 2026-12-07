from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import uuid
from fastapi import status,HTTPException
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import model as models
from schemas.chat_schemas import MessageIn,ThreadOut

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

async def store_message(db:AsyncSession ,message_input:MessageIn,user_id:uuid.UUID):
    try:
            valid_data=await db.execute(
                select(models.Thread).where(
                    (models.Thread.user_id == user_id) &
                    (message_input.thread_id == models.Thread.id
                )))
            thread=valid_data.scalar()
            if not thread:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="")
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