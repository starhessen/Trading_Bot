import Fastify from "fastify";
import cors from "@fastify/cors";
import { Server } from "socket.io";
import dotenv from "dotenv";
import TradingBot from "./services/tradingBot.js";
import routes from "./routes/api.js";
import pool from "./db/index.js";

dotenv.config();

const PORT = process.env.PORT || 3001;
const HOST = "0.0.0.0";

const fastify = Fastify({
  logger: {
    level: "info",
    transport: {
      target: "pino-pretty",
      options: {
        translateTime: "HH:MM:ss Z",
        ignore: "pid,hostname",
      },
    },
  },
});

await fastify.register(cors, {
  origin: [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
  ],
  credentials: true,
});

const io = new Server(fastify.server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:3000",
    ],
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log(`✅ Client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });

  socket.on("ping", () => {
    socket.emit("pong");
  });
});

const botConfig = {
  wsUrl: process.env.EXCHANGE_WS_URL || "wss://stream.binance.com:9443/ws",
  tradingPair: process.env.TRADING_PAIR || "btcusdt",
  strategyInterval: parseInt(process.env.STRATEGY_INTERVAL) || 5000,
  // New: control DB persistence and candle aggregation interval
  persistPrices:
    typeof process.env.PERSIST_PRICES === "string"
      ? process.env.PERSIST_PRICES.toLowerCase() !== "false"
      : true,
  priceCandleIntervalMs: parseInt(process.env.PRICE_CANDLE_INTERVAL_MS) || 5000,
  // Trading limits
  minEntryCooldownMs: parseInt(process.env.TRADE_COOLDOWN_MS) || 20000,
  maxTradesPerMinute: parseInt(process.env.MAX_TRADES_PER_MINUTE) || 3,
  // Scalping-specific overrides
  scalpingCandleIntervalMs:
    parseInt(process.env.SCALPING_CANDLE_INTERVAL_MS) || 1000,
  scalpingCooldownMs: parseInt(process.env.SCALPING_TRADE_COOLDOWN_MS) || 5000,
  scalpingMaxTradesPerMinute:
    parseInt(process.env.SCALPING_MAX_TRADES_PER_MINUTE) || 6,
};

const tradingBot = new TradingBot(botConfig, io);

await fastify.register(routes, { tradingBot });

fastify.get("/", async (request, reply) => {
  return {
    message: "🤖 Trading Bot API",
    version: "1.0.0",
    status: "running",
    endpoints: {
      health: "/api/health",
      botStart: "POST /api/bot/start",
      botStop: "POST /api/bot/stop",
      botStatus: "GET /api/bot/status",
      tradeHistory: "GET /api/trades/history",
    },
  };
});

const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received, shutting down gracefully...`);

  try {
    if (tradingBot.isRunning) {
      await tradingBot.stop();
    }

    io.close();

    await pool.end();

    await fastify.close();

    console.log("✅ Server shut down successfully");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error during shutdown:", error);
    process.exit(1);
  }
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: HOST });
    console.log(`
╔════════════════════════════════════════╗
║   🤖 Trading Bot Server Running       ║
║   📡 Server: http://localhost:${PORT}   ║
║   🔌 Socket.io: Ready                  ║
║   💾 Database: Connected               ║
╚════════════════════════════════════════╝
    `);
  } catch (error) {
    console.error("❌ Error starting server:", error);
    process.exit(1);
  }
};

start();
