from concurrent.futures import ThreadPoolExecutor
from sqlalchemy.orm import Session
from ..models import Subscription, Stock
from uuid import UUID
from ..external import yf

# Yahoo quoteType values the app can show and subscribe to: stocks, ETFs and
# indices (e.g. ^GSPC). Funds, crypto, currencies and futures are excluded.
SUPPORTED_QUOTE_TYPES = {"EQUITY", "ETF", "INDEX"}


def _fetch_price(ticker: str) -> dict:
    """Look up current price and change for one ticker. Network only, no DB access,
    so it is safe to run in a worker thread. Always returns both keys."""
    try:
        info = yf.Ticker(ticker).info
        # ETFs/funds often have no "currentPrice", only "regularMarketPrice"
        current_price = info.get("currentPrice") or info.get("regularMarketPrice")
        previous_close = info.get("previousClose") or info.get("regularMarketPreviousClose")

        if current_price is None:
            return {"currentPrice": "N/A", "priceChange": "N/A"}

        price_change = "N/A"
        if previous_close:
            price_change = f"{current_price - previous_close:+.2f}"
        return {"currentPrice": round(current_price, 2), "priceChange": price_change}
    except Exception:
        return {"currentPrice": "N/A", "priceChange": "N/A"}


class SubscriptionRepo:
    def __init__(self, db: Session):
        self.db = db

    def get_user_subscriptions(self, user_id: UUID):
        subscriptions = self.db.query(Subscription).filter(Subscription.user_id == user_id).all()
         # Read everything we need from the DB here, in the request thread:
         # the Session must not be touched from worker threads.
        rows = [{"ticker": sub.ticker, "name": sub.stock.name, "subscribed_at": sub.created_at} for sub in subscriptions]
        self.db.close()
        
        if not subscriptions:
            return []

        # Fetch prices for all tickers at the same time instead of one by one.
        with ThreadPoolExecutor(max_workers=min(8, len(rows))) as pool:
            prices = list(pool.map(_fetch_price, [row["ticker"] for row in rows]))

        return [
            {
                "ticker": row["ticker"],
                "name": row["name"],
                "currentPrice": price["currentPrice"],
                "priceChange": price["priceChange"],
                "subscribed_at": row["subscribed_at"],
            }
            for row, price in zip(rows, prices)
        ]
    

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
            self.db.close()
            try:
                stock_data = yf.Ticker(ticker_upper)
                info = stock_data.info

                if not info or info.get('regularMarketPrice') is None:
                    return False

                # Only stocks, ETFs and indices, same rule as search
                if info.get('quoteType') not in SUPPORTED_QUOTE_TYPES:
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
                if quote.get('quoteType') in SUPPORTED_QUOTE_TYPES:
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

            quote_type = info.get('quoteType')
            if quote_type not in SUPPORTED_QUOTE_TYPES:
                return []

            return [{
                "ticker": ticker_upper,
                "name" : info.get('longName', info.get('shortName', ticker_upper)),
                # Readable name ("NasdaqGM") like search's exchDisp; fall back to the code ("NGM")
                "exchange": info.get('fullExchangeName') or info.get('exchange', 'N/A'),
                "type": quote_type
            }]

        except Exception:
            return []

    
            


