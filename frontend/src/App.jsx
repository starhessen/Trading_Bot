import { useEffect, useState } from "react";
import BotControlPanel from "./components/BotControlPanel";
import LiveChart from "./components/LiveChart";
import TradeLog from "./components/TradeLog";
import ProfitPanel from "./components/ProfitPanel";
import ManualTrading from "./components/ManualTrading";
import ThemeToggle from "./components/ThemeToggle";
import ThemeProvider from "./context/ThemeContext";
import socketService from "./services/socketService";
import { loadSettings, saveSettings } from "./services/settings";
import { getBotStatus } from "./services/api";
import { ActivityIcon, WifiIcon, WifiOffIcon } from "lucide-react";
import performanceMonitor from "./utils/performanceMonitor";

function AppContent() {
  const [botStatus, setBotStatus] = useState(null);
  const [livePrice, setLivePrice] = useState(null);
  const [newTrade, setNewTrade] = useState(null);
  const [connected, setConnected] = useState(false);
  const [chartWidth, setChartWidth] = useState(70);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [demoBalance, setDemoBalance] = useState(1000);
  const [strategy, setStrategy] = useState("trendFollowing");
  const [symbol, setSymbol] = useState("btcusdt");
  const [allTrades, setAllTrades] = useState([]);
  const [stopLoss, setStopLoss] = useState(2);
  const [tradeSize, setTradeSize] = useState(10);
  const [riskReward, setRiskReward] = useState(2);
  const [userBalance, setUserBalance] = useState(1000);
  const [userTrades, setUserTrades] = useState([]);

  // Load saved bot panel settings on first mount
  useEffect(() => {
    const saved = loadSettings();
    if (saved) {
      if (typeof saved.demoBalance === "number")
        setDemoBalance(saved.demoBalance);
      if (typeof saved.strategy === "string") setStrategy(saved.strategy);
      if (typeof saved.symbol === "string") setSymbol(saved.symbol);
      if (typeof saved.stopLoss === "number") setStopLoss(saved.stopLoss);
      if (typeof saved.tradeSize === "number") setTradeSize(saved.tradeSize);
      if (typeof saved.riskReward === "number") setRiskReward(saved.riskReward);
    }
  }, []);

  useEffect(() => {
    fetchBotStatus();

    // Start performance monitoring
    performanceMonitor.startMonitoring(30000);

    const socket = socketService.connect();

    const handleConnect = () => {
      console.log("✅ Socket.io connected");
      setConnected(true);
    };

    const handleDisconnect = () => {
      console.log("❌ Socket.io disconnected");
      setConnected(false);
    };

    const handleBotStatus = (data) => {
      console.log("Bot status update:", data);
      fetchBotStatus();
    };

    const handleLivePrice = (data) => {
      setLivePrice(data);
    };

    const handleNewSignal = (data) => {
      setNewTrade(data);
      if (data.trade) {
        setAllTrades((prev) => {
          // CRITICAL: Limit to 30 trades to prevent memory leak
          const updated = [...prev, data.trade];
          return updated.length > 30 ? updated.slice(-30) : updated;
        });
      }
    };

    const handleBotError = (error) => {
      console.error("Bot error:", error);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("bot_status", handleBotStatus);
    socket.on("live_price", handleLivePrice);
    socket.on("new_signal", handleNewSignal);
    socket.on("bot_error", handleBotError);

    return () => {
      // CRITICAL: Remove all event listeners before disconnecting
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("bot_status", handleBotStatus);
      socket.off("live_price", handleLivePrice);
      socket.off("new_signal", handleNewSignal);
      socket.off("bot_error", handleBotError);
      socketService.disconnect();

      // Stop performance monitoring
      performanceMonitor.stopMonitoring();

      // Clear state to free memory
      setAllTrades([]);
      setLivePrice(null);
      setNewTrade(null);
    };
  }, []);

  // Persist bot panel settings whenever they change
  useEffect(() => {
    saveSettings({
      demoBalance,
      strategy,
      symbol,
      stopLoss,
      tradeSize,
      riskReward,
    });
  }, [demoBalance, strategy, symbol, stopLoss, tradeSize, riskReward]);

  const fetchBotStatus = async () => {
    try {
      const response = await getBotStatus();
      setBotStatus(response.status);
    } catch (error) {
      console.error("Error fetching bot status:", error);
    }
  };

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    setChartWidth(Math.min(Math.max(percentage, 30), 85));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mouseup", handleMouseUp);
      return () => document.removeEventListener("mouseup", handleMouseUp);
    }
  }, [isDragging]);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 -left-4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse-slow"></div>
        <div
          className="absolute top-0 -right-4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse-slow"
          style={{ animationDelay: "2s" }}
        ></div>
        <div
          className="absolute -bottom-8 left-20 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse-slow"
          style={{ animationDelay: "4s" }}
        ></div>
      </div>

      <header className="sticky top-0 z-50 glass-strong border-b border-slate-200 dark:border-slate-700 backdrop-blur-xl">
        <div className="max-w-[2400px] mx-auto px-6 md:px-8 lg:px-12 xl:px-16 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg">
                <ActivityIcon className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-linear-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                  Trading Bot Dashboard
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Real-time cryptocurrency trading automation
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 px-4 py-2 rounded-xl glass border border-slate-200 dark:border-slate-700">
                {connected ? (
                  <>
                    <WifiIcon className="w-5 h-5 text-green-500" />
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                      Connected
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOffIcon className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                      Disconnected
                    </span>
                  </>
                )}
              </div>

              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-3 rounded-xl glass-strong hover:bg-blue-500 hover:text-white transition-all duration-300 border border-slate-200 dark:border-slate-700 relative"
                title="Bot Control"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
                {botStatus?.isRunning && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                )}
              </button>

              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {menuOpen && (
        <>
          {/* Backdrop to close menu */}
          <div
            className="fixed inset-0 bg-black/20 backdrop-blur-sm"
            style={{ zIndex: 9998 }}
            onClick={() => setMenuOpen(false)}
          ></div>

          {/* Dropdown Bot Control Panel */}
          <div
            className="fixed right-6 md:right-8 lg:right-12 xl:right-16 w-[500px] animate-slide-in-right"
            style={{
              top: "calc(6rem + 0.75rem)",
              zIndex: 9999,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <BotControlPanel
              botStatus={botStatus}
              onStatusChange={fetchBotStatus}
              demoBalance={demoBalance}
              setDemoBalance={setDemoBalance}
              strategy={strategy}
              setStrategy={setStrategy}
              symbol={symbol}
              setSymbol={setSymbol}
              stopLoss={stopLoss}
              setStopLoss={setStopLoss}
              tradeSize={tradeSize}
              setTradeSize={setTradeSize}
              riskReward={riskReward}
              setRiskReward={setRiskReward}
            />
          </div>
        </>
      )}

      <ProfitPanel
        newTrade={newTrade}
        botStatus={botStatus}
        demoBalance={demoBalance}
      />

      {/* Main Content */}
      <main className="w-full px-6 md:px-8 lg:px-12 xl:px-16 py-8 md:py-12">
        {/* Chart and TradeLog Row */}
        <div
          className="flex gap-0 relative select-none mb-8"
          onMouseMove={handleMouseMove}
          style={{ cursor: isDragging ? "col-resize" : "default" }}
        >
          <div
            style={{ width: `${chartWidth}%` }}
            className={isDragging ? "" : "transition-all duration-200"}
          >
            <LiveChart
              priceData={livePrice}
              trades={allTrades}
              strategy={strategy}
              currentSymbol={botStatus?.currentSymbol || symbol}
            />
          </div>

          <div
            className="flex flex-col items-center justify-center w-6 cursor-col-resize hover:bg-blue-500/20 transition-colors group relative"
            onMouseDown={handleMouseDown}
            title="Ziehen zum Anpassen der Größe"
          >
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-slate-300 dark:bg-slate-600 group-hover:bg-blue-500 transition-colors rounded-full"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-2 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-300 dark:border-slate-600 group-hover:border-blue-500 transition-all opacity-0 group-hover:opacity-100">
              <svg
                className="w-4 h-4 text-slate-600 dark:text-slate-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 9l4-4 4 4m0 6l-4 4-4-4"
                />
              </svg>
            </div>
          </div>

          <div
            style={{ width: `${100 - chartWidth}%` }}
            className={isDragging ? "" : "transition-all duration-200"}
          >
            <TradeLog
              newTrade={newTrade}
              botStatus={botStatus}
              demoBalance={demoBalance}
            />
          </div>
        </div>

        {/* Manual Trading Panel Below Chart - Full Width */}
        <div className="w-full">
          <ManualTrading
            currentPrice={livePrice}
            symbol={botStatus?.currentSymbol || symbol}
            onTrade={(trade) => {
              setUserTrades((prev) => [...prev, trade]);
              if (trade.type === "SELL" && trade.profit) {
                setUserBalance((prev) => prev + trade.profit);
              }
            }}
            userBalance={userBalance}
            botBalance={demoBalance}
          />
        </div>
      </main>

      <footer className="mt-20 glass-strong border-t border-slate-200 dark:border-slate-700">
        <div className="max-w-[2400px] mx-auto px-6 md:px-8 lg:px-12 xl:px-16 py-6">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Trading Bot v1.0.0 | Built with React + Node.js + PostgreSQL +
              Tailwind CSS
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Made with ❤️ + ☕
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
