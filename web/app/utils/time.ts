// Shared time helpers.

/**
 * Relative time for news timestamps: "Just now", "5m ago", "3h ago",
 * "Yesterday", "4d ago", or a short date ("Nov 24") after a week.
 *
 * Used by the dashboard news feed and the stock page news section,
 * which previously each had their own copy.
 */
export function timeAgo(isoString: string): string {
  if (!isoString) return "";
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
