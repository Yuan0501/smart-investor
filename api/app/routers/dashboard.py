from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from .. import oauth2
from ..rate_limit import limit_ai
from ..services.dashboard_service import DashboardService
from ..services.ai_services import AIStockAnalysisService
from ..schemas_dashboard import (DashboardOverviewResponse, DashboardNewsResponse, DashboardAiBriefResponse)
from ..repositories.subscription_repo import SubscriptionRepo


router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

dashboard_service = DashboardService()
ai_service = AIStockAnalysisService()


@router.get("/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(user: User = Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    sub_repo = SubscriptionRepo(db)

    indices = dashboard_service.get_market_indices()
    subscriptions = sub_repo.get_user_subscriptions(user.id)
    tickers = [sub["ticker"] for sub in subscriptions] if subscriptions else []

    movers = []
    if tickers:
        movers = dashboard_service.get_stock_movers(tickers, limit=6)
    
    user_name = user.first_name or user.email.split("@")[0]
    return DashboardOverviewResponse(
        user_name=user_name,
        indices=indices,
        movers=movers,
        stock_count=len(tickers)
    )


@router.get("/news", response_model=DashboardNewsResponse)
def get_dashboard_news(limit:int = 10, user:User=Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    sub_repo = SubscriptionRepo(db)
    subscriptions = sub_repo.get_user_subscriptions(user.id)
    tickers = [sub["ticker"] for sub in subscriptions] if subscriptions else []

    if not tickers:
        return DashboardNewsResponse(articles=[], total=0)
    
    articles = dashboard_service.get_aggregate_news(tickers, per_ticker=3, total_limit=limit)
    return DashboardNewsResponse(articles=articles, total=len(articles))


@router.get("/ai-brief", response_model=DashboardAiBriefResponse, dependencies=[Depends(limit_ai("brief"))])
def get_dashboard_ai_brief(user: User = Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    sub_repo = SubscriptionRepo(db)
    subscriptions = sub_repo.get_user_subscriptions(user.id)
    tickers = [sub["ticker"] for sub in subscriptions] if subscriptions else []

    if not tickers:
        return DashboardAiBriefResponse(brief="Subscribe to stocks to get an AI-generated market brief.", stocks_analyzed=0)
    
    try:
        brief = ai_service.generate_brief(tickers)
    
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    return DashboardAiBriefResponse(brief=brief, stocks_analyzed=len(tickers))
    