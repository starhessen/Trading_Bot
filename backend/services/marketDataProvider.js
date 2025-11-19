import ExchangeWebSocket from "./exchangeWebSocket.js";
import YahooFinanceAdapter from "./yahooFinanceAdapter.js";
import EventEmitter from "events";

class MarketDataProvider extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.activeProvider = null;
    this.providerType = null;
  }

  getProviderForSymbol(symbol) {
    const lowerSymbol = symbol.toLowerCase();

    const traditionalMarkets = [
      "daxusdt",
      "spxusdt",
      "ndxusdt",
      "dowusdt",
      "nikkeiusdt",
      "ftseusdt",
      "cac40usdt",
      "dax30usdt",
    ];

    if (traditionalMarkets.includes(lowerSymbol)) {
      return "yahoo";
    }

    if (symbol === symbol.toUpperCase() && !lowerSymbol.includes("usdt")) {
      return "yahoo";
    }

    return "binance";
  }

  connect(symbol) {
    const providerType = this.getProviderForSymbol(symbol);
    this.providerType = providerType;

    console.log(`📡 Using ${providerType.toUpperCase()} for ${symbol}`);

    if (providerType === "binance") {
      this.activeProvider = new ExchangeWebSocket(
        this.config.binanceWsUrl,
        symbol
      );
    } else if (providerType === "yahoo") {
      this.activeProvider = new YahooFinanceAdapter(symbol);
    }

    this.activeProvider.on("connected", () => {
      console.log(`✅ ${providerType} connected for ${symbol}`);
      this.emit("connected");
    });

    this.activeProvider.on("price", (data) => {
      this.emit("price", data);
    });

    this.activeProvider.on("error", (error) => {
      this.emit("error", error);
    });

    this.activeProvider.on("disconnected", () => {
      this.emit("disconnected");
    });

    this.activeProvider.connect();
  }

  disconnect() {
    if (this.activeProvider) {
      this.activeProvider.disconnect();
      this.activeProvider = null;
      this.providerType = null;
    }
  }

  isConnected() {
    if (!this.activeProvider) return false;

    if (this.providerType === "binance") {
      return this.activeProvider.isConnected();
    } else if (this.providerType === "yahoo") {
      return this.activeProvider.isConnectedStatus();
    }

    return false;
  }
}

export default MarketDataProvider;
