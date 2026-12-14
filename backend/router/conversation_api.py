from fastapi import APIRouter, Depends, HTTPException,Request,status
from datetime import datetime
from schemas.chat_schemas import UserInput,MessageIn,ThreadTitleUpdate
from config.deps import get_current_user
from ai.title_generator import get_title
from service.streamingService import _stream_chat_response
from repository.chat_respository import (
    add_new_thread,
    store_message,
    load_message,
    load_threads,
    update_thread_title,
    delete_thread,
)
from sqlalchemy.ext.asyncio import  AsyncSession
from database.session import get_db
import uuid
chat = APIRouter(prefix="/api/model", tags=["Convesation_handle"])


def _build_llm_prompt(user_input: UserInput) -> str:
    if not user_input.attached_files:
        return user_input.message

    parts: list[str] = []
    for f in user_input.attached_files:
        if f.chunk_count > 0:
            parts.append(f'"{f.filename}" ({f.chunk_count} chunks, status: {f.status})')
        else:
            parts.append(f'"{f.filename}" (status: {f.status})')

    manifest = f"[Attached files: {', '.join(parts)}]"
    return f"{manifest}\n\n{user_input.message}"

@chat.get("/chat/{thread_id}")
async def load_chat(thread_id: uuid.UUID,
                    before:datetime | None = None,
                    db: AsyncSession =Depends(get_db),
                    user_id:uuid.UUID=Depends(get_current_user)):
    data= await load_message(db=db,thread_id=thread_id,user_id=user_id,before=before)
    
    return data

@chat.post("/chat/send/{thread_id}")
async def continue_chat(thread_id: uuid.UUID,
                        request:Request,
                        userInput:UserInput,
                        db: AsyncSession =Depends(get_db),
                        user_id:uuid.UUID=Depends(get_current_user)):
    message=MessageIn(
        thread_id=thread_id,
        role=userInput.role,
        content=userInput.message,
    )
    await store_message(
        db=db,
        message_input=message,
        user_id=user_id
    )
    return _stream_chat_response(request, _build_llm_prompt(userInput), thread_id, user_id)

@chat.post("/chat")
async def new_chat(userInput:UserInput,
                   request:Request,
                   db:AsyncSession=Depends(get_db),
                   user_id:uuid.UUID=Depends(get_current_user)):
    new_thread_id= uuid.uuid4()
    gen_title= await get_title(userInput.message)

    get_thread_data=await add_new_thread(db=db,
                                         user_id=user_id,
                                         thread_id=new_thread_id,
                                         thread_title=gen_title.title)
    if not get_thread_data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail="Error while storing New Chats.") 
    message=MessageIn(
        thread_id=new_thread_id,
        role="user",
        content=userInput.message,
    )
    await store_message(
        db=db,
        message_input=message,
        user_id=user_id
    )
    return _stream_chat_response(request, _build_llm_prompt(userInput), get_thread_data.id, user_id)

@chat.get("/conversation")
async def load_conversation(user_id:uuid.UUID=Depends(get_current_user),db:AsyncSession=Depends(get_db)):
    data=await load_threads(db=db,user_id=user_id)

    return data


@chat.patch("/conversation/{thread_id}")
async def rename_conversation(
    thread_id: uuid.UUID,
    payload: ThreadTitleUpdate,
    user_id: uuid.UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await update_thread_title(
        db=db,
        thread_id=thread_id,
        user_id=user_id,
        title=payload.title,
    )


@chat.delete("/conversation/{thread_id}")
async def remove_conversation(
    thread_id: uuid.UUID,
    request:Request,
    user_id: uuid.UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data= await delete_thread(db=db, thread_id=thread_id, user_id=user_id)
    if data:
        await request.app.state.agent.delete_thread(thread_id)
    return {"message": "Conversation deleted"}

