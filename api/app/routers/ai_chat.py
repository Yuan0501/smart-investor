from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from ..database import get_db
from ..models import User
from ..services.ai_services import AIStockAnalysisService
from ..schemas import ChatResponse, ChatMessageRequest, ChatSessionOut
from .. import oauth2
from ..repositories.ai_chat_repo import ChatRepo
from ..repositories.subscription_repo import SubscriptionRepo

router = APIRouter(prefix="/api/ai-chat", tags=["AI-Chat"])

ai_service = AIStockAnalysisService()

@router.post("/send", response_model=ChatResponse)
def send_message(request:ChatMessageRequest, user: User=Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    chat_repo = ChatRepo(db)
    sub_repo = SubscriptionRepo(db)

    if request.session_id:
        session = chat_repo.get_session(request.session_id, user.id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    else:
        title = request.message[:30] + "..." if len(request.message) > 30 else request.message
        session = chat_repo.create_session(user.id, title=title)
    
    chat_repo.add_message(session.id, "user",request.message)

    all_messages = chat_repo.get_messages(session.id)

    message_history = [{"role": msg.role, "content": msg.content} for msg in all_messages[:-1]]
    # Get user subscriptions
    subscriptions = sub_repo.get_user_subscriptions(user.id)
    tickers = [sub["ticker"] for sub in subscriptions] if subscriptions else []

    # Call AI
    try:
        reply = ai_service.chat(message_history, request.message, tickers)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    
    # Save AI reply
    chat_repo.add_message(session.id,"assistant", reply)
     
    # Return full conversation
    updated_messages = chat_repo.get_messages(session.id)

    return ChatResponse(session_id=session.id, reply=reply,messages=updated_messages)

