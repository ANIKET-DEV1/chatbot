from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import uuid
from fastapi import status,HTTPException
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import model as models
from backend.schemas import chat_schemas  

async def add_new_thread(db:AsyncSession,user_id:uuid,thread_id:uuid.UUID,):
    try:
        valid_data=await db.execute(
            select(models.User).where(
                user_id==models.User.id
            ))
        user=valid_data.scalar()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="")
        thread  =models.Thread(
            user_id=user_id,
            title="New Chat"
        )
        db.add(thread)
        await db.commit()
        await db.refresh(thread )

        thread_id = str(thread.id)
        return thread_id
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail=f"Error: {e}")
        