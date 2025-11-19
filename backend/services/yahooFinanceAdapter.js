import axios from "axios";
import EventEmitter from "events";

class YahooFinanceAdapter extends EventEmitter {
  constructor(symbol) {
    super();

    this.symbolMap = {
      daxusdt: "^GDAXI",
      spxusdt: "^GSPC",
      ndxusdt: "^IXIC",
      dowusdt: "^DJI",
      nikkeiusdt: "^N225",
      ftseusdt: "^FTSE",
      cac40usdt: "^FCHI",
      dax30usdt: "^GDAXI",
    };

    this.symbol = this.normalizeSymbol(symbol);
    this.pollInterval = null;
    this.isConnected = false;
    this.lastPrice = null;
  }

  normalizeSymbol(symbol) {
    const lowerSymbol = symbol.toLowerCase();

    if (this.symbolMap[lowerSymbol]) {
      return this.symbolMap[lowerSymbol];
    }

    return symbol.toUpperCase();
  }

  async connect() {
    try {
      console.log(`🔌 Connecting to Yahoo Finance for ${this.symbol}...`);

      this.isConnected = true;
      this.emit("connected");

      await this.startPolling();

      console.log(`✅ Connected to Yahoo Finance for ${this.symbol}`);
    } catch (error) {
      console.error("❌ Yahoo Finance connection error:", error.message);
      this.emit("error", error);
      this.scheduleReconnect();
    }
  }

  async startPolling() {
    await this.fetchPrice();

    this.pollInterval = setInterval(async () => {
      try {
        await this.fetchPrice();
      } catch (error) {
        console.error("Error fetching price:", error.message);
      }
    }, 15000);
  }

  async fetchPrice() {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${this.symbol}`;
      const params = {
        interval: "1m",
        range: "1d",
      };

      const response = await axios.get(url, {
        params,
        timeout: 10000,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      });

      const result = response.data?.chart?.result?.[0];

      if (!result) {
        console.warn("⚠️  No data available for", this.symbol);
        return;
      }

      const quote = result.meta;
      const currentPrice = quote.regularMarketPrice || quote.previousClose;
      const volume = quote.regularMarketVolume || 0;
      const timestamp = quote.regularMarketTime * 1000 || Date.now();

      if (currentPrice !== this.lastPrice) {
        this.lastPrice = currentPrice;

        const priceData = {
          symbol: this.symbol,
          price: currentPrice,
          quantity: volume,
          timestamp: timestamp,
          isBuyerMaker: false,
          marketState: quote.marketState,
          previousClose: quote.previousClose,
          change: quote.regularMarketPrice - quote.previousClose,
          changePercent:
            ((quote.regularMarketPrice - quote.previousClose) /
              quote.previousClose) *
            100,
        };

        this.emit("price", priceData);

        const changeSymbol = priceData.change >= 0 ? "📈" : "📉";
        console.log(
          `${changeSymbol} ${this.symbol}: $${currentPrice.toFixed(2)} ` +
            `(${
              priceData.changePercent >= 0 ? "+" : ""
            }${priceData.changePercent.toFixed(2)}%) ` +
            `[${quote.marketState}]`
        );
      }
    } catch (error) {
      if (error.code === "ECONNABORTED") {
        console.error("⏱️  Request timeout for Yahoo Finance");
      } else if (error.response?.status === 404) {
        console.error(`❌ Symbol ${this.symbol} not found on Yahoo Finance`);
      } else {
        console.error("❌ Error fetching Yahoo Finance data:", error.message);
      }
      this.emit("error", error);
    }
  }

  scheduleReconnect() {
    setTimeout(() => {
      if (this.isConnected) {
        console.log("🔄 Reconnecting to Yahoo Finance...");
        this.connect();
      }
    }, 30000);
  }

  disconnect() {
    console.log("🔌 Disconnecting from Yahoo Finance...");
    this.isConnected = false;

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    this.emit("disconnected");
  }

  isConnectedStatus() {
    return this.isConnected;
  }
}

export default YahooFinanceAdapter;
