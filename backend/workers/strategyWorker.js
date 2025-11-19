import { parentPort } from "worker_threads";

function calculateRSI(prices, period = 14) {
  if (prices.length < period + 1) {
    return null;
  }

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) {
      gains += change;
    } else {
      losses += Math.abs(change);
    }
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) {
    return 100;
  }

  const rs = avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);

  return rsi;
}

function calculateSMA(prices, period) {
  if (prices.length < period) {
    return null;
  }

  const recentPrices = prices.slice(-period);
  const sum = recentPrices.reduce((acc, price) => acc + price, 0);
  return sum / period;
}

function calculateEMA(prices, period) {
  if (prices.length < period) {
    return null;
  }

  const multiplier = 2 / (period + 1);
  let ema =
    prices.slice(0, period).reduce((acc, price) => acc + price, 0) / period;

  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
  }

  return ema;
}

function calculateMACD(prices) {
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);

  if (!ema12 || !ema26) return null;

  const macdLine = ema12 - ema26;
  return { macdLine, ema12, ema26 };
}

function calculateBollingerBands(prices, period = 20, stdDev = 2) {
  const sma = calculateSMA(prices, period);
  if (!sma) return null;

  const recentPrices = prices.slice(-period);
  const variance =
    recentPrices.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) /
    period;
  const standardDeviation = Math.sqrt(variance);

  return {
    upper: sma + standardDeviation * stdDev,
    middle: sma,
    lower: sma - standardDeviation * stdDev,
  };
}

function calculateMomentum(prices, period = 10) {
  if (prices.length < period) return null;
  return prices[prices.length - 1] - prices[prices.length - period - 1];
}

function calculateStdDev(prices, period = 20) {
  if (prices.length < period) return null;
  const recentPrices = prices.slice(-period);
  const mean = recentPrices.reduce((sum, price) => sum + price, 0) / period;
  const variance =
    recentPrices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) /
    period;
  return Math.sqrt(variance);
}

function calculateATR(priceData, period = 14) {
  if (priceData.length < period + 1) return null;

  let trueRanges = [];
  for (let i = 1; i < priceData.length; i++) {
    const high = priceData[i].high || priceData[i].close;
    const low = priceData[i].low || priceData[i].close;
    const prevClose = priceData[i - 1].close;

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }

  const recentTR = trueRanges.slice(-period);
  return recentTR.reduce((sum, tr) => sum + tr, 0) / period;
}

function calculateIchimoku(prices) {
  if (prices.length < 52) return null;

  const getLowHigh = (data, period) => {
    const recent = data.slice(-period);
    return {
      high: Math.max(...recent),
      low: Math.min(...recent),
    };
  };

  const tenkan = getLowHigh(prices, 9);
  const kijun = getLowHigh(prices, 26);
  const senkouA =
    ((tenkan.high + tenkan.low) / 2 + (kijun.high + kijun.low) / 2) / 2;
  const senkouB = getLowHigh(prices, 52);

  return {
    tenkanSen: (tenkan.high + tenkan.low) / 2,
    kijunSen: (kijun.high + kijun.low) / 2,
    senkouSpanA: senkouA,
    senkouSpanB: (senkouB.high + senkouB.low) / 2,
  };
}

function calculateFibonacci(prices) {
  if (prices.length < 20) return null;

  const recent = prices.slice(-20);
  const high = Math.max(...recent);
  const low = Math.min(...recent);
  const diff = high - low;

  return {
    level0: high,
    level236: high - diff * 0.236,
    level382: high - diff * 0.382,
    level500: high - diff * 0.5,
    level618: high - diff * 0.618,
    level100: low,
  };
}

function analyzeStrategy(priceData, strategy = "trendFollowing") {
  const prices = priceData.map((p) => p.close);
  const currentPrice = prices[prices.length - 1];

  const rsi = calculateRSI(prices, 14);
  const sma20 = calculateSMA(prices, 20);
  const sma50 = calculateSMA(prices, 50);
  const sma200 = calculateSMA(prices, 200);
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);

  if (rsi === null || sma20 === null || sma50 === null) {
    return {
      signal: "HOLD",
      reason: "Not enough data for analysis",
      indicators: { rsi, sma20, sma50, ema12, ema26, currentPrice },
    };
  }

  let signal = "HOLD";
  let reason = "";

  switch (strategy) {
    case "trendFollowing":
      const ema50 = calculateEMA(prices, 50);
      const momentum = calculateMomentum(prices, 10);

      if (
        sma50 &&
        currentPrice > sma20 &&
        ema12 > ema26 &&
        rsi > 45 &&
        rsi < 75 &&
        momentum > 0
      ) {
        signal = "BUY";
        reason = `Strong buy trend (EMA crossover, RSI: ${rsi.toFixed(
          2
        )}, Momentum: ${momentum.toFixed(2)})`;
      } else if (
        sma50 &&
        currentPrice < sma20 &&
        ema12 < ema26 &&
        rsi < 55 &&
        rsi > 25 &&
        momentum < 0
      ) {
        signal = "SELL";
        reason = `Strong sell trend (EMA crossover, RSI: ${rsi.toFixed(
          2
        )}, Momentum: ${momentum.toFixed(2)})`;
      }
      break;

    case "macd":
      const macd = calculateMACD(prices);
      if (macd) {
        const macdStrength = Math.abs(macd.macdLine);
        if (
          macd.macdLine > -0.5 &&
          macd.ema12 > macd.ema26 &&
          rsi > 40 &&
          rsi < 75
        ) {
          signal = "BUY";
          reason = `MACD bullish (${macd.macdLine.toFixed(
            4
          )}, Strength: ${macdStrength.toFixed(4)})`;
        } else if (
          macd.macdLine < 0.5 &&
          macd.ema12 < macd.ema26 &&
          rsi < 60 &&
          rsi > 25
        ) {
          signal = "SELL";
          reason = `MACD bearish (${macd.macdLine.toFixed(
            4
          )}, Strength: ${macdStrength.toFixed(4)})`;
        }
      }
      break;

    case "bollinger":
      const bb = calculateBollingerBands(prices, 20, 1.8);
      if (bb) {
        const bandwidth = ((bb.upper - bb.lower) / bb.middle) * 100;
        const distanceToLower = ((currentPrice - bb.lower) / bb.lower) * 100;
        const distanceToUpper = ((bb.upper - currentPrice) / bb.upper) * 100;

        if (distanceToLower < 0.5 && rsi < 45) {
          signal = "BUY";
          reason = `BB oversold (${distanceToLower.toFixed(
            2
          )}% from lower, RSI: ${rsi.toFixed(2)})`;
        } else if (distanceToUpper < 0.5 && rsi > 55) {
          signal = "SELL";
          reason = `BB overbought (${distanceToUpper.toFixed(
            2
          )}% from upper, RSI: ${rsi.toFixed(2)})`;
        }
      }
      break;

    case "scalping": {
      // Enhanced scalping: volatility adaptive & confirmation
      const ema3 = calculateEMA(prices, 3);
      const ema8 = calculateEMA(prices, 8);
      const ema50 = calculateEMA(prices, 50);
      const momentum3 = calculateMomentum(prices, 3);
      const stdDev20 = calculateStdDev(prices, 20);
      const atr14 = calculateATR(priceData, 14);

      if (!ema3 || !ema8 || !ema50 || !momentum3 || !stdDev20 || !atr14) {
        signal = "HOLD";
        reason = "Not enough data for scalping indicators";
        break;
      }

      // Volatility percentages
      const atrPerc = (atr14 / currentPrice) * 100; // ATR as percent of price
      const priceChangePerc =
        ((currentPrice - prices[prices.length - 2]) /
          prices[prices.length - 2]) *
        100;
      const zScore = (currentPrice - ema8) / stdDev20; // distance from ema8 in stddevs

      // Confirmation: require last 2 bars maintain EMA3>EMA8 (or < for sell)
      const recentSlice = prices.slice(-3); // need current + 2 previous
      const ema3HistoryOk =
        recentSlice.length === 3 &&
        calculateEMA(prices.slice(0, -1), 3) &&
        calculateEMA(prices.slice(0, -1), 8);
      // Simple boolean for two-bar confirmation
      const lastEma3Prev = calculateEMA(prices.slice(0, -1), 3);
      const lastEma8Prev = calculateEMA(prices.slice(0, -1), 8);
      const bullishConfirm =
        ema3 > ema8 &&
        lastEma3Prev &&
        lastEma8Prev &&
        lastEma3Prev > lastEma8Prev;
      const bearishConfirm =
        ema3 < ema8 &&
        lastEma3Prev &&
        lastEma8Prev &&
        lastEma3Prev < lastEma8Prev;

      // Trend filter: only long if ema8 > ema50 & short if ema8 < ema50
      const trendLong = ema8 > ema50;
      const trendShort = ema8 < ema50;

      // Adaptive thresholds
      const minMovePerc = Math.max(0.02, 0.4 * atrPerc); // floor 0.02%
      const zThreshold = 0.5; // distance in std devs

      if (
        trendLong &&
        bullishConfirm &&
        momentum3 > 0 &&
        (priceChangePerc > minMovePerc || zScore > zThreshold) &&
        rsi > 40 &&
        rsi < 75
      ) {
        signal = "BUY";
        reason = `Scalp BUY (Δ${priceChangePerc.toFixed(
          3
        )}% > ${minMovePerc.toFixed(3)}%, z=${zScore.toFixed(
          2
        )}, ATR%=${atrPerc.toFixed(
          2
        )}, EMA3>EMA8>EMA50, Mom:${momentum3.toFixed(2)})`;
      } else if (
        trendShort &&
        bearishConfirm &&
        momentum3 < 0 &&
        (priceChangePerc < -minMovePerc || zScore < -zThreshold) &&
        rsi < 60 &&
        rsi > 20
      ) {
        signal = "SELL";
        reason = `Scalp SELL (Δ${priceChangePerc.toFixed(
          3
        )}% < -${minMovePerc.toFixed(3)}%, z=${zScore.toFixed(
          2
        )}, ATR%=${atrPerc.toFixed(
          2
        )}, EMA3<EMA8<EMA50, Mom:${momentum3.toFixed(2)})`;
      }
      break;
    }

    case "swingTrading":
      const sma30 = calculateSMA(prices, 30);
      const swingMomentum = calculateMomentum(prices, 10);
      const ema20 = calculateEMA(prices, 20);

      if (sma30 && swingMomentum && ema20) {
        const trendStrength = ((currentPrice - sma30) / sma30) * 100;

        if (
          currentPrice > ema20 &&
          ema20 > sma30 &&
          rsi > 45 &&
          rsi < 75 &&
          swingMomentum > 1
        ) {
          signal = "BUY";
          reason = `Swing BUY (Trend: ${trendStrength.toFixed(
            2
          )}%, RSI: ${rsi.toFixed(2)}, Mom: ${swingMomentum.toFixed(2)})`;
        } else if (
          currentPrice < ema20 &&
          ema20 < sma30 &&
          rsi < 55 &&
          rsi > 25 &&
          swingMomentum < -1
        ) {
          signal = "SELL";
          reason = `Swing SELL (Trend: ${trendStrength.toFixed(
            2
          )}%, RSI: ${rsi.toFixed(2)}, Mom: ${swingMomentum.toFixed(2)})`;
        }
      }
      break;

    case "breakout":
      const breakoutSma10 = calculateSMA(prices, 10);
      const breakoutStdDev = calculateStdDev(prices, 20);
      const breakMomentum = calculateMomentum(prices, 5);

      if (breakoutSma10 && breakoutStdDev && breakMomentum) {
        const breakoutThreshold = breakoutSma10 + breakoutStdDev * 1.2;
        const breakdownThreshold = breakoutSma10 - breakoutStdDev * 1.2;
        const volatility = (breakoutStdDev / breakoutSma10) * 100;

        if (
          currentPrice > breakoutThreshold &&
          breakMomentum > 1 &&
          rsi > 50 &&
          rsi < 80
        ) {
          signal = "BUY";
          reason = `Breakout (${currentPrice.toFixed(
            2
          )} > ${breakoutThreshold.toFixed(2)}, Mom: ${breakMomentum.toFixed(
            2
          )}, Vol: ${volatility.toFixed(2)}%)`;
        } else if (
          currentPrice < breakdownThreshold &&
          breakMomentum < -1 &&
          rsi < 50 &&
          rsi > 20
        ) {
          signal = "SELL";
          reason = `Breakdown (${currentPrice.toFixed(
            2
          )} < ${breakdownThreshold.toFixed(2)}, Mom: ${breakMomentum.toFixed(
            2
          )}, Vol: ${volatility.toFixed(2)}%)`;
        }
      }
      break;

    case "meanReversion":
      const sma30mr = calculateSMA(prices, 30);
      const ema20mr = calculateEMA(prices, 20);
      const deviation = sma30mr
        ? ((currentPrice - sma30mr) / sma30mr) * 100
        : 0;
      const mrMomentum = calculateMomentum(prices, 5);

      if (deviation < -1.8 && rsi < 40 && mrMomentum < 0) {
        signal = "BUY";
        reason = `Mean reversion BUY (${deviation.toFixed(
          2
        )}% below, RSI: ${rsi.toFixed(2)}, Mom: ${mrMomentum.toFixed(2)})`;
      } else if (deviation > 1.8 && rsi > 60 && mrMomentum > 0) {
        signal = "SELL";
        reason = `Mean reversion SELL (${deviation.toFixed(
          2
        )}% above, RSI: ${rsi.toFixed(2)}, Mom: ${mrMomentum.toFixed(2)})`;
      }
      break;

    case "momentum":
      const momentumShort = calculateMomentum(prices, 5);
      const momentumMid = calculateMomentum(prices, 10);
      const momentumLong = calculateMomentum(prices, 20);

      if (momentumShort && momentumMid && momentumLong) {
        const momStrength =
          (Math.abs(momentumShort) + Math.abs(momentumMid)) / 2;

        if (
          momentumShort > 0.5 &&
          momentumMid > 0 &&
          currentPrice > sma20 &&
          rsi > 48 &&
          rsi < 78
        ) {
          signal = "BUY";
          reason = `Momentum BUY (5p: ${momentumShort.toFixed(
            2
          )}, 10p: ${momentumMid.toFixed(2)}, Strength: ${momStrength.toFixed(
            2
          )})`;
        } else if (
          momentumShort < -0.5 &&
          momentumMid < 0 &&
          currentPrice < sma20 &&
          rsi < 52 &&
          rsi > 22
        ) {
          signal = "SELL";
          reason = `Momentum SELL (5p: ${momentumShort.toFixed(
            2
          )}, 10p: ${momentumMid.toFixed(2)}, Strength: ${momStrength.toFixed(
            2
          )})`;
        }
      }
      break;

    case "ichimoku":
      const ichimoku = calculateIchimoku(prices);

      if (ichimoku) {
        const cloudTop = Math.max(ichimoku.senkouSpanA, ichimoku.senkouSpanB);
        const cloudBottom = Math.min(
          ichimoku.senkouSpanA,
          ichimoku.senkouSpanB
        );

        if (currentPrice > cloudTop && ichimoku.tenkanSen > ichimoku.kijunSen) {
          signal = "BUY";
          reason = `Price above cloud (${currentPrice.toFixed(
            2
          )} > ${cloudTop.toFixed(2)}), Tenkan > Kijun`;
        } else if (
          currentPrice < cloudBottom &&
          ichimoku.tenkanSen < ichimoku.kijunSen
        ) {
          signal = "SELL";
          reason = `Price below cloud (${currentPrice.toFixed(
            2
          )} < ${cloudBottom.toFixed(2)}), Tenkan < Kijun`;
        }
      }
      break;

    case "fibonacci":
      const fib = calculateFibonacci(prices);

      if (fib) {
        const isUptrend =
          prices[prices.length - 1] > prices[prices.length - 10];

        if (
          isUptrend &&
          currentPrice <= fib.level618 &&
          currentPrice >= fib.level100 &&
          rsi < 50
        ) {
          signal = "BUY";
          reason = `Fib retracement buy (${currentPrice.toFixed(
            2
          )} at 61.8% level: ${fib.level618.toFixed(2)})`;
        } else if (
          !isUptrend &&
          currentPrice >= fib.level382 &&
          currentPrice <= fib.level0 &&
          rsi > 50
        ) {
          signal = "SELL";
          reason = `Fib retracement sell (${currentPrice.toFixed(
            2
          )} at 38.2% level: ${fib.level382.toFixed(2)})`;
        }
      }
      break;

    case "emaCrossoverRsi":
      // Calculate current EMAs
      const ema12Current = calculateEMA(prices, 12);
      const ema26Current = calculateEMA(prices, 26);

      // Calculate previous EMAs for crossover detection
      if (prices.length < 27) {
        signal = "HOLD";
        reason = "Not enough data for EMA crossover analysis (need 27+ prices)";
        break;
      }

      const prevPrices = prices.slice(0, -1);
      const ema12Prev = calculateEMA(prevPrices, 12);
      const ema26Prev = calculateEMA(prevPrices, 26);

      // Validate all EMAs are calculated
      if (!ema12Current || !ema26Current || !ema12Prev || !ema26Prev || !rsi) {
        signal = "HOLD";
        reason = "Insufficient data for EMA crossover calculation";
        break;
      }

      // Detect crossovers
      const bullishCross =
        ema12Prev <= ema26Prev && ema12Current > ema26Current; // Golden Cross
      const bearishCross =
        ema12Prev >= ema26Prev && ema12Current < ema26Current; // Death Cross

      // BUY: Golden Cross + RSI between 50-75
      if (bullishCross && rsi >= 50 && rsi <= 75) {
        signal = "BUY";
        reason = `Golden Cross detected! EMA(12) crossed above EMA(26), RSI: ${rsi.toFixed(
          2
        )} (bullish momentum)`;
      }
      // SELL: Death Cross + RSI between 25-50 (or exit on opposite cross)
      else if (bearishCross && rsi >= 25 && rsi <= 50) {
        signal = "SELL";
        reason = `Death Cross detected! EMA(12) crossed below EMA(26), RSI: ${rsi.toFixed(
          2
        )} (bearish momentum)`;
      }
      // Optional: Exit long position on any Death Cross (even if RSI outside range)
      else if (bearishCross) {
        signal = "SELL";
        reason = `Exit signal: Death Cross detected (EMA bearish crossover), RSI: ${rsi.toFixed(
          2
        )}`;
      }
      // Hold otherwise
      else {
        signal = "HOLD";
        reason = `No crossover detected. EMA12: ${ema12Current.toFixed(
          2
        )}, EMA26: ${ema26Current.toFixed(2)}, RSI: ${rsi.toFixed(2)}`;
      }
      break;

    default:
      if (sma50 && currentPrice > sma50 && ema12 > ema26) {
        signal = "BUY";
        reason = `Uptrend (Price > SMA50, EMA bullish)`;
      } else if (sma50 && currentPrice < sma50 && ema12 < ema26) {
        signal = "SELL";
        reason = `Downtrend (Price < SMA50, EMA bearish)`;
      }
      break;
  }

  return {
    signal,
    reason,
    indicators: {
      rsi: rsi.toFixed(2),
      sma20: sma20.toFixed(2),
      sma50: sma50.toFixed(2),
      ema12: ema12.toFixed(2),
      ema26: ema26.toFixed(2),
      currentPrice: currentPrice.toFixed(2),
    },
  };
}

parentPort.on("message", (data) => {
  try {
    const { type, payload } = data;

    if (type === "ANALYZE") {
      const strategy = payload.strategy || "combined";
      const result = analyzeStrategy(payload.priceData, strategy);
      parentPort.postMessage({
        type: "SIGNAL",
        payload: result,
      });
    } else if (type === "STOP") {
      parentPort.postMessage({ type: "STOPPED" });
      process.exit(0);
    }
  } catch (error) {
    parentPort.postMessage({
      type: "ERROR",
      payload: { message: error.message },
    });
  }
});

parentPort.postMessage({ type: "READY" });
