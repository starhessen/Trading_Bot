import { Worker } from "worker_threads";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import MarketDataProvider from "./marketDataProvider.js";
import { insertTrade, getRecentPrices, insertPriceData } from "../db/trades.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class TradingBot {
  constructor(config, io) {
    this.config = config;
    this.io = io;
    this.marketDataProvider = null;
    this.strategyWorker = null;
    this.isRunning = false;
    this.priceBuffer = [];
    this.lastTradeSignal = null;
    this.lastTradeTime = null;
    this.lastBuyPrice = null;
    this.minProfitPercent = 0.3;
    this.stopLossPercent = 2;
    this.tradeSizePercent = 10;
    this.riskRewardRatio = 2; // Default 1:2 risk-reward ratio
    this.analysisInterval = null;
    this.strategy = "combined";
    this.currentSymbol = null;

    // Persistence and candle aggregation
    this.persistPrices =
      typeof this.config.persistPrices === "boolean"
        ? this.config.persistPrices
        : true;
    this.priceCandleIntervalMs =
      parseInt(this.config.priceCandleIntervalMs) || 5000;
    this.currentCandle = null;
    this.candleTimer = null;

    // Trade controls
    this.minEntryCooldownMs = parseInt(this.config.minEntryCooldownMs) || 20000;
    this.maxTradesPerMinute = parseInt(this.config.maxTradesPerMinute) || 3;
    this.lastEntryAt = null;
    this.tradeTimestamps = [];
  }

  async start(
    strategy = "combined",
    symbol = null,
    stopLoss = 2,
    tradeSize = 10,
    riskReward = 2
  ) {
    if (this.isRunning) {
      console.log("⚠️  Bot is already running");
      return;
    }

    const tradingSymbol = symbol || this.config.tradingPair;
    this.currentSymbol = tradingSymbol;
    this.stopLossPercent = stopLoss;
    this.tradeSizePercent = tradeSize;
    this.riskRewardRatio = riskReward;

    console.log(
      `🚀 Starting trading bot with strategy: ${strategy}, symbol: ${tradingSymbol}, stopLoss: ${stopLoss}%, tradeSize: ${tradeSize}%, riskReward: 1:${riskReward}...`
    );
    this.isRunning = true;
    this.strategy = strategy;

    // Strategy-specific tuning (faster cadence for scalping)
    if (this.strategy === "scalping") {
      const scalpingCandleMs =
        parseInt(this.config.scalpingCandleIntervalMs) || 1000; // 1s default
      const scalpingCooldownMs =
        parseInt(this.config.scalpingCooldownMs) || 5000; // 5s default
      const scalpingMaxPerMin =
        parseInt(this.config.scalpingMaxTradesPerMinute) || 6; // allow more trades

      this.priceCandleIntervalMs = scalpingCandleMs;
      this.minEntryCooldownMs = scalpingCooldownMs;
      this.maxTradesPerMinute = scalpingMaxPerMin;
    }

    this.initializeWorker();

    this.marketDataProvider = new MarketDataProvider({
      binanceWsUrl: this.config.wsUrl,
    });

    this.marketDataProvider.on("connected", () => {
      console.log(
        `📡 Connected to market data feed for ${tradingSymbol.toUpperCase()}`
      );
      this.io.emit("bot_status", {
        status: "ACTIVE",
        timestamp: Date.now(),
        symbol: tradingSymbol.toUpperCase(),
      });
    });

    this.marketDataProvider.on("price", (priceData) => {
      this.handlePriceUpdate(priceData);
    });

    this.marketDataProvider.on("error", (error) => {
      console.error("Market data error:", error);
      this.io.emit("bot_error", { message: error.message });
    });

    this.marketDataProvider.connect(tradingSymbol);

    // Start candle aggregation if price persistence is enabled
    this.startCandleAggregation();

    this.startPeriodicAnalysis();
  }

  initializeWorker() {
    const workerPath = join(__dirname, "../workers/strategyWorker.js");
    this.strategyWorker = new Worker(workerPath);

    this.strategyWorker.on("message", (data) => {
      this.handleWorkerMessage(data);
    });

    this.strategyWorker.on("error", (error) => {
      console.error("Worker error:", error);
    });

    this.strategyWorker.on("exit", (code) => {
      if (code !== 0) {
        console.error(`Worker stopped with exit code ${code}`);
      }
    });
  }

  async handlePriceUpdate(priceData) {
    this.priceBuffer.push({
      close: priceData.price,
      timestamp: priceData.timestamp,
      symbol: priceData.symbol,
    });

    if (this.priceBuffer.length > 100) {
      this.priceBuffer.shift();
    }

    // Update in-memory candle (aggregates ticks)
    this.updateCandle(priceData);

    this.io.emit("live_price", {
      price: priceData.price,
      timestamp: priceData.timestamp,
      symbol: priceData.symbol,
    });
  }

  startPeriodicAnalysis() {
    const interval = this.config.strategyInterval || 5000;

    this.analysisInterval = setInterval(async () => {
      if (this.priceBuffer.length >= 50) {
        await this.analyzeAndTrade();
      }
    }, interval);
  }

  async analyzeAndTrade() {
    try {
      let priceData = [];

      if (this.persistPrices) {
        const recentPrices = await getRecentPrices(
          (this.currentSymbol || this.config.tradingPair).toUpperCase(),
          100
        );
        priceData = [...recentPrices, ...this.priceBuffer].slice(-100);
      } else {
        // Use in-memory buffer only when persistence is disabled
        priceData = [...this.priceBuffer].slice(-100);
      }

      if (priceData.length < 50) {
        return;
      }

      this.strategyWorker.postMessage({
        type: "ANALYZE",
        payload: {
          priceData,
          strategy: this.strategy,
        },
      });
    } catch (error) {
      console.error("Error in analysis:", error);
    }
  }

  async handleWorkerMessage(data) {
    const { type, payload } = data;

    if (type === "READY") {
      console.log("✅ Strategy worker ready");
    } else if (type === "SIGNAL") {
      await this.handleTradeSignal(payload);
    } else if (type === "ERROR") {
      console.error("Worker error:", payload.message);
    }
  }

  async handleTradeSignal(signal) {
    const { signal: tradeSignal, reason, indicators } = signal;
    const currentPrice = parseFloat(indicators.currentPrice);

    if (tradeSignal === "BUY" && this.lastTradeSignal !== "BUY") {
      if (this.lastBuyPrice === null) {
        // Enforce cooldown
        const now = Date.now();
        if (
          this.lastEntryAt &&
          now - this.lastEntryAt < this.minEntryCooldownMs
        ) {
          return; // skip due to cooldown
        }
        // Enforce rate limit
        this.tradeTimestamps = this.tradeTimestamps.filter(
          (t) => now - t < 60000
        );
        if (this.tradeTimestamps.length >= this.maxTradesPerMinute) {
          return; // skip due to rate limit
        }
        try {
          const trade = await insertTrade({
            tradeType: "BUY",
            price: currentPrice,
            amount: 0.001,
            symbol: (
              this.currentSymbol || this.config.tradingPair
            ).toUpperCase(),
            signalReason: reason,
            profitLoss: null,
          });

          this.lastBuyPrice = currentPrice;
          this.lastTradeSignal = "BUY";
          this.lastTradeTime = Date.now();
          this.lastEntryAt = now;
          this.tradeTimestamps.push(now);

          this.io.emit("new_signal", {
            trade,
            indicators,
            timestamp: Date.now(),
          });
        } catch (error) {
          console.error("Error executing BUY trade:", error);
        }
      }
      return;
    }

    if (tradeSignal === "SELL" && this.lastBuyPrice !== null) {
      const profitPercent =
        ((currentPrice - this.lastBuyPrice) / this.lastBuyPrice) * 100;

      // Calculate dynamic take-profit based on risk-reward ratio
      const takeProfitPercent = this.stopLossPercent * this.riskRewardRatio;

      const shouldSell =
        profitPercent >= takeProfitPercent ||
        profitPercent <= -this.stopLossPercent ||
        (this.lastTradeSignal === "SELL" &&
          this.lastTradeTime &&
          Date.now() - this.lastTradeTime > 60000);

      if (shouldSell || profitPercent >= takeProfitPercent) {
        try {
          const trade = await insertTrade({
            tradeType: "SELL",
            price: currentPrice,
            amount: 0.001,
            symbol: (
              this.currentSymbol || this.config.tradingPair
            ).toUpperCase(),
            signalReason: `${reason} | Profit: ${profitPercent.toFixed(3)}%`,
            profitLoss: profitPercent,
          });

          console.log(
            `✅ SELL executed at ${currentPrice} | Profit: ${profitPercent.toFixed(
              3
            )}%`
          );

          this.lastBuyPrice = null;
          this.lastTradeSignal = "SELL";
          this.lastTradeTime = Date.now();

          this.io.emit("new_signal", {
            trade,
            indicators,
            timestamp: Date.now(),
          });
        } catch (error) {
          console.error("Error executing SELL trade:", error);
        }
      }
    }
  }

  async stop() {
    if (!this.isRunning) {
      console.log("⚠️  Bot is not running");
      return;
    }

    console.log("🛑 Stopping trading bot...");
    this.isRunning = false;

    if (this.analysisInterval) {
      clearInterval(this.analysisInterval);
      this.analysisInterval = null;
    }

    if (this.marketDataProvider) {
      this.marketDataProvider.disconnect();
      this.marketDataProvider = null;
    }

    // Flush last candle if any and stop timer
    await this.flushCandle();
    if (this.candleTimer) {
      clearInterval(this.candleTimer);
      this.candleTimer = null;
    }

    if (this.strategyWorker) {
      this.strategyWorker.postMessage({ type: "STOP" });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      this.strategyWorker.terminate();
      this.strategyWorker = null;
    }

    this.priceBuffer = [];
    this.lastTradeSignal = null;
    this.lastTradeTime = null;
    this.lastBuyPrice = null;
    this.currentSymbol = null;
    this.stopLossPercent = 2;
    this.tradeSizePercent = 10;

    this.io.emit("bot_status", { status: "STOPPED", timestamp: Date.now() });
    console.log("✅ Bot stopped");
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      connected: this.marketDataProvider?.isConnected() || false,
      bufferSize: this.priceBuffer.length,
      lastSignal: this.lastTradeSignal,
      currentSymbol: this.currentSymbol,
    };
  }

  // --- Candle aggregation helpers ---
  updateCandle(priceData) {
    const symbol = (
      this.currentSymbol || this.config.tradingPair
    ).toUpperCase();
    const price = priceData.price;
    const volume = priceData.quantity || 0;

    if (!this.currentCandle) {
      this.currentCandle = {
        symbol,
        open: price,
        high: price,
        low: price,
        close: price,
        volume: volume,
        startTime: Date.now(),
      };
      return;
    }

    this.currentCandle.high = Math.max(this.currentCandle.high, price);
    this.currentCandle.low = Math.min(this.currentCandle.low, price);
    this.currentCandle.close = price;
    this.currentCandle.volume += volume;
  }

  startCandleAggregation() {
    // Always run the timer to keep close values fresh; decide on insert based on flag
    if (this.candleTimer) {
      clearInterval(this.candleTimer);
    }

    this.candleTimer = setInterval(async () => {
      try {
        await this.flushCandle();
      } catch (e) {
        console.error("Error flushing candle:", e);
      }
    }, this.priceCandleIntervalMs);
  }

  async flushCandle() {
    if (!this.currentCandle) return;

    const candle = this.currentCandle;
    this.currentCandle = null;

    if (!this.persistPrices) return; // Skip DB insert when disabled

    try {
      await insertPriceData({
        symbol: candle.symbol,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
      });
      // Trigger analysis on candle close for faster reaction (esp. scalping)
      if (this.isRunning) {
        await this.analyzeAndTrade();
      }
    } catch (error) {
      console.error("Error storing aggregated price data:", error);
    }
  }
}

export default TradingBot;
