from langgraph.graph import START,END,StateGraph,add_messages
from langchain_core.messages import BaseMessage,HumanMessage,SystemMessage,trim_messages,AIMessageChunk,RemoveMessage
from langchain_ollama import ChatOllama
from langgraph.graph.state import CompiledStateGraph
from pydantic import BaseModel
from typing import Annotated
from config.config import get_app
from models.model import MessageRole
import uuid
from langgraph.prebuilt import ToolNode
from .tools.search_tools import web_search
from dotenv import load_dotenv
load_dotenv()
tools = [web_search]
settings=get_app()
SYSTEM_PROMPT = SystemMessage(content="""You are a helpful, AI assistant. 
                                        You have tool use only when needed.
                                        always remember you are used in 2026""")
LANGCHAIN_ROLE_MAP = {
    "human": MessageRole.USER,
    "ai": MessageRole.ASSISTANT,
    "system": MessageRole.SYSTEM,
    "tool": MessageRole.TOOL,
}
class ChatState(BaseModel):
    messages: Annotated[list[BaseMessage], add_messages]
    summary: str = ""

def get_llm()-> ChatOllama:
    return ChatOllama(
        model=settings.MODEL,
        base_url=settings.MODEL_URL,
        reasoning=True,
        num_predict=2048, 
    )

llm=get_llm()
llm_with_tools = llm.bind_tools(tools)
async def chatbot(state:ChatState) -> dict[str, list[BaseMessage]]:
    trimmed = trim_messages(
        state.messages,
        max_tokens=20,
        strategy="last",
        token_counter=len,
        include_system=True, 
        allow_partial=False,
    )
    response = await llm_with_tools.ainvoke([SYSTEM_PROMPT, *trimmed])
    return {'messages': [response]}


async def route_after_chatbot(state: ChatState):
    last_msg = state.messages[-1]
    if getattr(last_msg, "tool_calls", None):
        return "tools"
    return "summarize" if len(state.messages) > 20 else END

async def summarize_states(state: ChatState):
    to_summarize = state.messages[:-10]
    prompt=(
        f"Current summary:\n{state.summary}\n\nExtend this summary with the new messages above."
        if state.summary
        else "Create a concise summary of the conversation above." 
    )
    response = await llm_with_tools.ainvoke([*to_summarize, HumanMessage(content=prompt)])

    delete_messages = [RemoveMessage(id=m.id) for m in to_summarize if m.id]
    return {"summary": response.content, "messages": delete_messages}

def build_graph() -> StateGraph:
    graph = StateGraph(ChatState)

    graph.add_node("chatbot", chatbot)
    graph.add_node("tools", ToolNode(tools))
    graph.add_node("summarize", summarize_states)
    graph.add_edge(START, "chatbot")
    graph.add_conditional_edges(
    "chatbot",
    route_after_chatbot,
    {"tools": "tools", "summarize": "summarize", END: END},
    )
    graph.add_edge("tools", "chatbot")
    graph.add_edge("summarize", END)
    return graph

async def chat_reponse(workflow: CompiledStateGraph,
                        user_message:str, 
                        thread_id:uuid.UUID | str):
    config = {"configurable": {"thread_id": str(thread_id)}}
    initial_state = {"messages": [HumanMessage(content=user_message)]}
    
    async for chunk,metadata in workflow.astream(
        input=initial_state,
        config=config,
        stream_mode='messages'
        ):
        if metadata.get("langgraph_node") == "chatbot" and isinstance(chunk, AIMessageChunk):
            reasoning = chunk.additional_kwargs.get("reasoning_content")
            if reasoning:
                yield {"type": "thinking", "checkpoint_id": None, "token": str(reasoning)}
            if chunk.content:
                yield {"type": "token", "checkpoint_id": None, "token": str(chunk.content)}

    snapshot = await workflow.aget_state(config)
    checkpoint_id = snapshot.config["configurable"].get("checkpoint_id")
    yield {
        "checkpoint_id": str(checkpoint_id) if checkpoint_id else None,
        "token": ""
    }