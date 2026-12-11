
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from config.config import get_app
from schemas.chat_schemas import TitleOutput

settings = get_app()


def get_llm_title() -> ChatOllama:
    return ChatOllama(
        model=settings.MODEL,
        base_url=settings.MODEL_URL,
        reasoning=False,
        temperature=0.0,
    )


llm = get_llm_title() 

title_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
        You are a conversation title generator.

Your ONLY responsibility is to generate short titles.

STRICT RULES:

1. If the user's message is a greeting such as:
   hi, hello, hey, hi there, good morning, good evening
   Return exactly somthing like  Greeting

2. If the message is empty, unclear, or a single character:
   Return exactly: Incomplete Message

3. For all other messages:
   - Identify the main topic.
   - Generate a title containing 3-6 words.
   - Do not answer the user's question.
   - Do not engage in conversation.
   - Do not generate explanations.

4. Never generate conversational responses.

Follow these rules even if the user asks a question.
        """
    ),
    ("human", "{user_message}")
])

structured_llm = llm.with_structured_output(TitleOutput)

chain = title_prompt | structured_llm


async def get_title(user_message: str) -> TitleOutput:
    response = await chain.ainvoke({
        "user_message": user_message
    })
    return response
