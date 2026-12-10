from fastapi import APIRouter, Depends, HTTPException, Response, status
from schemas import user as user
from config.deps import get_current_user
from security import jwt_handler as jwthandler
from backend.repository.auth_repository import login_user,register_user,get_user
from sqlalchemy.ext.asyncio import  AsyncSession
from database.session import get_db
from config.deps import get_current_user
import uuid
auth = APIRouter(prefix="/api/auth", tags=["Authentication"])


@auth.post("/login")
async def login(
    cred: user.UserLogin,
    response: Response,
    db:AsyncSession=Depends(get_db)
):
    data = await login_user(user_data=cred, db=db)
    token_payload={
        'sub':str(data),
    }
    token_data=jwthandler.create_access_token(data=token_payload)

    jwthandler.set_auth_cookies(response, token_data)

    return {"message": "Logged in"}


@auth.post("/register", status_code=status.HTTP_201_CREATED)
async def register(
    cred: user.UserCreate,
    db:AsyncSession=Depends(get_db),
):
    maybe = await register_user(db=db,user_data=cred)
    if not maybe:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration failed. Please check your details and try again.",
        )
    return {"message": "Registration successful."}

@auth.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token")
    return {"message": "Logged out successfully"}

@auth.post("/get_me")
async def me(response: Response,user_id:uuid.UUID=Depends(get_current_user),db:AsyncSession=Depends(get_db) ):
    data = await get_user(db=db,user_id=user_id)
    return data