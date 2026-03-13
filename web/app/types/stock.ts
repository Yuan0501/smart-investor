export interface StockDetails {
  symbol: string;
  name: string;
  current_price: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  pe_ratio: number | null;
  market_cap: number | null;
  fifty_two_week_high: number | null;
  fifty_two_week_low: number | null;
  dividend_yield: number | null;
  average_volume: number | null;
  beta: number | null;
  eps: number | null;
  regular_market_change: number | null;
  regular_market_change_percent: number | null;
  post_market_price: number | null;
  post_market_change: number | null;
  post_market_change_percent: number | null;
}

export interface StockDataPoint {
  timestamp: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

export interface StockHistoryResponse {
  symbol: string;
  period: string;
  data: StockDataPoint[];
  base_price: number;
}

export type TimePeriod =
  | "1d"
  | "1w"
  | "1m"
  | "3m"
  | "6m"
  | "ytd"
  | "1y"
  | "2y"
  | "5y"
  | "10y"
  | "max";

export interface NewsArticle {
  title: string;
  publisher: string;
  link: string;
  published_at: string;
  thumbnail: string | null;
  summary: string | null;
  content_type: string | null;
  related_stocks: string[];
}

export interface StockNewsResponse {
  symbol: string;
  articles: NewsArticle[];
  count: number;
}
