from fastapi import APIRouter, Depends, HTTPException,Request, Response,status
from fastapi.responses import StreamingResponse
import anyio
from datetime import datetime
from backend.schemas.chat_schemas import UserInput,MessageIn,StreamEvent,MessageRole,ThreadTitleUpdate
from langgraph.graph.state import CompiledStateGraph
from config.deps import get_current_user
from ai.title_generator import get_title
from ai.ai_workflow import chat_reponse
from backend.repository.chat_respository import (
    add_new_thread,
    store_message,
    load_message,
    load_threads,
    update_thread_title,
    delete_thread,
)
from sqlalchemy.ext.asyncio import  AsyncSession
from database.session import get_db
from database.database import AsyncSessionLocal
import uuid,json
chat = APIRouter(prefix="/api/model", tags=["Convesation_handle"])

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
    Store_db= await store_message(
        db=db,
        message_input=message,
        user_id=user_id
    )
    async def sse_generator():
        full_response: list[str] = []
        checkpoint_id = None
        try :
            async for reposne_data in chat_reponse(workflow=request.app.state.workflow,
                                                   user_message=userInput.message,
                                                   thread_id=thread_id):
                if reposne_data.get("type") == "thinking" and reposne_data.get("token"):
                    yield f"data: {StreamEvent(type='thinking', content=reposne_data['token'], thread_id=thread_id).model_dump_json()}\n\n"
                elif reposne_data.get("token"):
                    full_response.append(reposne_data["token"])
                    yield f"data: {StreamEvent(type='token', content=reposne_data['token'], thread_id=thread_id).model_dump_json()}\n\n"
                if reposne_data.get("checkpoint_id"):
                    checkpoint_id = reposne_data["checkpoint_id"]
            yield f"data: {StreamEvent(type='done', content='', thread_id=thread_id).model_dump_json()}\n\n"

        except Exception as e:
            yield f"data: {StreamEvent(type='error', content=str(e), thread_id=thread_id).model_dump_json()}\n\n"

        finally:
            assistant_text = "".join(full_response).strip()
            if assistant_text:
                with anyio.CancelScope(shield=True):
                    async with AsyncSessionLocal() as session:
                        await store_message(
                            db=session,
                            message_input=MessageIn(
                                thread_id=thread_id,
                                role=MessageRole.ASSISTANT,
                                content=assistant_text,
                                checkpoint=checkpoint_id,
                            ),
                            user_id=user_id
                        )
    return StreamingResponse(sse_generator(), media_type="text/event-stream")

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
    Store_db= await store_message(
        db=db,
        message_input=message,
        user_id=user_id
    )
    async def sse_generator():
        full_response: list[str] = []
        checkpoint_id = None
        try :
            async for reposne_data in chat_reponse(workflow=request.app.state.workflow,user_message=userInput.message,thread_id=get_thread_data.id):
                if reposne_data.get("type") == "thinking" and reposne_data.get("token"):
                    yield f"data: {StreamEvent(type='thinking', content=reposne_data['token'], thread_id=get_thread_data.id).model_dump_json()}\n\n"
                elif reposne_data.get("token"):
                    full_response.append(reposne_data["token"])
                    yield f"data: {StreamEvent(type='token', content=reposne_data['token'], thread_id=get_thread_data.id).model_dump_json()}\n\n"
                if reposne_data.get("checkpoint_id"):
                    checkpoint_id = reposne_data["checkpoint_id"]
            yield f"data: {StreamEvent(type='done', content='', thread_id=get_thread_data.id).model_dump_json()}\n\n"

        except Exception as e:
            yield f"data: {StreamEvent(type='error', content=str(e), thread_id=get_thread_data.id).model_dump_json()}\n\n"

        finally:
            assistant_text = "".join(full_response).strip()
            if assistant_text:
                with anyio.CancelScope(shield=True):
                    async with AsyncSessionLocal() as session:
                        await store_message(
                            db=session,
                            message_input=MessageIn(
                                thread_id=get_thread_data.id,
                                role=MessageRole.ASSISTANT,
                                content=assistant_text,
                                checkpoint=checkpoint_id,
                            ),
                            user_id=user_id
                        )
    return StreamingResponse(sse_generator(), media_type="text/event-stream")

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
        await request.app.state.checkpointer.adelete_thread(str(thread_id))
    return {"message": "Conversation deleted"}
         
    

