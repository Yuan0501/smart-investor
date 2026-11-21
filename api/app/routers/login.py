from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from ..core.config import settings
from ..database import get_db
from ..hashing import Hash
from ..JWTtoken import create_access_token
from ..repositories.user_repo import UserRepo

router = APIRouter(
    prefix="/api/auth",
    tags=['Login']
)

@router.post("/login")
def login(user: Annotated[OAuth2PasswordRequestForm, Depends()], db=Depends(get_db)):
    repo = UserRepo(db)
    # OAuth2 form uses the "username" field; we put the email in it
    db_user = repo.get_user_by_email(user.username)

    # Same status and message whether the email is unknown or the password is wrong,
    # so the response doesn't reveal which emails are registered.
    if db_user is None or not Hash.verify(db_user.password_hash, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        data={"sub": db_user.email},
        expires_delta=timedelta(minutes=settings.access_token_expire_minutes),
    )
    return {"access_token": access_token, "token_type": "bearer"}
