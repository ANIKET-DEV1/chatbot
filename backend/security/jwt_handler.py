from fastapi import HTTPException, status,Response,Request
from jose import jwt, JWTError

from datetime import datetime, timedelta, timezone
import logging,uuid
from schemas.token import TokenData
from config.config import get_app

logger = logging.getLogger("auth_engine")
system = get_app()
secret_key = system.SECRET_KEY.get_secret_value()
algorithm = system.ALGORITHM.get_secret_value()


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(days=7))
    return jwt.encode(
        {
            **data,
            "iat": int(now.timestamp()),
            "exp": int(expire.timestamp()),
        },
        key=secret_key,
        algorithm=algorithm,
    )


async def verify_token(token: str) -> TokenData:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid token or expired session",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, secret_key, algorithms=[algorithm])
        user_id: str | None = payload.get("sub")
        iat: int | None = payload.get("iat")

        if user_id is None:
            raise credentials_exception

        return TokenData(user_id=user_id, time=iat)

    except JWTError as exc:
        logger.warning("JWT verification failed: %s", exc)
        raise credentials_exception from exc

    
def set_auth_cookies(response: Response, token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,  
        samesite="lax", 
        max_age=system.ACCESS_TOKEN_EXPIRE_MINUTE * 60,
    )


