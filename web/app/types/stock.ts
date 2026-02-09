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
}
