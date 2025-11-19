import axios from "axios";

const API_BASE_URL = "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const startBot = async (
  strategy = "combined",
  symbol = "btcusdt",
  stopLoss = 2,
  tradeSize = 10,
  riskReward = 2
) => {
  const response = await api.post("/bot/start", {
    strategy,
    symbol,
    stopLoss,
    tradeSize,
    riskReward,
  });
  return response.data;
};

export const stopBot = async () => {
  const response = await api.post("/bot/stop");
  return response.data;
};

export const getBotStatus = async () => {
  const response = await api.get("/bot/status");
  return response.data;
};

// Trade history
export const getTradeHistory = async (limit = 100) => {
  const response = await api.get("/trades/history", {
    params: { limit },
  });
  return response.data;
};

export const deleteAllTrades = async () => {
  const response = await api.delete("/trades/history");
  return response.data;
};

// Manual trading
export const recordManualTrade = async (tradeType, price, amount, symbol) => {
  const response = await api.post("/trades/manual", {
    tradeType,
    price,
    amount,
    symbol,
    trader: "USER",
  });
  return response.data;
};

// Health check
export const checkHealth = async () => {
  const response = await api.get("/health");
  return response.data;
};

export default api;
