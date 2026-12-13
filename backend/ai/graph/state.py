from langgraph.graph import add_messages
from langchain_core.messages import BaseMessage
from typing import Annotated
from models.model import MessageRole

LANGCHAIN_ROLE_MAP = {
    "human": MessageRole.USER,
    "ai": MessageRole.ASSISTANT,
    "system": MessageRole.SYSTEM,
    "tool": MessageRole.TOOL,
}

class chatState:
    messages: Annotated[list[BaseMessage], add_messages]
    summary: str = ""