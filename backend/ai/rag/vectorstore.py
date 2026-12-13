from ai.llm import LLMFactory
from config import deps
from langchain_chroma import Chroma
from config.config import get_app

settings = get_app()
embeddings = LLMFactory(model=settings.MODEL,
    base_url=settings.MODEL_URL,
    embed_model=settings.EMBED_MODEL,).embedding()

vector_store = Chroma(
    embedding_function=embeddings,
    persist_directory=str(deps.APP_DIR / "chroma_db"),
    collection_name="user_storage"
)



