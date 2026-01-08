from sqlalchemy.orm import Session
from ..models import User
from ..hashing import Hash


class UserRepo:
    def __init__(self, db: Session):
        self.db = db
    

    def createUser(self, email:str, password: str):
        hashedPassword = Hash.hash_password(password)
        new_user = User(email=email, password_hash=hashedPassword)
        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)
        return new_user
    
    def exists(self, email:str):
        user = self.db.query(User).filter(User.email==email).first()
        return user is not None
