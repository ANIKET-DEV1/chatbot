from pydantic import BaseModel, Field, SecretStr
from typing import Literal
import uuid
from fastapi import HTTPException,status
    
class StreamEvent(BaseModel):
    type: Literal["meta", "token", "error", "done"]
    content: str=Field(...,min_length=1)
    thread_id: uuid =Field(...)
    
class UserInput(BaseModel):
    input: str=Field(...,min_length=1)
    thread_id: uuid =Field(...)
