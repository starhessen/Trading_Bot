import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from "lucide-react";

function ProfitPanel({ newTrade, botStatus, demoBalance }) {
  const [startBalance, setStartBalance] = useState(demoBalance || 1000);
  const [currentProfit, setCurrentProfit] = useState(0);
  const [tradeHistory, setTradeHistory] = useState([]);
  const [lastBuyPrice, setLastBuyPrice] = useState(null);

  const isRunning = botStatus?.isRunning || false;

  // Initialize start balance when demoBalance changes
  useEffect(() => {
    if (demoBalance) {
      setStartBalance(demoBalance);
    }
  }, [demoBalance]);

  // Reset when bot starts
  useEffect(() => {
    if (isRunning) {
      setCurrentProfit(0);
      setTradeHistory([]);
      setLastBuyPrice(null);
    }
  }, [isRunning]);

  // Track trades and calculate profit
  useEffect(() => {
    if (newTrade?.trade && isRunning) {
      const trade = newTrade.trade;
      const price = parseFloat(trade.price);

      if (trade.trade_type === "BUY") {
        setLastBuyPrice(price);
        setTradeHistory((prev) => [
          ...prev,
          { type: "BUY", price, timestamp: Date.now() },
        ]);
      } else if (trade.trade_type === "SELL" && lastBuyPrice) {
        const profitAmount = price - lastBuyPrice;
        const profitPercent = (profitAmount / lastBuyPrice) * 100;
        const tradeProfit = (startBalance * profitPercent) / 100;

        setCurrentProfit((prev) => prev + tradeProfit);
        setTradeHistory((prev) => [
          ...prev,
          { type: "SELL", price, profit: tradeProfit, timestamp: Date.now() },
        ]);
        setLastBuyPrice(null);
      }
    }
  }, [newTrade, lastBuyPrice, startBalance, isRunning]);

  const currentBalance = startBalance + currentProfit;
  const profitPercent = (currentProfit / startBalance) * 100;

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shadow-lg">
      <div className="max-w-[2400px] mx-auto px-6 md:px-8 lg:px-12 xl:px-16 py-4">
        <div className="flex items-center justify-between gap-6">
          {/* Title */}
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Demo Trading
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isRunning ? "Live Performance" : "Bereit zum Starten"}
              </p>
            </div>
          </div>

          {/* Stats in one row */}
          <div className="flex items-center gap-8">
            {/* Start Balance */}
            <div className="text-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Start
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                ${startBalance.toFixed(2)}
              </p>
            </div>

            {/* Current Balance */}
            <div className="text-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Aktuell
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                ${currentBalance.toFixed(2)}
              </p>
            </div>

            {/* Profit/Loss */}
            <div
              className={`flex items-center gap-3 px-4 py-2 rounded-xl border-2 ${
                currentProfit > 0
                  ? "bg-green-500/10 border-green-500/30"
                  : currentProfit < 0
                  ? "bg-red-500/10 border-red-500/30"
                  : "bg-slate-500/10 border-slate-500/30"
              }`}
            >
              {currentProfit > 0 ? (
                <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
              ) : currentProfit < 0 ? (
                <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
              ) : (
                <DollarSign className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              )}
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Profit/Loss
                </p>
                <div className="flex items-baseline gap-2">
                  <p
                    className={`text-xl font-bold ${
                      currentProfit > 0
                        ? "text-green-600 dark:text-green-400"
                        : currentProfit < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {currentProfit > 0 ? "+" : ""}${currentProfit.toFixed(2)}
                  </p>
                  <p
                    className={`text-sm font-semibold ${
                      currentProfit > 0
                        ? "text-green-600 dark:text-green-400"
                        : currentProfit < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    ({currentProfit > 0 ? "+" : ""}
                    {profitPercent.toFixed(2)}%)
                  </p>
                </div>
              </div>
            </div>

            {/* Trades Count */}
            <div className="text-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Trades
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {tradeHistory.length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfitPanel;
