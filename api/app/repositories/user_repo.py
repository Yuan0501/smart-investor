from sqlalchemy.orm import Session
from ..models import User
from ..hashing import Hash
from uuid import UUID
from typing import Optional

class UserRepo:
    def __init__(self, db: Session):
        self.db = db
    

    def createUser(self, email:str, password: str, first_name: Optional[str] = None, last_name: Optional[str] = None):
        hashedPassword = Hash.hash_password(password)
        new_user = User(email=email, password_hash=hashedPassword, first_name=first_name, last_name=last_name)
        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)
        return new_user
    
    def updateUser(self, user_id:UUID, first_name: Optional[str]=None, last_name: Optional[str]=None) -> Optional[User]:
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            return None
        
        if first_name is not None:
            user.first_name = first_name
        
        if last_name is not None:
            user.last_name = last_name
        
        self.db.commit()
        self.db.refresh(user)
        return user

    
    def exists(self, email:str):
        return self.get_user_by_email(email) is not None
    
    
    def get_user_by_email(self, email:str):
        return self.db.query(User).filter(User.email==email).first()
