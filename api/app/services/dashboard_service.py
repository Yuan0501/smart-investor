import yfinance as yf
from typing import List, Optional
from datetime import datetime

MARKET_INDICES = [
    {"symbol": "^GSPC", "name": "S&P 500"},
    {"symbol": "^IXIC", "name": "NASDAQ"},
    {"symbol": "^DJI", "name": "Dow Jones"},
]

class DashboardService:
    def get_market_indices(self) -> List[dict]:
        results = []

        for idx in MARKET_INDICES:
            try:
                ticker = yf.Ticker(idx["symbol"])
                info = ticker.info

                price = (
                    info.get("regularMarketPrice")
                    or info.get("currentPrice")
                    or 0
                )

                prev_close = info.get("regularMarketPreviousClose") or info.get("previousClose")
                change = 0.0
                change_pct = 0.0

                if price and prev_close and prev_close > 0:
                    change = round(price - prev_close, 2)
                    change_pct = round((change / prev_close) * 100, 2)
                
                results.append({
                    "symbol": idx["symbol"],
                    "name": idx["name"],
                    "price": round(price, 2),
                    "change": change,
                    "change_percent": change_pct,
                })

            except Exception:
                results.append({
                    "symbol": idx["symbol"],
                    "name": idx["name"],
                    "price": 0,
                    "change": 0,
                    "change_percent": 0,
                })
        
        return results
    

    def get_stock_movers(self, tickers: List[str], limit: int = 6) -> List[dict]:
        movers = []
        for t in tickers:
            try:
                ticker = yf.Ticker(t)
                info = ticker.info

                price = info.get("currentPrice") or info.get("regularMarketPrice")
                prev_close = info.get("previousClose")
                name =info.get("shortName") or info.get("longName") or t

                change = None
                change_pct = None
                if price and prev_close and prev_close > 0:
                    change = round(price - prev_close, 2)
                    change_pct = round((change / prev_close) * 100, 2)

                    movers.append({
                        "ticker": t,
                        "name": name,
                        "price": round(price, 2) if price else None,
                        "change": change,
                        "change_percent": change_pct,
                    })
            except Exception:
                movers.append({
                    "ticker": t,
                    "name": t,
                    "price": None,
                    "change": None,
                    "change_percent": None,
                })
        movers.sort(key=lambda m: abs(m["change_percent"] if m["change_percent"] is not None else 0), reverse=True)
        return movers[:limit]
    

    def get_aggregate_news(self, tickers: List[str], per_ticker: int = 3, total_limit: int = 10) -> List[dict]:
        all_articles = []
        seen_titles = set()

        for t in tickers:
            try:
                stock = yf.Ticker(t)
                raw_news = stock.news
                if not raw_news:
                    continue

                for item in raw_news[:per_ticker]:
                    content = item.get("content", {})
                    if not content:
                        continue

                    title = content.get("title", "").strip()
                    if not title or title in seen_titles:
                        continue
                    seen_titles.add(title)

                    provider = content.get("provider", {})
                    publisher = provider.get("displayName", "Unknown")

                    canonical_url = content.get("canonicalUrl", {})
                    link = canonical_url.get("url", "")

                    published_at = content.get("pubDate", "")

                    summary = content.get("summary", "")
                    if summary:
                        import re
                        summary = re.sub(r"<[^>]*>", "", summary).strip()
                        if len(summary) > 200:
                            summary = summary[:197] + "..."

                    thumbnail_url = None
                    thumb_data = content.get("thumbnail")
                    if thumb_data and isinstance(thumb_data, dict):
                        resolutions = thumb_data.get("resolutions", [])
                        if resolutions:
                            for res in resolutions:
                                if res.get("tag") == "170x128":
                                    thumbnail_url = res.get("url")
                                    break
                            if not thumbnail_url:
                                thumbnail_url = thumb_data.get("originalUrl", resolutions[0].get("url"))
                    
                    all_articles.append({
                        "title":title,
                        "publisher": publisher,
                        "link":link,
                        "published_at": published_at,
                        "thumbnail":thumbnail_url,
                        "summary":summary,
                        "ticker":t,
                    })
            except Exception:
                continue
        
        all_articles.sort(key=lambda a: a.get("published_at", ""), reverse=True)

        return all_articles[:total_limit]
    


    