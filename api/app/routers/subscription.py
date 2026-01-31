from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..repositories.subscription_repo import SubscriptionRepo
from .. import oauth2
from ..models import User

router = APIRouter(
    prefix="/api/subscription",
    tags=["Subscription"]
)

@router.get('/')
def get_subscriptions(user: User= Depends(oauth2.get_current_user), db: Session = Depends(get_db)):
    subscription_repo = SubscriptionRepo(db)
    subscriptions = subscription_repo.get_user_subscriptions(user.id)
    return {"subscriptions": subscriptions}


@router.post('/{ticker}', status_code=status.HTTP_201_CREATED)
def add_subscription(ticker: str, user:User=Depends(oauth2.get_current_user), db:Session = Depends(get_db)):

    subscription_repo = SubscriptionRepo(db)
    subscription = subscription_repo.add_subscription(user.id, ticker)

    if subscription is False:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Stock {ticker.upper()} does not exist")
    
    if subscription is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Already subscribed to {ticker.upper()}")
    
    return {"message": f"Subscribed to {ticker.upper()} successfully"}


@router.delete('/{ticker}')
def remove_subscription(ticker: str, user: User = Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    subscription_repo = SubscriptionRepo(db)

    success = subscription_repo.remove_subscription(user.id, ticker)

    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Subscription to {ticker.upper()} not found")
    
    return {"message": f"Unsubscribed from {ticker.upper()} successfully"}


@router.get('/search')
def search_stocks(q: str, limit: int = 10, user: User = Depends(oauth2.get_current_user), db:Session = Depends(get_db)):
    if not q or len(q.strip()) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Search query cannot be empty")
    
    if limit < 1 or limit > 50:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Limit must be between 1 and 50")
    
    subscription_repo = SubscriptionRepo(db)
    results = subscription_repo.search_stocks(q.strip(), limit)

    return {"results": results, "query": q, "count":len(results)}

    

    

    