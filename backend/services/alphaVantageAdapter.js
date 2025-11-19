import axios from "axios";
import EventEmitter from "events";

class AlphaVantageAdapter extends EventEmitter {
  constructor(apiKey, symbol) {
    super();
    this.apiKey = apiKey;
    this.symbol = this.normalizeSymbol(symbol);
    this.pollInterval = null;
    this.isConnected = false;
    this.lastPrice = null;
    this.requestCount = 0;
    this.lastRequestTime = Date.now();

    this.symbolMap = {
      daxusdt: "^GDAXI",
      spxusdt: "SPY",
      ndxusdt: "QQQ",
      dowusdt: "DIA",
      nikkeiusdt: "EWJ",
    };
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
      console.log(`🔌 Connecting to Alpha Vantage for ${this.symbol}...`);

      if (!this.apiKey || this.apiKey === "demo") {
        console.warn("⚠️  Using demo API key - limited functionality");
      }

      this.isConnected = true;
      this.emit("connected");

      await this.startPolling();

      console.log(`✅ Connected to Alpha Vantage for ${this.symbol}`);
    } catch (error) {
      console.error("❌ Alpha Vantage connection error:", error.message);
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
    }, 60000);
  }

  async fetchPrice() {
    try {
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequestTime;

      if (timeSinceLastRequest < 12000) {
        console.log("⏳ Rate limit - waiting...");
        return;
      }

      this.lastRequestTime = now;
      this.requestCount++;

      const url = `https://www.alphavantage.co/query`;
      const params = {
        function: "GLOBAL_QUOTE",
        symbol: this.symbol,
        apikey: this.apiKey,
      };

      const response = await axios.get(url, { params, timeout: 10000 });

      if (response.data["Note"]) {
        console.warn("⚠️  API rate limit reached:", response.data["Note"]);
        return;
      }

      if (response.data["Error Message"]) {
        console.error("❌ API Error:", response.data["Error Message"]);
        return;
      }

      const quote = response.data["Global Quote"];

      if (!quote || !quote["05. price"]) {
        console.warn("⚠️  No price data available for", this.symbol);
        return;
      }

      const price = parseFloat(quote["05. price"]);
      const volume = parseFloat(quote["06. volume"] || 0);
      const timestamp = new Date(quote["07. latest trading day"]).getTime();

      if (price !== this.lastPrice) {
        this.lastPrice = price;

        const priceData = {
          symbol: this.symbol,
          price: price,
          quantity: volume,
          timestamp: timestamp || Date.now(),
          isBuyerMaker: false,
        };

        this.emit("price", priceData);
        console.log(
          `📊 ${this.symbol}: $${price.toFixed(2)} (Request #${
            this.requestCount
          })`
        );
      }
    } catch (error) {
      if (error.code === "ECONNABORTED") {
        console.error("⏱️  Request timeout for Alpha Vantage");
      } else {
        console.error("❌ Error fetching Alpha Vantage data:", error.message);
      }
      this.emit("error", error);
    }
  }

  scheduleReconnect() {
    setTimeout(() => {
      if (this.isConnected) {
        console.log("🔄 Reconnecting to Alpha Vantage...");
        this.connect();
      }
    }, 30000);
  }

  disconnect() {
    console.log("🔌 Disconnecting from Alpha Vantage...");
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

export default AlphaVantageAdapter;
