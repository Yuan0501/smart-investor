from sqlalchemy.orm import Session
from ..models import Subscription, Stock
from uuid import UUID
import yfinance as yf


class SubscriptionRepo:
    def __init__(self, db: Session):
        self.db = db
    
    def get_user_subscriptions(self, user_id: UUID):
        subscriptions = self.db.query(Subscription).filter(Subscription.user_id == user_id).all()

        results = []
        for sub in subscriptions:
            try:
                stock = yf.Ticker(sub.ticker)
                stock_info = stock.info
            
                current_price = stock_info.get("currentPrice", "N/A")
                previous_close = stock_info.get("previousClose", "N/A")

                if current_price != "N/A" and previous_close != "N/A":
                    change_percent = ((current_price - previous_close) / previous_close) * 100
                    change_percent_display = f"{change_percent:+.2f}%"
                
                else:
                    change_percent = "N/A"
                
                results.append({
                    "ticker":sub.ticker,
                    "name": sub.stock.name,
                    "currentPrice": current_price,
                    "changePercent": change_percent_display,
                    "subscribed_at": sub.created_at
                })

            except:
                results.append({
                    "ticker":sub.ticker,
                    "name": sub.stock.name,
                    "currentPrice": "N/A",
                    "changePercent": "N/A",
                    "subscribed_at": sub.created_at
                })
        
        return results
    

    def add_subscription(self,user_id:UUID, ticker:str):
        ticker_upper = ticker.upper()

        # Check if the subscription already exists
        existing = self.db.query(Subscription).filter(
            Subscription.user_id == user_id,
            Subscription.ticker == ticker_upper
        ).first()

        if existing:
            return None
        
        stock = self.db.query(Stock).filter(Stock.ticker == ticker_upper).first()
        # create new stock entry if not exists
       
        new_subscription = Subscription(user_id=user_id,ticker=ticker_upper)
        self.db.add(new_subscription)
        self.db.commit()
        self.db.refresh(new_subscription)
        return new_subscription
    

    def is_subscribed(self, user:UUID, ticker:str):
        ticker_upper = ticker.upper()
        return self.db.query(Subscription).filter(
            Subscription.user_id == user,
            Subscription.ticker == ticker_upper
        ).first() is not None
    

    def remove_subscription(self, user:UUID, ticker:str):
        ticker_upper = ticker.upper()
        subscription = self.db.query(Subscription).filter(
            Subscription.user_id == user,
            Subscription.ticker == ticker_upper
        ).first()

        if subscription:
            self.db.delete(subscription)
            self.db.commit()
            return True
        return False
    
            


