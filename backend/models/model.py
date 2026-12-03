from typing import Optional
import uuid
import enum
from datetime import datetime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import func, Text, String, Integer, ForeignKey, Boolean, UUID,Enum
from ..database.database import Base

class User(Base):
    __tablename__ = "users"
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), 
        primary_key=True, 
        default=uuid.uuid4
        )
    username: Mapped[str] = mapped_column(
        String(20), 
        unique=True, 
        nullable=False
        )
    email: Mapped[str] = mapped_column(
        Text, 
        unique=True, 
        nullable=False
        )
    password: Mapped[str] = mapped_column(
        Text, 
        nullable=False
        )

class Threads(Base):
    __tablename__="threads"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True)
    user_id:Mapped[uuid.UUID]=mapped_column(uuid.UUID,ForeignKey('users.id',ondelete="CASCADE"),nullable=False)
    title: Mapped[str]=mapped_column(nullable=False)

class Message(Base):
    __tablename__="messages"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True)
    thread_id: Mapped[uuid.UUID]=mapped_column(UUID(as_uuid=True),ForeignKey("threads.id", ondelete="CASCADE"),nullable=False)
    role:Mapped[str]=mapped_column(nullable=False)
    content: Mapped[str]=mapped_column(nullable=False)
    checkpoint:Mapped[str]=mapped_column(nullable=False)