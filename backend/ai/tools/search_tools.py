from langchain_core.tools import tool
from ddgs import DDGS

@tool
def web_search(query:str) -> str:
    """Use this tool when user say 'Search,find ,cuurent trend and data which you dont have '
        Search the web ONLY when live, recent, or current information is needed.
        Do NOT call this for greetings, small talk, or general knowledge."""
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

