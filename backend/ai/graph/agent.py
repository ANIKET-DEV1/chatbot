from langgraph.graph import START,END,StateGraph
from langchain_core.messages import HumanMessage,trim_messages,AIMessageChunk,RemoveMessage
from .state import chatState
from .nodes import Nodes
from ..prompts import SYSTEM_PROMPT
import uuid
from langgraph.prebuilt import ToolNode
from ..llm import LLMFactory

class ChatAgent:
    def __init__(self, checkpointer, llm_factory: LLMFactory, nodes: Nodes, safe_tools: list, sensitive_tools: list):
        self.checkpointer = checkpointer
        self.llm = llm_factory.chat(reasoning=True)
        self.utility_llm = llm_factory.utility()
        self.safe_tools = safe_tools
        self.sensitive_tools = sensitive_tools
        self.tools = [*safe_tools, *sensitive_tools]
        self.route_after_bot = nodes.route_after_chatbot
        self.workflow = self._build_graph().compile(checkpointer=checkpointer)
    
    def _build_graph(self) -> StateGraph:
        graph = StateGraph(chatState)
        graph.add_node("chatbot", self._chat)
        graph.add_node("tools", ToolNode(self.tools))
        graph.add_node("summarize", self._summarize) 
        graph.add_edge(START, "chatbot")
        graph.add_conditional_edges(
        "chatbot",
        self.route_after_bot,
        {"tools": "tools", "summarize": "summarize", END: END},
        )
        graph.add_edge("tools", "chatbot")
        graph.add_edge("summarize", END)
        return graph

    async def _summarize(self , state: chatState):
        to_summarize = state.messages[:-10]
        prompt=(
            f"Current summary:\n{state.summary}\n\nExtend this summary with the new messages above."
            if state.summary
            else "Create a concise summary of the conversation above." 
        )
        response = await self.utility_llm.ainvoke([*to_summarize, HumanMessage(content=prompt)])

        delete_messages = [RemoveMessage(id=m.id) for m in to_summarize if m.id]
        return {"summary": response.content, "messages": delete_messages}

    async def _chat(self, state:chatState):
        llm_with_tools=self.llm.bind_tools(self.tools)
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
    
    async def stream(self, user_message: str, thread_id: uuid.UUID,user_id:uuid.UUID):
    # streams tokens, thinking, interrupts, and final checkpoint_id
        config = {"configurable": {"thread_id": str(thread_id),"user_id":str(user_id)}}
        initial_state = {"messages": [HumanMessage(content=user_message)]}
        
        async for chunk,metadata in self.workflow.astream(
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
    
        snapshot = await self.workflow.aget_state(config)
        checkpoint_id = snapshot.config["configurable"].get("checkpoint_id")
        yield {
            "checkpoint_id": str(checkpoint_id) if checkpoint_id else None,
            "token": ""
            }

    async def delete_thread(self, thread_id: uuid.UUID):
        await self.checkpointer.adelete_thread(str(thread_id))