from pathlib import Path
APP_DIR = Path(__file__).resolve().parent.parent.parent

import uuid
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from security.jwt_handler import verify_token
from database.session import get_db
from models.model import User
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

security= HTTPBearer()

async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> User:
    token = credentials.credentials
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials missing",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token_data = await verify_token(token)

    try:
        user_uuid = uuid.UUID(str(token_data.user_id))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identifier structure",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    return user_uuid