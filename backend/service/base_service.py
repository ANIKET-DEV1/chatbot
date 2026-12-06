from sqlalchemy.ext.asyncio import  AsyncSession
from database.session import get_db

class BaseService():
     db:AsyncSession=get_db()