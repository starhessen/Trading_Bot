import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import * as LightweightCharts from "lightweight-charts";

function LiveChart({
  priceData,
  strategy = "trendFollowing",
  currentSymbol = null,
}) {
  const [currentPrice, setCurrentPrice] = useState(null);
  const [timeRange, setTimeRange] = useState(300);
  const [showIndicators, setShowIndicators] = useState(true);
  const [chartReady, setChartReady] = useState(false);
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef({});
  const dataPointsRef = useRef([]);
  const lastCalcRef = useRef(0);
  const INDICATOR_THROTTLE_MS = 200;
  const indicatorDataRef = useRef({
    sma20: [],
    sma50: [],
    ema12: [],
    ema26: [],
    bollingerUpper: [],
    bollingerMiddle: [],
    bollingerLower: [],
  });

  // Calculate indicators
  const calculateIndicators = useCallback(
    (dataPoints) => {
      if (!showIndicators || dataPoints.length === 0) return;

      const calcSMA = (period) => {
        const result = [];
        for (let i = 0; i < dataPoints.length; i++) {
          if (i < period - 1) {
            result.push({ time: dataPoints[i].time, value: null });
            continue;
          }
          let sum = 0;
          for (let j = 0; j < period; j++) {
            sum += dataPoints[i - j].value;
          }
          result.push({ time: dataPoints[i].time, value: sum / period });
        }
        return result.filter((p) => p.value !== null);
      };

      const calcEMA = (period) => {
        const k = 2 / (period + 1);
        const result = [];
        let ema = dataPoints[0].value;

        for (let i = 0; i < dataPoints.length; i++) {
          ema = dataPoints[i].value * k + ema * (1 - k);
          result.push({ time: dataPoints[i].time, value: ema });
        }
        return result;
      };

      const calcBollinger = (period = 20, stdDev = 2) => {
        const upper = [];
        const middle = [];
        const lower = [];

        for (let i = 0; i < dataPoints.length; i++) {
          if (i < period - 1) continue;

          let sum = 0;
          for (let j = 0; j < period; j++) {
            sum += dataPoints[i - j].value;
          }
          const mean = sum / period;

          let variance = 0;
          for (let j = 0; j < period; j++) {
            const diff = dataPoints[i - j].value - mean;
            variance += diff * diff;
          }
          const std = Math.sqrt(variance / period);

          const time = dataPoints[i].time;
          upper.push({ time, value: mean + std * stdDev });
          middle.push({ time, value: mean });
          lower.push({ time, value: mean - std * stdDev });
        }

        return { upper, middle, lower };
      };

      indicatorDataRef.current = {
        sma20: calcSMA(20),
        sma50: calcSMA(50),
        ema12: calcEMA(12),
        ema26: calcEMA(26),
        bollinger: calcBollinger(20, 2),
      };
    },
    [showIndicators]
  );

  // Initialize chart
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    const timeoutId = setTimeout(() => {
      try {
        const width = container.clientWidth;
        if (width === 0) return;

        const isDark = document.documentElement.classList.contains("dark");

        const chart = LightweightCharts.createChart(container, {
          layout: {
            background: { type: "solid", color: "transparent" },
            textColor: isDark ? "#94a3b8" : "#64748b",
          },
          grid: {
            vertLines: { color: isDark ? "#334155" : "#e2e8f0" },
            horzLines: { color: isDark ? "#334155" : "#e2e8f0" },
          },
          width: width,
          height: 400,
          timeScale: {
            timeVisible: true,
            secondsVisible: true,
          },
          rightPriceScale: {
            borderVisible: true,
          },
        });

        chartRef.current = chart;

        const lineSeries = chart.addSeries(LightweightCharts.LineSeries, {
          color: "#10b981",
          lineWidth: 2,
        });

        seriesRef.current.line = lineSeries;
        setChartReady(true);

        const handleResize = () => {
          if (container && chart) {
            chart.applyOptions({
              width: container.clientWidth,
            });
          }
        };

        window.addEventListener("resize", handleResize);

        return () => {
          window.removeEventListener("resize", handleResize);
          chart.remove();
          chartRef.current = null;
          seriesRef.current = {};
          setChartReady(false);
        };
      } catch (error) {
        console.error("Error initializing chart:", error);
      }
    }, 100);

    return () => clearTimeout(timeoutId);
  }, []);

  // Update chart theme for dark mode
  useEffect(() => {
    if (!chartRef.current) return;

    const updateTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");

      chartRef.current.applyOptions({
        layout: {
          background: { type: "solid", color: "transparent" },
          textColor: isDark ? "#94a3b8" : "#64748b",
        },
        grid: {
          vertLines: { color: isDark ? "#334155" : "#e2e8f0" },
          horzLines: { color: isDark ? "#334155" : "#e2e8f0" },
        },
      });
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, [chartReady]);

  // Update price data
  useEffect(() => {
    if (!priceData || !seriesRef.current.line) return;

    setCurrentPrice(priceData.price);

    const timestamp = Math.floor(
      new Date(priceData.timestamp).getTime() / 1000
    );

    // Check if this timestamp already exists
    const lastPoint = dataPointsRef.current[dataPointsRef.current.length - 1];
    if (lastPoint && lastPoint.time === timestamp) {
      // Update existing point instead of adding duplicate
      lastPoint.value = priceData.price;
      dataPointsRef.current[dataPointsRef.current.length - 1] = lastPoint;
    } else {
      // Add new point
      dataPointsRef.current.push({
        time: timestamp,
        value: priceData.price,
      });
    }

    // Enforce time range limit
    if (dataPointsRef.current.length > timeRange) {
      dataPointsRef.current = dataPointsRef.current.slice(-timeRange);
    }

    // Update main series
    try {
      seriesRef.current.line.update({
        time: timestamp,
        value: priceData.price,
      });
    } catch (error) {
      console.error("Error updating chart:", error);
    }

    // Recalculate and update indicators (throttled)
    const now = Date.now();
    if (now - lastCalcRef.current >= INDICATOR_THROTTLE_MS) {
      calculateIndicators(dataPointsRef.current);
      lastCalcRef.current = now;
    }
  }, [priceData, timeRange, calculateIndicators]);

  // Strategy configuration
  const strategyConfig = useMemo(() => {
    switch (strategy) {
      case "trendFollowing":
        return {
          lines: ["sma20", "sma50"],
          showBollinger: false,
          showEMA: false,
        };
      case "macd":
        return {
          lines: ["ema12", "ema26"],
          showBollinger: false,
          showEMA: true,
        };
      case "bollinger":
        return {
          lines: ["bollingerMiddle"],
          showBollinger: true,
          showEMA: false,
        };
      case "scalping":
        return { lines: ["ema12"], showBollinger: false, showEMA: true };
      case "swingTrading":
        return {
          lines: ["sma20", "sma50"],
          showBollinger: false,
          showEMA: false,
        };
      case "breakout":
        return { lines: ["sma20"], showBollinger: true, showEMA: false };
      case "meanReversion":
        return { lines: ["sma20"], showBollinger: false, showEMA: false };
      case "momentum":
        return {
          lines: ["ema12", "ema26"],
          showBollinger: false,
          showEMA: true,
        };
      case "ichimoku":
        return {
          lines: ["sma20", "sma50"],
          showBollinger: false,
          showEMA: false,
        };
      case "fibonacci":
        return { lines: ["sma20"], showBollinger: false, showEMA: false };
      default:
        return { lines: ["sma20"], showBollinger: false, showEMA: false };
    }
  }, [strategy]);

  // Update indicators when toggled or strategy changes
  useEffect(() => {
    if (!chartRef.current || !chartReady) return;

    // Remove old indicator series safely
    try {
      Object.keys(seriesRef.current).forEach((key) => {
        if (key !== "line" && seriesRef.current[key]) {
          chartRef.current.removeSeries(seriesRef.current[key]);
          delete seriesRef.current[key];
        }
      });
    } catch (error) {
      console.error("Error removing indicators:", error);
    }

    if (!showIndicators || dataPointsRef.current.length === 0) return;

    try {
      calculateIndicators(dataPointsRef.current);
      const indicators = indicatorDataRef.current;

      // Add indicator series based on strategy
      if (
        strategyConfig.lines.includes("sma20") &&
        indicators.sma20.length > 0
      ) {
        const sma20Series = chartRef.current.addSeries(
          LightweightCharts.LineSeries,
          {
            color: "#f59e0b",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          }
        );
        sma20Series.setData(indicators.sma20);
        seriesRef.current.sma20 = sma20Series;
      }

      if (
        strategyConfig.lines.includes("sma50") &&
        indicators.sma50.length > 0
      ) {
        const sma50Series = chartRef.current.addSeries(
          LightweightCharts.LineSeries,
          {
            color: "#ef4444",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          }
        );
        sma50Series.setData(indicators.sma50);
        seriesRef.current.sma50 = sma50Series;
      }

      if (
        strategyConfig.lines.includes("ema12") &&
        indicators.ema12.length > 0
      ) {
        const ema12Series = chartRef.current.addSeries(
          LightweightCharts.LineSeries,
          {
            color: "#8b5cf6",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          }
        );
        ema12Series.setData(indicators.ema12);
        seriesRef.current.ema12 = ema12Series;
      }

      if (
        strategyConfig.lines.includes("ema26") &&
        indicators.ema26.length > 0
      ) {
        const ema26Series = chartRef.current.addSeries(
          LightweightCharts.LineSeries,
          {
            color: "#ec4899",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          }
        );
        ema26Series.setData(indicators.ema26);
        seriesRef.current.ema26 = ema26Series;
      }

      if (strategyConfig.showBollinger && indicators.bollinger) {
        if (indicators.bollinger.upper.length > 0) {
          const upperSeries = chartRef.current.addSeries(
            LightweightCharts.LineSeries,
            {
              color: "#6366f1",
              lineWidth: 1,
              priceLineVisible: false,
              lastValueVisible: false,
            }
          );
          upperSeries.setData(indicators.bollinger.upper);
          seriesRef.current.bollingerUpper = upperSeries;
        }

        if (indicators.bollinger.middle.length > 0) {
          const middleSeries = chartRef.current.addSeries(
            LightweightCharts.LineSeries,
            {
              color: "#6366f1",
              lineWidth: 2,
              priceLineVisible: false,
              lastValueVisible: false,
            }
          );
          middleSeries.setData(indicators.bollinger.middle);
          seriesRef.current.bollingerMiddle = middleSeries;
        }

        if (indicators.bollinger.lower.length > 0) {
          const lowerSeries = chartRef.current.addSeries(
            LightweightCharts.LineSeries,
            {
              color: "#6366f1",
              lineWidth: 1,
              priceLineVisible: false,
              lastValueVisible: false,
            }
          );
          lowerSeries.setData(indicators.bollinger.lower);
          seriesRef.current.bollingerLower = lowerSeries;
        }
      }
    } catch (error) {
      console.error("Error adding indicators:", error);
    }
  }, [
    showIndicators,
    strategy,
    calculateIndicators,
    strategyConfig,
    chartReady,
  ]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-700">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
            Live Price{" "}
            {currentSymbol && (
              <span className="text-blue-500">
                - {currentSymbol.toUpperCase()}
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time market data
          </p>

          <div className="flex gap-3 items-center mt-3">
            <div className="relative inline-block">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(Number(e.target.value))}
                className="px-3 py-1.5 pr-8 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-2 border-slate-300 dark:border-slate-600 hover:border-blue-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer appearance-none"
              >
                <option value={30}>30s</option>
                <option value={60}>1min</option>
                <option value={120}>2min</option>
                <option value={300}>5min</option>
                <option value={600}>10min</option>
                <option value={900}>15min</option>
              </select>
              <svg
                className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-600 dark:text-slate-300 pointer-events-none"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>

            <label className="flex items-center gap-2 cursor-pointer group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={showIndicators}
                  onChange={(e) => setShowIndicators(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 dark:bg-slate-600 rounded-full peer peer-checked:bg-green-500 transition-colors"></div>
                <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4 shadow-sm"></div>
              </div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-green-500 transition-colors">
                Indicators
              </span>
            </label>
          </div>
        </div>
        {currentPrice && (
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Current Price
            </p>
            <p className="text-4xl font-bold bg-linear-to-r from-blue-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent">
              ${currentPrice.toFixed(2)}
            </p>
          </div>
        )}
      </div>

      <div
        ref={chartContainerRef}
        className="h-[400px] w-full bg-slate-50/50 dark:bg-slate-950/50 rounded-xl p-3"
      >
        {!chartReady && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
            <div className="text-5xl mb-4 animate-bounce">📊</div>
            <p className="text-lg font-semibold mb-1">Initializing chart...</p>
          </div>
        )}
        {chartReady && dataPointsRef.current.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
            <div className="text-5xl mb-4 animate-bounce">📊</div>
            <p className="text-lg font-semibold mb-1">
              Waiting for live data...
            </p>
            <p className="text-xs opacity-70">
              Start the bot to see real-time prices
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
        <div>
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
            Data Points
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {dataPointsRef.current.length}/{timeRange}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
            Time Range
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {timeRange >= 60
              ? `${Math.round(timeRange / 60)}min`
              : `${timeRange}s`}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
            Update Freq.
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            Real-time
          </p>
        </div>
      </div>
    </div>
  );
}

export default LiveChart;
