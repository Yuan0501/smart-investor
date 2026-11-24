// Shared display helpers.

/**
 * Currency prefix for a ticker's prices.
 *
 * Yahoo index tickers start with "^" (e.g. ^GSPC, ^DJI). An index level is
 * in points, not dollars, so it gets no "$". Everything else is "$".
 */
export function priceUnit(ticker: string | undefined | null): string {
  return ticker?.startsWith("^") ? "" : "$";
}
