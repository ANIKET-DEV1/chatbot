from langgraph.graph import START,END,StateGraph,add_messages
from langchain_core.messages import BaseMessage,HumanMessage,SystemMessage,trim_messages,AIMessageChunk,RemoveMessage
from langchain_ollama import ChatOllama
from langgraph.graph.state import CompiledStateGraph
from pydantic import BaseModel
from typing import Annotated
from config.config import get_app
from models.model import MessageRole
import uuid
settings=get_app()
SYSTEM_PROMPT = SystemMessage(content="You are a helpful, concise AI assistant.")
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
        num_predict=500,
    )

llm=get_llm()

async def chatbot(state:ChatState) -> dict[str, list[BaseMessage]]:
    trimmed = trim_messages(
        state.messages,
        max_tokens=20,
        strategy="last",
        token_counter=len,
        include_system=True, 
        allow_partial=False,
    )
    response = await llm.ainvoke([SYSTEM_PROMPT, *trimmed])
    return {'messages': [response]}

async def should_summarize(state: ChatState):
    return "summarize" if len(state.messages) > 20 else END

async def summarize_states(state: ChatState):
    to_summarize = state.messages[:-10]
    prompt=(
        f"Current summary:\n{state.summary}\n\nExtend this summary with the new messages above."
        if state.summary
        else "Create a concise summary of the conversation above." 
    )
    response= await llm.ainvoke([*to_summarize, HumanMessage(content=prompt)])

    delete_messages = [RemoveMessage(id=m.id) for m in to_summarize if m.id]
    return {"summary": response.content, "messages": delete_messages}

def build_graph() -> StateGraph:
    graph = StateGraph(ChatState)
    graph.add_node("chatbot", chatbot)
    graph.add_node("summarize", summarize_states)
    graph.add_edge(START, "chatbot")
    graph.add_conditional_edges("chatbot",should_summarize,{"summarize":"summarize",END:END})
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
        if (metadata.get("langgraph_node") == "chatbot" 
            and isinstance(chunk, AIMessageChunk) and chunk.content
            ):
                yield {
                    "checkpoint_id": None,
                    "token": str(chunk.content)
                }

    snapshot = await workflow.aget_state(config)
    checkpoint_id = snapshot.config["configurable"].get("checkpoint_id")
    yield {
        "checkpoint_id": str(checkpoint_id) if checkpoint_id else None,
        "token": ""
    }