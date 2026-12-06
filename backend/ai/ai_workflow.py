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
    message:Annotated[list[BaseMessage],add_messages]
    summary:str=" "

def get_llm()-> ChatOllama:
    return ChatOllama(
        model=settings.MODEL,
        base_url=settings.MODEL_URL,
    )

llm=get_llm()

def chatbot(state:ChatState) -> dict[str, list[BaseMessage]]:
    trimmed = trim_messages(
        state.message,
        max_tokens=20,
        strategy="last",
        token_counter=len,
        include_system=True, 
        allow_partial=False,
    )
    response = llm.ainvoke(SYSTEM_PROMPT,*trimmed)
    return {'message':[response]}
def should_summarize(state: ChatState):
    return "summarize" if len(state.message) > 20 else END
async def summarize_states(state: ChatState):
    to_summarize = state.message[:-10]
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
    graph.add_edge("chatbot", END)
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
        if (
            metadata.get("langgraph_node") == "chatbot"
            and isinstance(chunk, AIMessageChunk)
            and chunk.content
            ):
                yield str(chunk.content) 