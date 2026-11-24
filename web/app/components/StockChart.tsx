"use client";

import {
  AreaChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";
import { StockDataPoint } from "../types/stock";
import { priceUnit } from "../utils/format";

// Format a price for display, e.g. "$123.45" or "7201.09" for an index
function formatPrice(value: number, unit: string): string {
  return `${unit}${value.toFixed(2)}`;
}

// Hover tooltip. Defined outside StockChart so React keeps the same
// component between renders instead of remounting a new one each time.
type ChartTooltipProps = Partial<
  Pick<TooltipContentProps<ValueType, NameType>, "active" | "payload">
> & {
  period: string;
  unit: string;
};

function ChartTooltip({ active, payload, period, unit }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0].payload as StockDataPoint;
  return (
    <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
      <p className="text-xs text-gray-600 mb-1">
        {new Date(data.timestamp).toLocaleString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: period === "1d" ? "2-digit" : undefined,
          minute: period === "1d" ? "2-digit" : undefined,
        })}
      </p>
      <p className="text-sm font-semibold text-gray-900">
        Price: {formatPrice(data.price, unit)}
      </p>
      <p className="text-xs text-gray-600">
        Open: {formatPrice(data.open, unit)}
      </p>
      <p className="text-xs text-gray-600">
        High: {formatPrice(data.high, unit)}
      </p>
      <p className="text-xs text-gray-600">
        Low: {formatPrice(data.low, unit)}
      </p>
      <p className="text-xs text-gray-600">
        Volume: {data.volume.toLocaleString()}
      </p>
    </div>
  );
}

interface StockChartProps {
  data: StockDataPoint[];
  period: string;
  basePrice: number;
  ticker: string;
}

export default function StockChart({
  data,
  period,
  basePrice,
  ticker,
}: StockChartProps) {
  // Format the x-axis timestamp
  const formatXAxis = (timestamp: string) => {
    const date = new Date(timestamp);

    if (period === "1d") {
      // 1d: show hour:minute
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } else if (["1w", "1m"].includes(period)) {
      // 1w / 1m: show month and day
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } else {
      // longer periods: show year and month
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
      });
    }
  };

  // "$" for stocks/ETFs, none for indices
  const unit = priceUnit(ticker);

  // Line color depends on whether price is up or down for the period
  const currentPrice = data[data.length - 1]?.price || 0;
  const priceChange = currentPrice - basePrice;
  const isPositive = priceChange >= 0;

  const strokeColor = isPositive ? "#10b981" : "#ef4444"; // green when up, red when down
  const gradientId = isPositive ? "colorPositive" : "colorNegative";

  if (data.length === 0) {
    return (
      <div className="h-[400px] flex items-center justify-center text-gray-500">
        No data available
      </div>
    );
  }

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
        >
          <defs>
            {/* Gradient for up (green) */}
            <linearGradient id="colorPositive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>

            {/* Gradient for down (red) */}
            <linearGradient id="colorNegative" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatXAxis}
            stroke="#6b7280"
            style={{ fontSize: "12px" }}
            minTickGap={50}
          />
          <YAxis
            tickFormatter={(value: number) => formatPrice(value, unit)}
            stroke="#6b7280"
            style={{ fontSize: "12px" }}
            domain={["auto", "auto"]}
          />
          <Tooltip
            content={({ active, payload }) => (
              <ChartTooltip
                active={active}
                payload={payload}
                period={period}
                unit={unit}
              />
            )}
          />
          <Area
            type="monotone"
            dataKey="price"
            stroke={strokeColor}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
