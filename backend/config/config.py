from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import SecretStr
from functools import lru_cache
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