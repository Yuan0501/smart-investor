// Define the structure of subscription data returned from the backend
export interface Subscription {
    ticker: string;              // Stock ticker symbol (e.g., "AAPL")
    name: string;                // Company name (e.g., "Apple Inc.")
    currentPrice: number | string; // Current stock price or "N/A"
    changePercent: string;       // Percentage change with +/- sign (e.g., "+2.45%")
    subscribed_at: string;       // ISO datetime string of when user subscribed
  }
  
  // API response wrapper for subscription list
  export interface SubscriptionsResponse {
    subscriptions: Subscription[];
  }
  
  // API response for add/remove operations
  export interface SubscriptionActionResponse {
    message: string;
  }