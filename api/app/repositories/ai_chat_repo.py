from sqlalchemy.orm import Session
from sqlalchemy import asc,func
from uuid import UUID,uuid4
from ..models import ChatSession, ChatMessage

class ChatRepo:
    def __init__(self, db:Session):
        self.db = db
    
    def create_session(self, user_id:UUID, session_type: str = "stock_analysis", title: str = "New Chat") -> ChatSession:
        session = ChatSession(id=uuid4(), user_id=user_id, session_type=session_type, title=title)
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session
    
    def get_session(self, session_id:UUID, user_id: UUID) -> ChatSession:
        return self.db.query(ChatSession).filter(ChatSession.id == session_id, ChatSession.user_id == user_id).first()
    
    def get_user_sessions(self, user_id:UUID, session_type: str=None) -> list:
        query = self.db.query(ChatSession).filter(ChatSession.user_id == user_id)
        if session_type:
            query = query.filter(ChatSession.session_type == session_type)

        return query.order_by(ChatSession.updated_at.desc()).all()
    

    def get_messages(self, session_id:UUID)->list:
        return self.db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(asc(ChatMessage.order)).all()
    
    def add_message(self, session_id:UUID, role:str, content:str) -> ChatMessage:
        max_order = self.db.query(func.max(ChatMessage.order)).filter(ChatMessage.session_id == session_id).scalar()
        next_order = (max_order + 1) if max_order else 1

        msg = ChatMessage(id=uuid4(),session_id=session_id, role=role, content=content, order=next_order)
        self.db.add(msg)
        self.db.commit()
        self.db.refresh(msg)
        return msg
    
    def delete_session(self, session_id:UUID, user_id:UUID) -> bool :
        session = self.get_session(session_id, user_id)
        if session:
            self.db.delete(session)
            self.db.commit()
            return True
        return False
    


