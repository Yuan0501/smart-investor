"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

interface StockData {
  name: string;
  currentPrice: number;
}

export default function StockPage() {
  const params = useParams();
  const ticker = params.ticker as string;

  const [stock, setStock] = useState<StockData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    fetch(`http://localhost:8000/stocks/${ticker}`)
      .then((res) => res.json())
      .then((data) => {
        setStock(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [ticker]);

  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-500">Error: {error}</div>;
  if (!stock) return <div className="p-8">No data found</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {stock.name}
          </h2>
          <p className="text-3xl font-semibold text-green-600">
            ${stock.currentPrice.toFixed(2)}
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Ticker: {ticker.toUpperCase()}
          </p>
        </div>
      </div>
    </div>
  );
}
