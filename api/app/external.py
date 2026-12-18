"""The one place that decides which yfinance and OpenAI client the app uses.

Normally the real libraries. With MOCK_EXTERNAL_APIS=true, the fixed-latency
fakes from mocks.py, for load testing.
"""
import logging

from .core.config import settings

if settings.mock_external_apis:
    from .mocks import MockOpenAI as OpenAI, mock_yf as yf

    logging.getLogger(__name__).warning(
        "MOCK_EXTERNAL_APIS is on: yfinance and OpenAI are fakes with fixed latency"
    )
else:
    import yfinance as yf
    from openai import OpenAI
