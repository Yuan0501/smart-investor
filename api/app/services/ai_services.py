from openai import OpenAI
from ..core.config import settings
from typing import List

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
