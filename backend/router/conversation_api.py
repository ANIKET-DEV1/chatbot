from fastapi import APIRouter, Depends, HTTPException, Response, status
from backend.schemas.chat_schemas import UserInput 
from config.deps import get_current_user
from ai.title_generator import get_title
from backend.repository.auth_repository import login_user,register_user
from sqlalchemy.ext.asyncio import  AsyncSession

from database.session import get_db
import uuid
chat = APIRouter(prefix="/api/model", tags=["Convesation_handle"])

@chat.post("/chat/{thread_id}")
async def continue_chat(thread_id: uuid.UUID, detail:UserInput, user_uuid=Depends(get_current_user)):
    pass


@chat.post("/chat")
async def new_chat(userInput:UserInput):
    data= await get_title(userInput.message)
    return {"reposnedata":data}

