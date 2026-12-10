import uuid
from pydantic import EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from security.auth_handler import PasswordHasher
from fastapi import status,HTTPException

from sqlalchemy.exc import DataError, IntegrityError, SQLAlchemyError
from models import model as models
from schemas import user as user_schema


async def register_user(db: AsyncSession, user_data: user_schema.UserCreate):
    try:
        duplicate_check =await db.execute(
            select(models.User).where(
                (models.User.email == user_data.email) | 
                (models.User.username == user_data.username)
            )
        )

        if duplicate_check.scalar():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                                detail="Username or email address is already registered.")

        hashed_password = PasswordHasher.hash(user_data.password.get_secret_value())
        db_user = models.User(
            username=user_data.username,
            email=user_data.email,
            password=hashed_password 
        )
        db.add(db_user)
        await db.commit()
        await db.refresh(db_user)
        
        return  db_user.username
    except HTTPException:
        await db.rollback()
        raise 
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=400,detail="User with given credentials already exists.")
    except SQLAlchemyError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,detail="A database error occurred during user registration.")
    
async def login_user(db:AsyncSession,user_data:user_schema.UserLogin):
    try:
        result=await db.execute(
            select(models.User).where(
                user_data.username==models.User.username
            ))
        user=result.scalar()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Username does not exist.")
        hashed_password=user.password
        passw =  PasswordHasher.verify(user_data.password.get_secret_value(),hashed_password)
        if passw:
            return user.id
        
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,detail="Incorrect password. Please try again.") 
    except HTTPException:
        raise 
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,detail=e)
    
    except SQLAlchemyError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,detail="Database error occurred during user authentication.")

async def get_user(db:AsyncSession,user_id:uuid.UUID):
    try:
        query=(
            select(models.User)
            .where(
                models.User.id == user_id
            )
        )
        result=await db.execute(query)
        user=result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User does not exist.")
        return {
            "username":user.username,
            "email":user.email
        }
    except HTTPException:
        raise 
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,detail=e)
    
    except SQLAlchemyError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,detail="Database error occurred during user authentication.")



    




    






