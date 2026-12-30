from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from ..database import get_db
from ..models import User
from ..services.ai_services import AIStockAnalysisService
from ..schemas import ChatResponse, ChatMessageRequest, ChatSessionOut
from .. import oauth2
from ..rate_limit import limit_ai
from ..repositories.ai_chat_repo import ChatRepo
from ..repositories.subscription_repo import SubscriptionRepo

router = APIRouter(prefix="/api/ai-chat", tags=["AI-Chat"])

ai_service = AIStockAnalysisService()

@router.post("/send", response_model=ChatResponse, dependencies=[Depends(limit_ai("chat"))])
def send_message(request:ChatMessageRequest, user: User=Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    chat_repo = ChatRepo(db)
    sub_repo = SubscriptionRepo(db)

    if request.session_id:
        session = chat_repo.get_session(request.session_id, user.id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    else:
        if request.ticker:
            session_type = "single_stock_analysis"
            title = f"{request.ticker.upper()} Analysis"
        else:
            session_type = "stock_analysis"
            title = request.message[:30] + "..." if len(request.message) > 30 else request.message
        
        session = chat_repo.create_session(user.id, session_type = session_type, title=title)
    
    chat_repo.add_message(session.id, "user",request.message)

    all_messages = chat_repo.get_messages(session.id)

    message_history = [{"role": msg.role, "content": msg.content} for msg in all_messages[:-1]]
    session_id = session.id
    db.close()  # don't hold a connection while waiting for OpenAI

    try:
        if request.ticker:
            reply = ai_service.chat_single_stock(message_history, request.message, request.ticker)
        else:
            # Get user subscriptions
            subscriptions = sub_repo.get_user_subscriptions(user.id)
            tickers = [sub["ticker"] for sub in subscriptions] if subscriptions else []
            reply = ai_service.chat(message_history, request.message, tickers)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    
    # Save AI reply
    chat_repo.add_message(session_id,"assistant", reply)
     
    # Return full conversation
    updated_messages = chat_repo.get_messages(session_id)

    return ChatResponse(session_id=session_id, reply=reply,messages=updated_messages)


@router.get("/sessions", response_model=list[ChatSessionOut])
def get_chat_sessions(user: User=Depends(oauth2.get_current_user), db: Session = Depends(get_db)):
    chat_repo = ChatRepo(db)
    return chat_repo.get_user_sessions(user.id)


@router.get("/sessions/{session_id}/messages")
def get_session_messages(session_id: UUID, user:User=Depends(oauth2.get_current_user), db: Session = Depends(get_db)):
    chat_repo = ChatRepo(db)
    session = chat_repo.get_session(session_id, user.id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    
    messages = chat_repo.get_messages(session_id)
    
    return {"session_id": session_id, "title": session.title, "messages":messages}


@router.delete("/sessions/{session_id}")
def delete_chat_session(session_id:UUID, user: User=Depends(oauth2.get_current_user), db: Session = Depends(get_db)):
    chat_repo = ChatRepo(db)
    success = chat_repo.delete_session(session_id, user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    return {"detail": "Chat session deleted successfully"}
