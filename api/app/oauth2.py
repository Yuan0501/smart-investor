from typing import Annotated
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

from . import JWTtoken
from .repositories.user_repo import UserRepo
from .database import get_db


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db:Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    email = JWTtoken.verify_token(token, credentials_exception)
    user_repo = UserRepo(db)
    user = user_repo.get_user_by_email(email)
    db.close()

    if user is None:
        raise credentials_exception
    
    return user




     
    