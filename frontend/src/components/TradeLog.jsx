import { useEffect, useState, useRef, useCallback } from "react";
import { getTradeHistory, deleteAllTrades } from "../services/api";
import { gsap } from "gsap";
import { RefreshCw, TrendingUp, TrendingDown } from "lucide-react";

function TradeLog({ newTrade, botStatus, demoBalance }) {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastBuyPrice, setLastBuyPrice] = useState(null);
  const [tradeProfits, setTradeProfits] = useState({});
  const tableRef = useRef(null);
  const newRowRef = useRef(null);

  const isRunning = botStatus?.isRunning || false;

  const loadTradeHistory = useCallback(async () => {
    try {
      setLoading(true);
      // CRITICAL: Limit to 30 trades to reduce memory usage
      const response = await getTradeHistory(30);
      // Sort trades by timestamp DESC (newest first) to ensure correct order
      const sortedTrades = (response.trades || []).sort((a, b) => {
        const dateA = new Date(a.timestamp);
        const dateB = new Date(b.timestamp);
        return dateB.getTime() - dateA.getTime();
      });
      setTrades(sortedTrades);
    } catch (error) {
      console.error("Error loading trade history:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTradeHistory();
  }, [loadTradeHistory]);

  // Calculate profit for each trade
  useEffect(() => {
    if (newTrade?.trade && isRunning) {
      const trade = newTrade.trade;
      const price = parseFloat(trade.price);
      let profit = null;

      if (trade.trade_type === "BUY") {
        setLastBuyPrice(price);
      } else if (trade.trade_type === "SELL" && lastBuyPrice) {
        const profitAmount = price - lastBuyPrice;
        const profitPercent = (profitAmount / lastBuyPrice) * 100;
        profit = ((demoBalance || 1000) * profitPercent) / 100;

        setTradeProfits((prev) => ({
          ...prev,
          [trade.id]: profit,
        }));
        setLastBuyPrice(null);
      }

      setTrades((prev) => {
        const filtered = prev.filter((t) => t.id !== newTrade.trade.id);
        const updated = [newTrade.trade, ...filtered];
        const sorted = updated.sort((a, b) => {
          const dateA = new Date(a.timestamp);
          const dateB = new Date(b.timestamp);
          return dateB.getTime() - dateA.getTime();
        });
        // CRITICAL: Limit to 50 trades to prevent memory leak
        return sorted.slice(0, 50);
      });

      setTimeout(() => {
        if (newRowRef.current) {
          gsap.fromTo(
            newRowRef.current,
            { x: -50, opacity: 0, backgroundColor: "rgba(59, 130, 246, 0.1)" },
            {
              x: 0,
              opacity: 1,
              backgroundColor: "transparent",
              duration: 0.8,
              ease: "back.out(1.4)",
            }
          );
        }
      }, 50);
    }
  }, [newTrade, lastBuyPrice, isRunning, demoBalance]);

  const handleReset = async () => {
    if (window.confirm("Möchten Sie wirklich alle Trades löschen?")) {
      try {
        await deleteAllTrades();
        setTrades([]);
        gsap.from(tableRef.current, {
          opacity: 0,
          scale: 0.95,
          duration: 0.3,
          ease: "power2.out",
        });
      } catch (error) {
        console.error("Error deleting trades:", error);
        alert("Fehler beim Löschen der Trades");
      }
    }
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div
      ref={tableRef}
      className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-200 dark:border-slate-700 card-hover h-full"
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Trade Log
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Total Trades: {trades.length}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReset}
            disabled={trades.length === 0}
            className="px-4 py-2 rounded-xl font-semibold text-sm text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Alle Trades löschen"
          >
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              <span>Reset</span>
            </div>
          </button>
          <button
            onClick={loadTradeHistory}
            disabled={loading}
            className="px-4 py-2 rounded-xl font-semibold text-sm text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </div>
          </button>
        </div>
      </div>

      {/* Trade Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
        {loading ? (
          <div className="h-96 flex items-center justify-center text-slate-400 dark:text-slate-500">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>
        ) : trades.length > 0 ? (
          <div className="overflow-x-auto max-h-[600px] xl:max-h-[800px] 2xl:max-h-[1000px] overflow-y-auto">
            <table className="w-full">
              <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Symbol
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    Profit/Loss
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {trades.map((trade, index) => (
                  <tr
                    key={trade.id}
                    ref={index === 0 ? newRowRef : null}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-150"
                  >
                    <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">
                      {formatDate(trade.timestamp)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                          trade.trade_type === "BUY"
                            ? "bg-green-500/20 text-green-600 dark:text-green-400 border border-green-500/30"
                            : "bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30"
                        }`}
                      >
                        {trade.trade_type === "BUY" ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" />
                        )}
                        {trade.trade_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-lg font-bold bg-linear-to-r from-blue-500 to-indigo-500 bg-clip-text text-transparent">
                        ${parseFloat(trade.price).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-3 py-1 rounded-lg text-sm font-semibold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                        {trade.symbol}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300 italic">
                      {trade.signal_reason}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {trade.trade_type === "SELL" &&
                      tradeProfits[trade.id] !== undefined ? (
                        <span
                          className={`text-lg font-bold ${
                            tradeProfits[trade.id] > 0
                              ? "text-green-600 dark:text-green-400"
                              : tradeProfits[trade.id] < 0
                              ? "text-red-600 dark:text-red-400"
                              : "text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {tradeProfits[trade.id] > 0 ? "+" : ""}$
                          {tradeProfits[trade.id].toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400 dark:text-slate-500">
                          -
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-96 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-xl font-semibold mb-2">No trades yet</p>
            <p className="text-sm opacity-70">
              Trades will appear here when signals are generated
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default TradeLog;
