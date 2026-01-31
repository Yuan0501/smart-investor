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
        if not stock:
            try:
                stock_data = yf.Ticker(ticker_upper)
                info = stock_data.info

                if not info or info.get('regularMarketPrice') is None:
                    return False
                
                stock_name = info.get('longName', info.get('shortName', ticker_upper))
                # create
                stock = Stock(ticker=ticker_upper, name=stock_name)
                self.db.add(stock)
                self.db.commit()
            except Exception as e:
                return False
            
        # create subscription
        new_subscription = Subscription(user_id=user_id,ticker=ticker_upper)
        self.db.add(new_subscription)
        self.db.commit()
        self.db.refresh(new_subscription)
        return new_subscription
    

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
    

    def search_stocks(self, query:str, limit: int = 10):
        try:
            search = yf.Search(query, max_results=limit)

            if not hasattr(search, 'quotes') or not search.quotes:
                return self._try_exact_match(query)
            
            results = []
            for quote in search.quotes:
                if quote.get('quoteType') == 'EQUITY':
                    results.append({
                        "ticker": quote.get('symbol', ''),
                        "name": quote.get('longname', '') or quote.get('shortname', ''),
                        "exchange":quote.get('exchDisp', 'N/A'),
                        "type": quote.get('quoteType', '')
                    })
            if not results:
                return self._try_exact_match(query)
            return results
        except Exception as e:
            return self._try_exact_match(query)
    
    def _try_exact_match(self, ticker: str):
        try:
            ticker_upper = ticker.upper()
            stock_data = yf.Ticker(ticker_upper)
            info = stock_data.info

            if not info or info.get('regularMarketPrice') is None:
                return []
            
            return [{
                "ticker": ticker_upper,
                "name" : info.get('longName', info.get('shortName', ticker_upper)),
                "exchange": info.get('exchange', 'N/A'),
                "type": "EQUITY"
            }]

        except:
            return []

    
            


