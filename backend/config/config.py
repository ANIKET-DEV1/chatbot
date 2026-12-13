from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import SecretStr
from functools import lru_cache

APP_DIR = Path(__file__).resolve().parent.parent.parent
class app_config(BaseSettings):
    DB_URL:str
    MODEL_URL:str
    MODEL:str
    EMBED_MODEL:str
    SECRET_KEY:SecretStr
    ALGORITHM:SecretStr
    ACCESS_TOKEN_EXPIRE_MINUTE:int
    ALLOW_ORIGIN:str
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

@lru_cache
def get_app():
    return app_config()

@lru_cache
def get_storage_config() -> dict:
    local_storage_path = APP_DIR / "storage"
    
    local_storage_path.mkdir(parents=True, exist_ok=True)  

    return {
        "LOCAL_STORAGE_DIR": str(local_storage_path)
    }