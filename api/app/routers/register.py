from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from ..schemas import UserCreate, UserResponse
from ..database import get_db
from ..repositories.user_repo import UserRepo
from .. import oauth2
from ..models import User


router = APIRouter(
    prefix="/api",
    tags=['Register']
    )


@router.post("/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(user: UserCreate,db: Session = Depends(get_db)):
    repo = UserRepo(db)

    if repo.exists(user.email):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail=f"User with email {user.email} already exists")
    try:
        new_user = repo.createUser(email = user.email, password = user.password)
        return new_user
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail="Failed to create user due to a database error.")

    
@router.get("/user/me", response_model=UserResponse)
def get_user_info(current_user: User = Depends(oauth2.get_current_user)):
    return current_user



