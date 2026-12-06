from fastapi import FastAPI,Response,Request
from contextlib import asynccontextmanager
from fastapi.responses import StreamingResponse 
from fastapi.staticfiles import StaticFiles
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver

from fastapi.templating import Jinja2Templates
from database.database import engine,Base
from pathlib import Path
import json
from ai.ai_workflow import build_graph
from config import deps
from models import model
from router.auth_api import auth
from router.conversation_api import chat

# It will create model->Table in DB and Build Graph ready to store checkpoints.
@asynccontextmanager
async def lifespan(app: FastAPI):
   async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
   yield
   async with AsyncSqliteSaver.from_conn_string(str(deps.APP_DIR / "checkpoint.db")) as checkpointer:
        app.state.workflow = build_graph().compile(checkpointer=checkpointer)
   yield


app = FastAPI(lifespan=lifespan)

app.include_router(auth)
app.include_router(chat)

templates = Jinja2Templates(directory=deps.APP_DIR / "frontend/templates")
@app.get('/')
def home(request:Request):

   return templates.TemplateResponse(
      name="index.html", 
      request=request,
      context={
      "username":"Awsm"
   }
   )

# @app.post('/api_ai')
# async def chat(input:str,response:StreamingResponse):
#    async def sse_generator():
#          async for token in call_ai(input):
#             yield f"data: {json.dumps({'token': token})}\n\n"
#          yield "data: [DONE]\n\n"
#    return StreamingResponse(content=sse_generator(),media_type="text/event-stream")
   

