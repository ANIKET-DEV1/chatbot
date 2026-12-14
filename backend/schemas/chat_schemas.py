from pydantic import BaseModel, Field
from typing import Literal, Optional
import uuid,enum
from models.model import MessageRole


class StreamEvent(BaseModel):
    type: Literal["meta", "token","thinking", "error", "done"]
    content: str = Field(default="")
    thread_id: uuid.UUID

class AttachedFileMeta(BaseModel):
    doc_id: Optional[str] = None
    filename: str
    status: str = "ready"
    chunk_count: int = 0


class UserInput(BaseModel):
    message: str = Field(..., min_length=1)
    role: MessageRole | None = MessageRole.USER
    attached_files: Optional[list[AttachedFileMeta]] = None

class ThreadOut(BaseModel):
    id: uuid.UUID
    title: str
    model_config = {"from_attributes": True}


class ThreadTitleUpdate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)

class MessageOut(BaseModel):
    id: uuid.UUID
    role: MessageRole 
    content: str
    checkpoint: Optional[str] = None
    model_config = {"from_attributes": True}

class MessageIn(BaseModel):
    thread_id:uuid.UUID
    role: MessageRole 
    content: str = Field(..., min_length=1)
    checkpoint: Optional[str] = None
    model_config = {"from_attributes": True}

class TitleOutput(BaseModel):
    title: str = Field(description="3 to 6 word title, no punctuation")