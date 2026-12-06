from fastapi import APIRouter, Depends, HTTPException, Response,status
from fastapi.responses import StreamingResponse
from backend.schemas.chat_schemas import UserInput,MessageIn
from config.deps import get_current_user
from ai.title_generator import get_title
from ai.ai_workflow import chat_reponse
from backend.repository.chat_respository import add_new_thread,store_message
from sqlalchemy.ext.asyncio import  AsyncSession
from database.session import get_db
import uuid,json
chat = APIRouter(prefix="/api/model", tags=["Convesation_handle"])

@chat.post("/chat/{thread_id}")
async def load_chat(thread_id: uuid.UUID, user_uuid=Depends(get_current_user)):
    pass


@chat.post("/chat")
async def new_chat(userInput:UserInput,
                   response:StreamingResponse,
                   db:AsyncSession=Depends(get_db),
                   user_id:uuid=Depends(get_db)):
    try: 
    new_thread_id=uuid.uuid4
    gen_title= await get_title(userInput.message)

    get_thread_data=await add_new_thread(db=db,
                                         user_id=user_id,
                                         thread_id=new_thread_id,
                                         thread_title=gen_title)
    if not get_thread_data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail="Error while storing New Chats.") 
    message=MessageIn(
        thread_id=new_thread_id,
        role="user",
        content=userInput,
    )
    Store_db= await store_message(
        db=db,
        message_input=message,
        user_id=user_id
    )
    
    async def sse_generator():
         async for token in chat_reponse(input):
            yield f"data: {json.dumps({'token': token})}\n\n"
         yield "data: [DONE]\n\n"

    
    return StreamingResponse(content=sse_generator(),media_type="text/event-stream")
   



     
    

