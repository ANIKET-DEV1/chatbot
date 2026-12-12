from langchain_core.tools import tool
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

