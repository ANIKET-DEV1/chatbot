from langchain_core.tools import tool
from langchain_core.runnables import RunnableConfig
from ai.rag.vectorstore import vector_store
from ddgs import DDGS
from ..prompts import SEARCH_TOOL

@tool(description=SEARCH_TOOL)
def web_search(query:str) -> str:
    try:
        results = DDGS().text(query, max_results=5)
        if not results:
            return "No search results found."

        return "\n\n".join(
            f"{i}. {r.get('title')}\nURL: {r.get('href')}\nSnippet: {r.get('body')}"
            for i, r in enumerate(results, 1)
        )
    except Exception as exc:
        return f"Search failed: {exc}"

@tool
async def search_documents(query: str, config: RunnableConfig) -> str:
    """Search the user's uploaded PDF documents for relevant information."""
    user_id = config.get("configurable", {}).get("user_id")
    docs = await vector_store.asimilarity_search(
        query, k=4, filter={"user_id": str(user_id)}
    )
    if not docs:
        return "No relevant information found in uploaded documents."
    return "\n\n".join(
        f"[{d.metadata.get('filename')} - Page {d.metadata.get('page', '?')}]\n{d.page_content}"
        for d in docs
    )
