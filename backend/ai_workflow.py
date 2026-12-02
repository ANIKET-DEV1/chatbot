from langgraph.graph import START,END,StateGraph,add_messages
from langchain_core.messages import BaseMessage,HumanMessage
from langchain_ollama import ChatOllama
from pydantic import BaseModel
from typing import Annotated
# from langgraph. import add_messages
class chatState(BaseModel):
    message:Annotated[list[BaseMessage],add_messages]

llm=model1 = ChatOllama(
    model="llama3.2",
    base_url="http://localhost:11434",
    temperature=0.75,
)
def chatbot(chatState):
    response = llm.invoke(chatState.message)
    return {'message':[response]}

graph=StateGraph(chatState)

graph.add_node("chatbot",chatbot)

graph.add_edge(START,'chatbot')
graph.add_edge('chatbot',END)

workflow=graph.compile()
initial_message={
    'message':[HumanMessage("Hello")]
}
repsonse=workflow.invoke(initial_message)
print(repsonse["message"][-1].content)