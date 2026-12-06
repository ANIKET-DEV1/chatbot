from langgraph.graph import START,END,StateGraph,add_messages
from langchain_core.messages import BaseMessage,HumanMessage,SystemMessage,trim_messages,AIMessageChunk
from langchain_ollama import ChatOllama
from langgraph.graph.state import CompiledStateGraph
from pydantic import BaseModel
from typing import Annotated
from config.config import get_app
import uuid
settings=get_app()
SYSTEM_PROMPT = SystemMessage(content="You are a helpful, concise AI assistant.")

class ChatState(BaseModel):
    message:Annotated[list[BaseMessage],add_messages]

def get_llm()-> ChatOllama:
    return ChatOllama(
        model=settings.MODEL,
        base_url=settings.MODEL_URL,
    )
llm=get_llm()

def chatbot(state:ChatState) -> dict[str, list[BaseMessage]]:
    trimmed = trim_messages(
        state.messages,
        max_tokens=4000,
        strategy="last",
        token_counter=len, 
        allow_partial=False,
    )
    response = llm.ainvoke(SYSTEM_PROMPT,*trimmed)
    return {'message':[response]}

def build_graph() -> StateGraph:
    graph = StateGraph(ChatState)
    graph.add_node("chatbot", chatbot)
    graph.add_edge(START, "chatbot")
    graph.add_edge("chatbot", END)
    return graph



async def chat_reposnse(workflow: CompiledStateGraph,
                        user_message:str, 
                        thread_id:uuid.UUID | str):
    config = {"configurable": {"thread_id": str(thread_id)}}
    initial_state = {"messages": [HumanMessage(content=user_message)]}
    
    async for chunk,metadata in workflow.astream(
        input=initial_state,
        config=config,
        stream_mode='messages'
        ):
        if (
            metadata.get("langgraph_node") == "chatbot"
            and isinstance(chunk, AIMessageChunk)
            and chunk.content
            ):
                yield str(chunk.content) 