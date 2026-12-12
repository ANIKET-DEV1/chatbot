from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from config.config import get_app
from schemas.chat_schemas import TitleOutput
from .prompts import TITLE_PROMPT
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
        TITLE_PROMPT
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
