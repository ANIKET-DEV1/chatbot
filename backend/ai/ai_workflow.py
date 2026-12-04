from langgraph.graph import START,END,StateGraph,add_messages
from langchain_core.messages import BaseMessage,HumanMessage
from langchain_ollama import ChatOllama
from pydantic import BaseModel
from typing import Annotated
from config.config import get_app
setting=get_app()
class chatState(BaseModel):
    message:Annotated[list[BaseMessage],add_messages]

CONFIG={"configurable": {"thread_id": "1"}}

llm=model1 = ChatOllama(
    model=setting.MODEL,
    base_url=setting.MODEL_URL,
)

def chatbot(chatState):
    response = llm.invoke(chatState.message)
    return {'message':[response]}

graph=StateGraph(chatState)

graph.add_node("chatbot",chatbot)

graph.add_edge(START,'chatbot')
graph.add_edge('chatbot',END)

from langgraph.checkpoint.memory import InMemorySaver
checkpointer=InMemorySaver()

workflow=graph.compile(checkpointer=checkpointer)

async def call_ai(input:str):
    initial_message={
    'message':[HumanMessage(input)]
    }
    async for message_chunk,metadata in workflow.astream(input=initial_message,config=CONFIG,stream_mode='messages'):
        if message_chunk.content:
            yield message_chunk.content 