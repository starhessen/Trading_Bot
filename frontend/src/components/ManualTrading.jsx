import { useState, useRef, useEffect } from "react";
import { gsap } from "gsap";
import { TrendingUp, TrendingDown, Zap, Trophy } from "lucide-react";
import { recordManualTrade } from "../services/api";

function ManualTrading({
  currentPrice,
  symbol,
  onTrade,
  userBalance,
  botBalance,
}) {
  const [position, setPosition] = useState(null);
  const [userProfit, setUserProfit] = useState(0);
  const [totalTrades, setTotalTrades] = useState(0);
  const [tradeAmount, setTradeAmount] = useState(100);
  const [leverage, setLeverage] = useState(1);
  const panelRef = useRef(null);
  const buttonRefs = useRef([]);

  useEffect(() => {
    if (panelRef.current) {
      gsap.from(panelRef.current, {
        y: -20,
        opacity: 0,
        duration: 0.5,
        ease: "power2.out",
      });
    }
  }, []);

  const handleBuy = async () => {
    if (!currentPrice || position) return;

    const price = parseFloat(currentPrice.close || currentPrice.price || 0);
    const effectiveAmount = tradeAmount * leverage;

    setPosition({
      type: "BUY",
      price: price,
      amount: effectiveAmount,
      leverage: leverage,
      timestamp: new Date(),
    });

    setTotalTrades((prev) => prev + 1);

    // Record in database
    try {
      await recordManualTrade("BUY", price, effectiveAmount, symbol);
    } catch (error) {
      console.error("Error recording manual BUY:", error);
    }

    if (onTrade) {
      onTrade({
        type: "BUY",
        price: price,
        amount: effectiveAmount,
        leverage: leverage,
        timestamp: new Date(),
      });
    }

    // Animation
    gsap.fromTo(
      buttonRefs.current[0],
      { scale: 1 },
      {
        scale: [1.2, 0.9, 1.05, 1],
        duration: 0.5,
        ease: "elastic.out(1, 0.5)",
      }
    );
  };

  const handleSell = async () => {
    if (!currentPrice || !position) return;

    const price = parseFloat(currentPrice.close || currentPrice.price || 0);
    const profit =
      (price - position.price) * (position.amount / position.price);

    setUserProfit((prev) => prev + profit);
    setPosition(null);
    setTotalTrades((prev) => prev + 1);

    // Record in database
    try {
      await recordManualTrade("SELL", price, position.amount, symbol);
    } catch (error) {
      console.error("Error recording manual SELL:", error);
    }

    if (onTrade) {
      onTrade({
        type: "SELL",
        price: price,
        profit: profit,
        timestamp: new Date(),
      });
    }

    // Animation
    gsap.fromTo(
      buttonRefs.current[1],
      { scale: 1 },
      {
        scale: [1.2, 0.9, 1.05, 1],
        duration: 0.5,
        ease: "elastic.out(1, 0.5)",
      }
    );

    // Profit animation
    if (profit > 0) {
      gsap.from(panelRef.current, {
        backgroundColor: "rgba(34, 197, 94, 0.2)",
        duration: 1,
        ease: "power2.out",
      });
    } else {
      gsap.from(panelRef.current, {
        backgroundColor: "rgba(239, 68, 68, 0.2)",
        duration: 1,
        ease: "power2.out",
      });
    }
  };

  const isDark = document.documentElement.classList.contains("dark");
  const currentPriceValue = currentPrice
    ? parseFloat(currentPrice.close || currentPrice.price || 0)
    : 0;

  const unrealizedPL =
    position && currentPriceValue > 0
      ? (currentPriceValue - position.price) *
        (position.amount / position.price)
      : 0;

  const winRate =
    totalTrades > 0 ? ((userProfit > 0 ? 1 : 0) / totalTrades) * 100 : 0;

  return (
    <div
      ref={panelRef}
      className="rounded-2xl p-6 shadow-2xl border-2 border-slate-300 dark:border-slate-600"
      style={{
        backgroundColor: isDark ? "rgb(15, 23, 42)" : "rgb(255, 255, 255)",
      }}
    >
      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Trading Controls */}
        <div className="lg:col-span-1 space-y-4">
          {/* Header */}
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-6 h-6 text-amber-500" />
              Manual Trading
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Compete against the Bot
            </p>
          </div>

          {/* Balance Card */}
          <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              Available Balance
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">
              ${userBalance.toFixed(2)}
            </div>
          </div>

          {/* Current Price */}
          {currentPrice && (
            <div className="p-4 rounded-xl bg-linear-to-r from-blue-500/10 to-indigo-500/10 border border-blue-500/30">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                Current Price
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold bg-linear-to-r from-blue-500 to-indigo-500 bg-clip-text text-transparent">
                  ${currentPriceValue.toFixed(2)}
                </span>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400 uppercase">
                  {symbol}
                </span>
              </div>
            </div>
          )}

          {/* Trade Settings */}
          <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Trade Settings
            </h3>

            {/* Trade Amount */}
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 block mb-2">
                Trade Amount: ${tradeAmount}
              </label>
              <input
                type="range"
                min="10"
                max={Math.min(userBalance, 1000)}
                step="10"
                value={tradeAmount}
                onChange={(e) => setTradeAmount(Number(e.target.value))}
                className="w-full h-2 bg-slate-300 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>$10</span>
                <span>${Math.min(userBalance, 1000)}</span>
              </div>
            </div>

            {/* Leverage */}
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 block mb-2">
                Leverage: {leverage}x
                {leverage > 1 && (
                  <span className="ml-2 text-amber-600 dark:text-amber-400">
                    (Risk: High)
                  </span>
                )}
              </label>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="w-full h-2 bg-slate-300 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>1x</span>
                <span>10x</span>
              </div>
            </div>

            {/* Effective Position Size */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Position Size:
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  ${(tradeAmount * leverage).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Trading Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              ref={(el) => (buttonRefs.current[0] = el)}
              onClick={handleBuy}
              disabled={!currentPrice || position !== null}
              className="group relative px-6 py-5 rounded-xl font-bold text-lg text-white bg-linear-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-lg hover:scale-105 disabled:hover:scale-100"
            >
              <div className="flex flex-col items-center gap-2">
                <TrendingUp className="w-7 h-7" />
                <span>BUY</span>
              </div>
            </button>

            <button
              ref={(el) => (buttonRefs.current[1] = el)}
              onClick={handleSell}
              disabled={!currentPrice || position === null}
              className="group relative px-6 py-5 rounded-xl font-bold text-lg text-white bg-linear-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-lg hover:scale-105 disabled:hover:scale-100"
            >
              <div className="flex flex-col items-center gap-2">
                <TrendingDown className="w-7 h-7" />
                <span>SELL</span>
              </div>
            </button>
          </div>
        </div>

        {/* Center Column - Position & Stats */}
        <div className="lg:col-span-1 space-y-4">
          {/* Position Info */}
          {position ? (
            <div className="p-5 rounded-xl bg-green-500/10 border-2 border-green-500/40">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-sm text-green-600 dark:text-green-400 font-bold mb-1">
                    OPEN POSITION
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Entry: ${position.price.toFixed(2)}
                  </p>
                  {position.leverage > 1 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
                      Leverage: {position.leverage}x
                    </p>
                  )}
                </div>
                <TrendingUp className="w-8 h-8 text-green-500" />
              </div>
              <div className="pt-3 border-t border-green-500/30">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Unrealized P/L:
                  </span>
                  <div className="text-right">
                    <div
                      className={`text-lg font-bold ${
                        unrealizedPL >= 0
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {unrealizedPL >= 0 ? "+" : ""}${unrealizedPL.toFixed(2)}
                    </div>
                    <div
                      className={`text-xs ${
                        unrealizedPL >= 0
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {((unrealizedPL / position.amount) * 100).toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center h-40">
              <div className="text-slate-400 dark:text-slate-500 mb-2">
                <svg
                  className="w-12 h-12 mx-auto"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                No Open Position
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Click BUY to start trading
              </p>
            </div>
          )}

          {/* Performance Stats */}
          <div className="p-5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
              Your Performance
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total P/L
                </span>
                <span
                  className={`text-base font-bold ${
                    userProfit >= 0
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {userProfit >= 0 ? "+" : ""}${userProfit.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  ROI
                </span>
                <span
                  className={`text-base font-bold ${
                    userProfit >= 0
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {((userProfit / 1000) * 100).toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Trades
                </span>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  {totalTrades}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Competition */}
        <div className="lg:col-span-1">
          <div className="p-5 rounded-xl bg-linear-to-br from-amber-500/10 to-orange-500/10 border-2 border-amber-500/40 h-full">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-6 h-6 text-amber-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Competition
              </h3>
            </div>

            {/* Leader Badge */}
            <div className="mb-4 p-4 rounded-lg bg-white/50 dark:bg-slate-900/50 text-center">
              <div className="text-4xl mb-2">
                {userBalance > (botBalance || 1000)
                  ? "🏆"
                  : userBalance < (botBalance || 1000)
                  ? "🤖"
                  : "🤝"}
              </div>
              <div
                className={`text-lg font-bold ${
                  userBalance > (botBalance || 1000)
                    ? "text-green-600 dark:text-green-400"
                    : userBalance < (botBalance || 1000)
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {userBalance > (botBalance || 1000)
                  ? "YOU'RE WINNING!"
                  : userBalance < (botBalance || 1000)
                  ? "BOT IS LEADING"
                  : "IT'S A TIE!"}
              </div>
            </div>

            {/* Comparison */}
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                    🤖
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Bot
                  </span>
                </div>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  ${(botBalance || 1000).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white font-bold">
                    👤
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    You
                  </span>
                </div>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  ${userBalance.toFixed(2)}
                </span>
              </div>

              {/* Difference */}
              <div className="pt-3 border-t border-amber-500/30">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Difference:
                  </span>
                  <span
                    className={`text-sm font-bold ${
                      userBalance - (botBalance || 1000) >= 0
                        ? "text-green-600 dark:text-green-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {userBalance - (botBalance || 1000) >= 0 ? "+" : ""}$
                    {(userBalance - (botBalance || 1000)).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManualTrading;
