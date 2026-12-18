import logging
import re
from concurrent.futures import ThreadPoolExecutor
from typing import Callable, Iterable, List, Optional

from ..external import yf

logger = logging.getLogger(__name__)

MARKET_INDICES = [
    {"symbol": "^GSPC", "name": "S&P 500"},
    {"symbol": "^IXIC", "name": "NASDAQ"},
    {"symbol": "^DJI", "name": "Dow Jones"},
]

MAX_WORKERS = 8


def _run_parallel(func: Callable, items: Iterable) -> list:
    """Call func on every item concurrently (each call is a network request to Yahoo)
    and return the results in the same order as items."""
    items = list(items)
    if not items:
        return []
    with ThreadPoolExecutor(max_workers=min(MAX_WORKERS, len(items))) as pool:
        return list(pool.map(func, items))


def _fetch_index(idx: dict) -> dict:
    try:
        info = yf.Ticker(idx["symbol"]).info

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

        return {
            "symbol": idx["symbol"],
            "name": idx["name"],
            "price": round(price, 2),
            "change": change,
            "change_percent": change_pct,
        }
    except Exception:
        return {
            "symbol": idx["symbol"],
            "name": idx["name"],
            "price": 0,
            "change": 0,
            "change_percent": 0,
        }


def _fetch_mover(t: str) -> Optional[dict]:
    """Returns None when Yahoo has no usable price, so the stock is left out of movers."""
    try:
        info = yf.Ticker(t).info

        price = info.get("currentPrice") or info.get("regularMarketPrice")
        prev_close = info.get("previousClose")
        name = info.get("shortName") or info.get("longName") or t

        if price and prev_close and prev_close > 0:
            change = round(price - prev_close, 2)
            change_pct = round((change / prev_close) * 100, 2)
            return {
                "ticker": t,
                "name": name,
                "price": round(price, 2),
                "change": change,
                "change_percent": change_pct,
            }
        return None
    except Exception:
        return {
            "ticker": t,
            "name": t,
            "price": None,
            "change": None,
            "change_percent": None,
        }


def _pick_thumbnail(thumb_data) -> Optional[str]:
    if not thumb_data or not isinstance(thumb_data, dict):
        return None
    resolutions = thumb_data.get("resolutions", [])
    if not resolutions:
        return None
    for res in resolutions:
        if res.get("tag") == "170x128":
            return res.get("url")
    return thumb_data.get("originalUrl", resolutions[0].get("url"))


def _fetch_news(t: str) -> list:
    """Raw news items for one ticker; empty list on any error (logged)."""
    try:
        return yf.Ticker(t).news or []
    except Exception as e:
        logger.warning("Could not fetch news for %s: %s", t, e)
        return []


class DashboardService:
    def get_market_indices(self) -> List[dict]:
        return _run_parallel(_fetch_index, MARKET_INDICES)

    def get_stock_movers(self, tickers: List[str], limit: int = 6) -> List[dict]:
        movers = [m for m in _run_parallel(_fetch_mover, tickers) if m is not None]
        movers.sort(key=lambda m: abs(m["change_percent"] if m["change_percent"] is not None else 0), reverse=True)
        return movers[:limit]

    def get_aggregate_news(self, tickers: List[str], per_ticker: int = 3, total_limit: int = 10) -> List[dict]:
        all_articles = []
        seen_titles = set()

        # Fetch every ticker's news at once, then process in the original ticker order
        # so de-duplication behaves the same as before.
        news_per_ticker = _run_parallel(_fetch_news, tickers)

        for t, raw_news in zip(tickers, news_per_ticker):
            try:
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
                        summary = re.sub(r"<[^>]*>", "", summary).strip()
                        if len(summary) > 200:
                            summary = summary[:197] + "..."

                    all_articles.append({
                        "title": title,
                        "publisher": publisher,
                        "link": link,
                        "published_at": published_at,
                        "thumbnail": _pick_thumbnail(content.get("thumbnail")),
                        "summary": summary,
                        "ticker": t,
                    })
            except Exception:
                continue

        all_articles.sort(key=lambda a: a.get("published_at", ""), reverse=True)

        return all_articles[:total_limit]
