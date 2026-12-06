from pydantic import BaseModel, Field
from typing import Literal, Optional
import uuid


class StreamEvent(BaseModel):
    type: Literal["meta", "token", "error", "done"]
    content: str = Field(default="")
    thread_id: uuid.UUID


class UserInput(BaseModel):
    message: str = Field(..., min_length=1)


class ThreadOut(BaseModel):
    id: uuid.UUID
    title: str

    model_config = {"from_attributes": True}


class MessageOut(BaseModel):
    id: uuid.UUID
    role: str
    content: str

    model_config = {"from_attributes": True}
class TitleOutput(BaseModel):
    title: str = Field(description="3 to 6 word title, no punctuation")