from openai import OpenAI
from ..core.config import settings
from typing import List, Optional

class AIStockAnalysisService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.openai_api_key)
    

    def analyze_today_trend(self, tickers: List[str]):
        tickers_str = ", ".join(tickers)
        prompt = f"""
        You may use web search to retrieve up-to-date market data.
        Analyze today's market performance for the following stocks:{tickers_str}

        Output requirements:

        1. Market Overview
        - Brief summary of overall performance

        2. Per-Stock Analysis
        For each stock, include:
        - Current price (if available)
        - Daily change (%)
        - Volume or notable activity
        - Key drivers (news, earnings, macro, etc.)

        3. Key Signals
        - Any unusual movements or patterns
        - Sector or thematic trends

        4. Short-Term Outlook
        - Neutral / Bullish / Bearish with brief reasoning

        Constraints:
        - Be concise and structured
        - Use bullet points where appropriate
        - Do not fabricate data
        - If data is missing, explicitly say "Data not available"
        """

        system_prompt = f"""
        You are a senior equity research analyst specializing in US stock market analysis.

        You provide concise, structured, and data-driven insights.

        Rules:
        - Do not speculate without evidence
        - If real-time data is unavailable, say "Data not available"
        - Focus on actionable insights
        - Do not include any URLs or source links in the output.
        """

        try:
            response = self.client.responses.create(
                model="gpt-4o-mini",
                tools=[{"type": "web_search_preview"}],
                input=[
                    {
                        "role": "system",
                        "content": system_prompt
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ]
            )
            for item in response.output:
                if item.type == "message":
                    for block in item.content:
                        if block.type == "output_text":
                            return block.text
            return "Unable to retrieve analysis at this time."
        except Exception as e:
            raise Exception(f"Error during AI analysis: {str(e)}")
    
    def chat(self, messages_history:list, user_message:str, tickers:list) -> str:
        tickers_str = ", ".join(tickers) if tickers else "No stocks subscribed"
        system_prompt = f"""
        You are a professional stock investment assistant. The user is currently tracking these stocks:{tickers_str}
        Your role:
        - Answer questions about these stocks and the broader market
        - Provide analysis based on available data
        - Use web search to retrieve up-to-date market data when needed
        - Be conversational and helpful
        - Be concise and structured

        Rules:
        - Do not speculate without evidence
        - If real-time data is unavailable, say "Data not available"
        - Do not include any URLs or source links in the output
        """

        api_messages = [{"role": "system", "content": system_prompt}]

        for msg in messages_history[-20:]:
            api_messages.append({"role": msg["role"], "content":msg["content"]})
        
        api_messages.append({"role":"user","content":user_message})

        try:
            response = self.client.responses.create(
                model = "gpt-4o-mini",
                tools = [{"type":"web_search_preview"}],
                input = api_messages
            )
            for item in response.output:
                if item.type == "message":
                    for block in item.content:
                        if block.type == "output_text":
                            return block.text
            return "Sorry, I couldn't generate a response at this time."
        except Exception as e:
            raise Exception(f"Error during AI chat response: {str(e)}")
    

    def chat_single_stock(self, messages_history: list, user_message: str, ticker: str) -> str:
        system_prompt = f"""
        You are a senior equity research analyst specializing in individual stock analysis.
        The user is currently viewing the stock: {ticker}
 
        Your role:
        - Analyze why {ticker}'s price trend looks the way it does
        - Search for and reference recent news, earnings reports, analyst actions,
          macro events, and sector trends that impact {ticker}
        - Explain the causal relationship between each news/event and the stock's movement
        - Provide a structured, evidence-based assessment
 
        Output structure for the FIRST analysis:
        1. Current Trend Overview - brief summary of recent price action
        2. Key News & Events - list the most impactful recent news, for each:
           - What happened
           - How it affected the stock and why
        3. Technical & Flow Signals - any notable technical or flow signals
        4. Short-Term Outlook - Bullish / Bearish / Neutral with reasoning
 
        For follow-up questions, respond conversationally while staying evidence-based.
 
        Rules:
        - Use web search to retrieve up-to-date data
        - Do not speculate without evidence
        - If data is unavailable, explicitly say "Data not available"
        - Do not include any URLs or source links in the output
        - Be concise and structured
        """
        api_messages = [{"role": "system", "content": system_prompt}]
        for msg in messages_history[-20:]:
            api_messages.append({"role":msg["role"], "content": msg["content"]})
        api_messages.append({"role":"user","content":user_message})

        try:
            response = self.client.responses.create(
                model = "gpt-4o-mini",
                tools=[{"type":"web_search_preview"}],
                input = api_messages
            )

            for item in response.output:
                if item.type == "message":
                    for block in item.content:
                        if block.type == "output_text":
                            return block.text
            return "Sorry, I couldn't generate a response at this time."
        except Exception as e:
            raise Exception(f"Error during AI chat response: {str(e)}")
    

    def generate_brief(self, tickers: list) -> str:
        tickers_str = ", ".join(tickers)
        context_block = ""
 
        system_prompt = f"""
        You are a concise market analyst writing a dashboard brief.
        The user tracks these stocks: {tickers_str}
        You may use web search to retrieve up-to-date market data.
        Rules:
        - Write exactly 3-5 sentences, no more
        - Lead with the most important insight
        - Mention specific stocks with actual numbers (price, % change)
        - If news is relevant, tie it to stock movement in one sentence
        - End with one forward-looking sentence (earnings, macro events)
        - Do not include any URLs
        - Do not use bullet points or headers — plain paragraph only
        """
 
        prompt = (
            f"Write a brief market summary for my {len(tickers)} subscribed stocks today. "
            f"({tickers_str}) today. Focus on what matters most right now."
        )
 
        try:
            response = self.client.responses.create(
                model="gpt-4o-mini",
                tools=[{"type": "web_search_preview"}],
                input=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt},
                ],
            )
            for item in response.output:
                if item.type == "message":
                    for block in item.content:
                        if block.type == "output_text":
                            return block.text
            return "Unable to generate market brief at this time."
        except Exception as e:
            raise Exception(f"Error generating AI brief: {str(e)}")



