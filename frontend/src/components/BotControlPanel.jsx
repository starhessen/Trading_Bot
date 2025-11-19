import { useState, useRef, useEffect } from "react";
import { gsap } from "gsap";
import { startBot, stopBot } from "../services/api";
import { Play, Square } from "lucide-react";

function BotControlPanel({
  botStatus,
  onStatusChange,
  demoBalance,
  setDemoBalance,
  strategy = "trendFollowing",
  setStrategy,
  symbol = "btcusdt",
  setSymbol,
  stopLoss = 2,
  setStopLoss,
  tradeSize = 10,
  setTradeSize,
  riskReward = 2,
  setRiskReward,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const panelRef = useRef(null);

  // Initialize strategy if not set
  useEffect(() => {
    if (!strategy && setStrategy) {
      setStrategy("trendFollowing");
    }
  }, [strategy, setStrategy]);

  useEffect(() => {
    if (panelRef.current) {
      gsap.from(panelRef.current, {
        y: -20,
        duration: 0.5,
        ease: "power2.out",
      });
    }
  }, []);

  const handleStart = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await startBot(
        strategy,
        symbol,
        stopLoss,
        tradeSize,
        riskReward
      );
      console.log(
        "Bot started with strategy:",
        strategy,
        "symbol:",
        symbol,
        "stopLoss:",
        stopLoss,
        "tradeSize:",
        tradeSize,
        "riskReward:",
        riskReward,
        response
      );
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to start bot");
      console.error("Error starting bot:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await stopBot();
      console.log("Bot stopped:", response);
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to stop bot");
      console.error("Error stopping bot:", err);
    } finally {
      setLoading(false);
    }
  };

  const isRunning = botStatus?.isRunning || false;
  const isDark = document.documentElement.classList.contains("dark");

  return (
    <div
      ref={panelRef}
      className="rounded-2xl p-6 shadow-2xl border-2 border-slate-300 dark:border-slate-600"
      style={{
        backgroundColor: isDark ? "rgb(15, 23, 42)" : "rgb(255, 255, 255)",
        opacity: 1,
      }}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Bot Control
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage trading bot
          </p>
        </div>
        <div
          className={`px-3 py-1.5 rounded-full font-semibold text-xs uppercase tracking-wider ${
            isRunning
              ? "bg-green-500/20 text-green-600 dark:text-green-400 border border-green-500/30"
              : "bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30"
          }`}
        >
          <div className="flex items-center gap-2">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                isRunning ? "bg-green-500 animate-pulse" : "bg-slate-500"
              }`}
            ></div>
            {isRunning ? "Active" : "Stopped"}
          </div>
        </div>
      </div>

      {/* Symbol Selection */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Trading Symbol
        </label>
        <div className="relative">
          <select
            value={symbol}
            onChange={(e) => setSymbol && setSymbol(e.target.value)}
            disabled={isRunning}
            className="w-full px-4 py-2 pr-10 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed appearance-none"
          >
            <optgroup label="🪙 Major Cryptocurrencies">
              <option value="btcusdt">₿ Bitcoin (BTC/USDT)</option>
              <option value="ethusdt">Ξ Ethereum (ETH/USDT)</option>
              <option value="bnbusdt">💎 Binance Coin (BNB/USDT)</option>
            </optgroup>
            <optgroup label="🔷 Altcoins">
              <option value="adausdt">🔷 Cardano (ADA/USDT)</option>
              <option value="solusdt">◎ Solana (SOL/USDT)</option>
              <option value="xrpusdt">⚡ Ripple (XRP/USDT)</option>
              <option value="dogeusdt">🐕 Dogecoin (DOGE/USDT)</option>
              <option value="dotusdt">⚫ Polkadot (DOT/USDT)</option>
              <option value="maticusdt">🟣 Polygon (MATIC/USDT)</option>
              <option value="avaxusdt">🔺 Avalanche (AVAX/USDT)</option>
              <option value="linkusdt">🔗 Chainlink (LINK/USDT)</option>
              <option value="uniusdt">🦄 Uniswap (UNI/USDT)</option>
              <option value="ltcusdt">Ł Litecoin (LTC/USDT)</option>
              <option value="atomusdt">⚛️ Cosmos (ATOM/USDT)</option>
            </optgroup>
            <optgroup label="📈 Indices (Yahoo Finance - Kein API Key!)">
              <option value="spxusdt">📊 S&P 500 (^GSPC)</option>
              <option value="ndxusdt">💻 NASDAQ (^IXIC)</option>
              <option value="daxusdt">🇩🇪 DAX (^GDAXI)</option>
              <option value="dowusdt">📉 Dow Jones (^DJI)</option>
              <option value="nikkeiusdt">🇯🇵 Nikkei 225 (^N225)</option>
              <option value="ftseusdt">🇬🇧 FTSE 100 (^FTSE)</option>
              <option value="cac40usdt">🇫🇷 CAC 40 (^FCHI)</option>
            </optgroup>
          </select>
          <svg
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 dark:text-slate-300 pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          🚀 Crypto (Binance Echtzeit) • 📊 Indices (Yahoo ~15s) • Kein API Key
          nötig!
        </p>
        <div className="mt-2 p-2 bg-green-500/10 border border-green-500/30 rounded-lg">
          <p className="text-xs text-green-600 dark:text-green-400">
            ✅ <strong>Komplett kostenlos!</strong> Yahoo Finance benötigt
            keinen API Key und hat keine Rate Limits
          </p>
        </div>
      </div>

      {/* Strategy Selection */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Trading Strategie
        </label>
        <div className="relative">
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            disabled={isRunning}
            className="w-full px-4 py-2 pr-10 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed appearance-none"
          >
            <option value="trendFollowing">🔥 Trend Following</option>
            <option value="emaCrossoverRsi">🎯 EMA Crossover + RSI</option>
            <option value="macd">📊 MACD Crossover</option>
            <option value="bollinger">📉 Bollinger Bands</option>
            <option value="scalping">⚡ Scalping</option>
            <option value="swingTrading">🎯 Swing Trading</option>
            <option value="breakout">💥 Breakout Strategy</option>
            <option value="meanReversion">🔄 Mean Reversion</option>
            <option value="momentum">🚀 Momentum Trading</option>
            <option value="ichimoku">☁️ Ichimoku Cloud</option>
            <option value="fibonacci">📐 Fibonacci Retracement</option>
          </select>
          <svg
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 dark:text-slate-300 pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          {strategy === "trendFollowing" &&
            "Folgt starken Markttrends (SMA + EMA)"}
          {strategy === "emaCrossoverRsi" &&
            "Golden/Death Cross EMA(12/26) mit RSI-Filter (50-75 Kauf, 25-50 Verkauf)"}
          {strategy === "macd" && "MACD Divergenz für Trendwechsel"}
          {strategy === "bollinger" && "Volatilitäts-basiertes Trading"}
          {strategy === "scalping" && "Schnelle Trades in volatilen Märkten"}
          {strategy === "swingTrading" && "Mittel- bis langfristige Swings"}
          {strategy === "breakout" && "Handelt Ausbrüche aus Ranges"}
          {strategy === "meanReversion" &&
            "Kauft Überverkauft, verkauft Überkauft"}
          {strategy === "momentum" && "Folgt starker Preisbewegung"}
          {strategy === "ichimoku" && "Japanische Cloud-Analyse"}
          {strategy === "fibonacci" && "Handelt Retracement-Levels"}
        </p>
      </div>

      {/* Demo Balance Input */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Demo Geld (Startkapital)
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 font-semibold">
            $
          </span>
          <input
            type="number"
            value={demoBalance}
            onChange={(e) => setDemoBalance(Number(e.target.value))}
            disabled={isRunning}
            min="100"
            max="100000"
            step="100"
            className="w-full pl-8 pr-4 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Min: $100 | Max: $100,000
        </p>
      </div>

      {/* Risk Management Settings */}
      <div className="mb-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <span>🛡️</span>
          <span>Risikomanagement</span>
        </h3>

        {/* Stop Loss */}
        <div className="mb-3">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Stop-Loss (%)
          </label>
          <div className="relative">
            <input
              type="number"
              value={stopLoss}
              onChange={(e) =>
                setStopLoss && setStopLoss(Number(e.target.value))
              }
              disabled={isRunning}
              min="0.1"
              max="10"
              step="0.1"
              className="w-full px-4 pr-8 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 font-semibold">
              %
            </span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Verkauft bei {stopLoss}% Verlust • Empfohlen: 1-3%
          </p>
        </div>

        {/* Risk-Reward Ratio */}
        <div className="mb-3">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Risk-Reward-Verhältnis (RRV)
          </label>
          <div className="relative">
            <select
              value={riskReward}
              onChange={(e) =>
                setRiskReward && setRiskReward(Number(e.target.value))
              }
              disabled={isRunning}
              className="w-full px-4 pr-10 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed appearance-none"
            >
              <option value="1">1:1</option>
              <option value="1.5">1:1.5</option>
              <option value="2">1:2 (Empfohlen)</option>
              <option value="2.5">1:2.5</option>
              <option value="3">1:3</option>
            </select>
            <svg
              className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 dark:text-slate-300 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Take-Profit bei {(stopLoss * riskReward).toFixed(2)}% Gewinn •
            Stop-Loss bei {stopLoss}% Verlust
          </p>
        </div>

        {/* Trade Size */}
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Trade-Größe (% vom Guthaben)
          </label>
          <div className="relative">
            <input
              type="number"
              value={tradeSize}
              onChange={(e) =>
                setTradeSize && setTradeSize(Number(e.target.value))
              }
              disabled={isRunning}
              min="1"
              max="100"
              step="1"
              className="w-full px-4 pr-8 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 font-semibold">
              %
            </span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Pro Trade: ${((demoBalance * tradeSize) / 100).toFixed(2)} •
            Empfohlen: 5-20%
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 animate-fade-in">
          <p className="text-sm font-semibold">⚠️ {error}</p>
        </div>
      )}

      {/* Control Buttons */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <button
          onClick={handleStart}
          disabled={loading || isRunning}
          className="group relative px-4 py-3 rounded-lg font-semibold text-sm text-white bg-linear-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-lg hover:scale-105 disabled:hover:scale-100"
        >
          <div className="flex items-center justify-center gap-2">
            <Play className="w-4 h-4" />
            <span>{loading && !isRunning ? "Starting..." : "Start"}</span>
          </div>
        </button>

        <button
          onClick={handleStop}
          disabled={loading || !isRunning}
          className="group relative px-4 py-3 rounded-lg font-semibold text-sm text-white bg-linear-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-lg hover:scale-105 disabled:hover:scale-100"
        >
          <div className="flex items-center justify-center gap-2">
            <Square className="w-4 h-4" />
            <span>{loading && isRunning ? "Stopping..." : "Stop"}</span>
          </div>
        </button>
      </div>

      {/* Status Details */}
      {botStatus && (
        <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-700">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Connection
            </span>
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              {botStatus.connected ? "✅ Connected" : "❌ Disconnected"}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Buffer Size
            </span>
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              {botStatus.bufferSize || 0}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Last Signal
            </span>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                botStatus.lastSignal === "BUY"
                  ? "bg-green-500/20 text-green-600 dark:text-green-400"
                  : botStatus.lastSignal === "SELL"
                  ? "bg-red-500/20 text-red-600 dark:text-red-400"
                  : "bg-slate-500/20 text-slate-600 dark:text-slate-400"
              }`}
            >
              {botStatus.lastSignal || "NONE"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default BotControlPanel;
