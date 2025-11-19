import { query } from "./index.js";

export async function insertTrade({
  tradeType,
  price,
  amount,
  symbol,
  signalReason,
  profitLoss,
}) {
  const text = `
    INSERT INTO trades (trade_type, price, amount, symbol, signal_reason, profit_loss, status)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  const values = [
    tradeType,
    price,
    amount,
    symbol,
    signalReason,
    profitLoss,
    "EXECUTED",
  ];

  try {
    const result = await query(text, values);
    return result.rows[0];
  } catch (error) {
    console.error("Error inserting trade:", error);
    throw error;
  }
}

export async function getAllTrades(limit = 100) {
  const text = `
    SELECT * FROM trades
    ORDER BY timestamp DESC
    LIMIT $1
  `;

  try {
    const result = await query(text, [limit]);
    return result.rows;
  } catch (error) {
    console.error("Error fetching trades:", error);
    throw error;
  }
}

export async function getTradesBySymbol(symbol, limit = 100) {
  const text = `
    SELECT * FROM trades
    WHERE symbol = $1
    ORDER BY timestamp DESC
    LIMIT $2
  `;

  try {
    const result = await query(text, [symbol, limit]);
    return result.rows;
  } catch (error) {
    console.error("Error fetching trades by symbol:", error);
    throw error;
  }
}

export async function updateBotStatus(status) {
  const text = `
    UPDATE bot_status
    SET status = $1, last_updated = CURRENT_TIMESTAMP
    WHERE id = 1
    RETURNING *
  `;

  try {
    const result = await query(text, [status]);
    return result.rows[0];
  } catch (error) {
    console.error("Error updating bot status:", error);
    throw error;
  }
}

export async function getBotStatus() {
  const text = `SELECT * FROM bot_status WHERE id = 1`;

  try {
    const result = await query(text);
    return result.rows[0];
  } catch (error) {
    console.error("Error fetching bot status:", error);
    throw error;
  }
}

export async function insertPriceData({
  symbol,
  open,
  high,
  low,
  close,
  volume,
}) {
  const text = `
    INSERT INTO price_history (symbol, open, high, low, close, volume)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;
  const values = [symbol, open, high, low, close, volume];

  try {
    const result = await query(text, values);
    return result.rows[0];
  } catch (error) {
    console.error("Error inserting price data:", error);
    throw error;
  }
}

export async function getRecentPrices(symbol, limit = 100) {
  const text = `
    SELECT * FROM price_history
    WHERE symbol = $1
    ORDER BY timestamp DESC
    LIMIT $2
  `;

  try {
    const result = await query(text, [symbol, limit]);
    return result.rows.reverse();
  } catch (error) {
    console.error("Error fetching price history:", error);
    throw error;
  }
}

export async function deleteAllTrades() {
  const text = `DELETE FROM trades`;

  try {
    const result = await query(text);
    return { success: true, deletedCount: result.rowCount };
  } catch (error) {
    console.error("Error deleting trades:", error);
    throw error;
  }
}
