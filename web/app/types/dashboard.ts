export interface MarketIndex {
  symbol: string;
  name: string;
  price: number;
  change: number;
  change_percent: number;
}

export interface StockMover {
  ticker: string;
  name: string;
  price: number | null;
  change: number | null;
  change_percent: number | null;
}

export interface DashboardOverviewResponse {
  user_name: string | null;
  indices: MarketIndex[];
  movers: StockMover[];
  stock_count: number;
}

export interface DashboardNewsArticle {
  title: string;
  publisher: string;
  link: string;
  published_at: string;
  thumbnail: string | null;
  summary: string | null;
  ticker: string | null;
}

export interface DashboardNewsResponse {
  articles: DashboardNewsArticle[];
  total: number;
}

export interface DashboardAiBriefResponse {
  brief: string;
  stocks_analyzed: number;
}
