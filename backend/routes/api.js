import {
  getAllTrades,
  updateBotStatus,
  getBotStatus,
  deleteAllTrades,
  insertTrade,
} from "../db/trades.js";

export default async function routes(fastify, options) {
  const { tradingBot } = options;

  fastify.post("/api/bot/start", async (request, reply) => {
    try {
      if (tradingBot.isRunning) {
        return reply.code(400).send({
          success: false,
          message: "Bot is already running",
        });
      }

      const {
        strategy = "combined",
        symbol = "btcusdt",
        stopLoss = 2,
        tradeSize = 10,
        riskReward = 2,
      } = request.body || {};

      await tradingBot.start(strategy, symbol, stopLoss, tradeSize, riskReward);
      await updateBotStatus("ACTIVE");

      return reply.send({
        success: true,
        message: "Trading bot started successfully",
        strategy: strategy,
        symbol: symbol,
        stopLoss: stopLoss,
        tradeSize: tradeSize,
        riskReward: riskReward,
        status: tradingBot.getStatus(),
      });
    } catch (error) {
      console.error("Error starting bot:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to start bot",
        error: error.message,
      });
    }
  });

  fastify.post("/api/bot/stop", async (request, reply) => {
    try {
      if (!tradingBot.isRunning) {
        return reply.code(400).send({
          success: false,
          message: "Bot is not running",
        });
      }

      await tradingBot.stop();
      await updateBotStatus("STOPPED");

      return reply.send({
        success: true,
        message: "Trading bot stopped successfully",
        status: tradingBot.getStatus(),
      });
    } catch (error) {
      console.error("Error stopping bot:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to stop bot",
        error: error.message,
      });
    }
  });

  fastify.get("/api/bot/status", async (request, reply) => {
    try {
      const dbStatus = await getBotStatus();
      const runtimeStatus = tradingBot.getStatus();

      return reply.send({
        success: true,
        status: {
          ...dbStatus,
          ...runtimeStatus,
        },
      });
    } catch (error) {
      console.error("Error getting bot status:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to get bot status",
        error: error.message,
      });
    }
  });

  fastify.get("/api/trades/history", async (request, reply) => {
    try {
      const { limit = 100 } = request.query;
      const trades = await getAllTrades(parseInt(limit));

      return reply.send({
        success: true,
        count: trades.length,
        trades,
      });
    } catch (error) {
      console.error("Error fetching trade history:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to fetch trade history",
        error: error.message,
      });
    }
  });

  fastify.delete("/api/trades/history", async (request, reply) => {
    try {
      const result = await deleteAllTrades();

      return reply.send({
        success: true,
        message: "All trades deleted successfully",
        deletedCount: result.deletedCount,
      });
    } catch (error) {
      console.error("Error deleting trades:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to delete trades",
        error: error.message,
      });
    }
  });

  // Manual trade endpoint
  fastify.post("/api/trades/manual", async (request, reply) => {
    try {
      const {
        tradeType,
        price,
        amount,
        symbol,
        trader = "USER",
      } = request.body || {};

      if (!tradeType || !price || !amount || !symbol) {
        return reply.code(400).send({
          success: false,
          message: "Missing required fields",
        });
      }

      const trade = await insertTrade({
        tradeType,
        price,
        amount,
        symbol,
        signalReason: `Manual ${tradeType} by ${trader}`,
        profitLoss: 0,
      });

      return reply.send({
        success: true,
        message: "Manual trade recorded successfully",
        trade,
      });
    } catch (error) {
      console.error("Error recording manual trade:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to record manual trade",
        error: error.message,
      });
    }
  });

  fastify.get("/api/health", async (request, reply) => {
    return reply.send({
      success: true,
      message: "Server is healthy",
      timestamp: new Date().toISOString(),
    });
  });
}
