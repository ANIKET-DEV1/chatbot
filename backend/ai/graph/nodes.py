from langgraph.graph import END
from .state import chatState


class Nodes:
    @staticmethod
    async def route_after_chatbot(state: chatState):
        last_msg = state.messages[-1]
        if getattr(last_msg, "tool_calls", None):
            return "tools"
        return "summarize" if len(state.messages) > 20 else END