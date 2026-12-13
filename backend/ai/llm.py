from langchain_ollama import ChatOllama,OllamaEmbeddings
from config.config import get_app

class LLMFactory:
    def __init__(self, model: str,embed_model:str, base_url: str):
        self.model = model
        self.embed_model =embed_model
        self.base_url = base_url

    #for chats
    def chat(self, reasoning: bool = False, num_predict: int = 5048) -> ChatOllama:
        return ChatOllama(
            model=self.model,
            base_url=self.base_url,
            reasoning=reasoning,
            num_predict=num_predict,
        )

    # for titles and external work if needed
    def utility(self) -> ChatOllama:
        return ChatOllama(
            model=self.model,
            base_url=self.base_url,
            reasoning=False,
            temperature=0.0,
        )

    def embedding(self)->OllamaEmbeddings:
        return OllamaEmbeddings(
            model=self.embed_model,
            base_url=self.base_url,
        )