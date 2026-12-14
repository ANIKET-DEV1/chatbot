from fastapi import FastAPI,Response,Request
from contextlib import asynccontextmanager
from fastapi.responses import StreamingResponse 
from fastapi.staticfiles import StaticFiles
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
from fastapi.middleware.cors import CORSMiddleware
from fastapi.templating import Jinja2Templates
from database.database import engine,Base
from pathlib import Path
import json
from ai.graph.agent import ChatAgent
from ai.graph.nodes import Nodes
from ai.llm import LLMFactory
from ai.tools.search_tools import web_search,search_documents
from config import deps
from config.config import get_app
from models import model
from router.auth_api import auth
from router.conversation_api import chat
from router.document_api import docs

system = get_app()

# It will create model->Table in DB and Build Graph ready to store checkpoints.
@asynccontextmanager
async def lifespan(app: FastAPI):
   async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
   async with AsyncSqliteSaver.from_conn_string(str(deps.APP_DIR / "checkpoint.db")) as checkpointer:
        app.state.agent = ChatAgent(
            checkpointer=checkpointer,
            llm_factory=LLMFactory(system.MODEL,system.EMBED_MODEL,system.MODEL_URL),
            nodes=Nodes(),
            safe_tools=[web_search,search_documents],
            sensitive_tools=[],
        )
        yield

app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=system.ALLOW_ORIGIN,         # Only allow requests from your trusted frontend list
    allow_credentials=True,        # CRUCIAL: Must be True to accept & set HttpOnly JWT cookies
    allow_methods=["*"],  # Specify exact HTTP actions allowed
    allow_headers=["*"],  # Headers the frontend is allowed to send
)

app.include_router(auth)
app.include_router(chat)
app.include_router(docs)


@app.get('/')
def home(request:Request):
   return {
       "message":"yo"
   }


