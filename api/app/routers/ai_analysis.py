from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..schemas import TodayTrendResponse
from ..models import User
from .. import oauth2
from ..repositories.subscription_repo import SubscriptionRepo
from ..services.ai_services import AIStockAnalysisService


router = APIRouter(
    prefix="/api/ai-analysis",
    tags=["ai-analysis"]
)

ai_service = AIStockAnalysisService()

@router.get("/today-trend", response_model=TodayTrendResponse)
def analyze_today_trend(
    user: User=Depends(oauth2.get_current_user),
    db:Session = Depends(get_db)
):
    subscription_repo = SubscriptionRepo(db)
    subscriptions = subscription_repo.get_user_subscriptions(user.id)

    if not subscriptions:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No subscriptions found. Please subscribe to stocks to get analysis.")
    
    tickers = [sub['ticker'] for sub in subscriptions]

    try:
        analysis = ai_service.analyze_today_trend(tickers)
        return TodayTrendResponse(analysis=analysis, stocks_analyzed=len(tickers))
    
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))



