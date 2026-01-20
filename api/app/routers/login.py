from fastapi import APIRouter, Depends, HTTPException, status
from ..schemas import UserLogin
from ..database import get_db
from ..repositories.user_repo import UserRepo
from ..hashing import Hash
from ..JWTtoken import create_access_token
from typing import Annotated
from fastapi.security import OAuth2PasswordRequestForm

router = APIRouter(
    prefix="/api/auth",
    tags=['Login']
)

@router.post("/login")
def login(user: Annotated[OAuth2PasswordRequestForm, Depends()], db=Depends(get_db)):
    repo = UserRepo(db)
    email = user.username
    # get user from database
    db_user = repo.get_user_by_email(email)

    # check if user exists in database
    if not repo.exists(email):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"Invalid Credentials")
    
    # check if password is correct
    if not Hash.verify(db_user.password_hash, user.password):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"Incorrect Password")
    
    #generate token
    access_token = create_access_token(data={"sub": db_user.email} )
    return {"access_token":access_token, "token_type": "bearer"}

