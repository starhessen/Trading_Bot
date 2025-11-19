import WebSocket from "ws";
import EventEmitter from "events";

class ExchangeWebSocket extends EventEmitter {
  constructor(url, symbol) {
    super();
    this.url = url;
    this.symbol = symbol.toLowerCase();
    this.ws = null;
    this.reconnectInterval = 5000; // base
    this.pingInterval = null;
    this.reconnectTimeout = null;
    this.isManualClose = false;
    this.reconnectAttempts = 0;
  }

  connect() {
    try {
      const streamUrl = `${this.url}/${this.symbol}@trade`;

      console.log(`🔌 Connecting to ${streamUrl}...`);
      this.ws = new WebSocket(streamUrl);

      this.ws.on("open", () => {
        console.log("✅ WebSocket connected to exchange");
        this.emit("connected");
        this.startPingPong();
        this.reconnectAttempts = 0; // reset on successful connect
      });

      this.ws.on("message", (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(message);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      });

      this.ws.on("error", (error) => {
        console.error("❌ WebSocket error:", error.message);
        this.emit("error", error);
      });

      this.ws.on("close", (code, reason) => {
        console.log(`🔌 WebSocket closed: ${code} - ${reason}`);
        this.cleanup();

        if (!this.isManualClose) {
          this.scheduleReconnect();
        }
      });

      this.ws.on("pong", () => {});
    } catch (error) {
      console.error("Error creating WebSocket connection:", error);
      this.scheduleReconnect();
    }
  }

  handleMessage(message) {
    if (message.e === "trade") {
      const priceData = {
        symbol: message.s,
        price: parseFloat(message.p),
        quantity: parseFloat(message.q),
        timestamp: message.T,
        isBuyerMaker: message.m,
      };

      this.emit("price", priceData);
    }
  }

  startPingPong() {
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.ping();
      }
    }, 30000);
  }

  scheduleReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    // Exponential backoff with cap at 30s
    const delay = Math.min(
      this.reconnectInterval * Math.pow(2, this.reconnectAttempts),
      30000
    );
    this.reconnectAttempts = Math.min(this.reconnectAttempts + 1, 10);

    console.log(`🔄 Reconnecting in ${Math.round(delay / 1000)} seconds...`);

    this.reconnectTimeout = setTimeout(() => {
      if (!this.isManualClose) {
        this.connect();
      }
    }, delay);
  }

  cleanup() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  disconnect() {
    this.isManualClose = true;

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.cleanup();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    console.log("🔌 WebSocket disconnected");
    this.emit("disconnected");
  }

  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

export default ExchangeWebSocket;
