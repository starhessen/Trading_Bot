import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { createChart } from "lightweight-charts";

function LiveChart({
  priceData,
  trades = [],
  strategy = "trendFollowing",
  currentSymbol = null,
}) {
  const [currentPrice, setCurrentPrice] = useState(null);
  const [timeRange, setTimeRange] = useState(300); // Anzahl Datenpunkte (300s = 5min)
  const [showIndicators, setShowIndicators] = useState(true);
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef({});
  const priceRef = useRef(null);
  const dataPointsRef = useRef([]);
  const processedTradesRef = useRef(new Set());
  const latestTradeRef = useRef(null);
  const indicatorDataRef = useRef({
    sma20: [],
    sma50: [],
    ema12: [],
    ema26: [],
    bollingerUpper: [],
    bollingerMiddle: [],
    bollingerLower: [],
  });

  // Update latest trade reference
  useEffect(() => {
    if (trades && trades.length > 0) {
      latestTradeRef.current = trades[trades.length - 1];
    } else {
      latestTradeRef.current = null;
      processedTradesRef.current.clear();
    }
  }, [trades]);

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
    if (!container) {
      console.log("Container not ready");
      return;
    }

    // Wait for container to have dimensions
    const initChart = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      
      console.log("Initializing chart...");
      console.log("Container dimensions:", width, "x", height);

      if (width === 0 || height === 0) {
        console.log("Container has no dimensions, waiting...");
        setTimeout(initChart, 100);
        return;
      }

      try {
        const isDark = document.documentElement.classList.contains("dark");
        
        const chart = createChart(container, {
          layout: {
            background: { type: 'solid', color: 'transparent' },
            textColor: isDark ? "#94a3b8" : "#64748b",
          },
          grid: {
            vertLines: { color: isDark ? "#334155" : "#e2e8f0" },
            horzLines: { color: isDark ? "#334155" : "#e2e8f0" },
          },
          width: width,
          height: 500,
          timeScale: {
            timeVisible: true,
            secondsVisible: true,
            borderColor: "#94a3b8",
          },
          rightPriceScale: {
            borderColor: "#94a3b8",
          },
          crosshair: {
            vertLine: {
              color: "#3b82f6",
              width: 1,
              style: 3,
              labelBackgroundColor: "#3b82f6",
            },
            horzLine: {
              color: "#3b82f6",
              width: 1,
              style: 3,
              labelBackgroundColor: "#3b82f6",
            },
          },
        });

        console.log("Chart created successfully");
        chartRef.current = chart;

        // Create main price series
        const lineSeries = chart.addLineSeries({
          color: "#10b981",
          lineWidth: 2,
          priceLineVisible: true,
          lastValueVisible: true,
          title: 'Price',
        });
        seriesRef.current.line = lineSeries;
        
        console.log("Line series added successfully:", lineSeries);

        // Handle window resize
        const handleResize = () => {
          if (chartContainerRef.current && chartRef.current) {
            chart.applyOptions({
              width: chartContainerRef.current.clientWidth,
            });
          }
        };

        window.addEventListener("resize", handleResize);

        // Cleanup function
        return () => {
          window.removeEventListener("resize", handleResize);
          if (chartRef.current) {
            chart.remove();
          }
          chartRef.current = null;
          seriesRef.current = {};
        };
      } catch (error) {
        console.error("Error initializing chart:", error);
      }
    };

    // Start initialization
    const cleanup = initChart();
    
    // Return cleanup function if provided
    return cleanup;
  }, []);

  // Update chart theme for dark mode
  useEffect(() => {
    if (!chartRef.current) return;

    const updateTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");

      chartRef.current.applyOptions({
        layout: {
          background: { type: 'solid', color: 'transparent' },
          textColor: isDark ? "#94a3b8" : "#64748b",
        },
        grid: {
          vertLines: { color: isDark ? "#334155" : "#e2e8f0" },
          horzLines: { color: isDark ? "#334155" : "#e2e8f0" },
        },
      });
    };

    updateTheme();
    
    // Listen for theme changes
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Update price data
  useEffect(() => {
    if (!priceData || !seriesRef.current.line) {
      console.log("Waiting for data or series...", { 
        hasPriceData: !!priceData, 
        hasLineSeries: !!seriesRef.current.line 
      });
      return;
    }

    setCurrentPrice(priceData.price);

    const timestamp = Math.floor(
      new Date(priceData.timestamp).getTime() / 1000
    );
    const newPoint = {
      time: timestamp,
      value: priceData.price,
    };

    console.log("Adding new price point:", newPoint);

    // Add to data points
    dataPointsRef.current.push(newPoint);

    // Enforce time range limit
    if (dataPointsRef.current.length > timeRange) {
      dataPointsRef.current = dataPointsRef.current.slice(-timeRange);
    }

    // Update main series
    try {
      seriesRef.current.line.update(newPoint);
      console.log("Chart updated successfully. Total points:", dataPointsRef.current.length);
    } catch (error) {
      console.error("Error updating chart:", error);
    }

    // Recalculate and update indicators
    calculateIndicators(dataPointsRef.current);

    // Check for trade markers
    const latestTrade = latestTradeRef.current;
    if (latestTrade && latestTrade.timestamp) {
      const tradeId = `${latestTrade.timestamp}_${latestTrade.trade_type}`;

      if (!processedTradesRef.current.has(tradeId)) {
        const tradeTime = new Date(latestTrade.timestamp).getTime();
        const diff = Math.abs(
          tradeTime - new Date(priceData.timestamp).getTime()
        );

        if (diff < 2000) {
          // Create markers array for the main line series
          const markers = [];

          if (latestTrade.trade_type === "BUY") {
            markers.push({
              time: timestamp,
              position: "belowBar",
              color: "#10b981",
              shape: "arrowUp",
              text: "BUY",
            });
          } else if (latestTrade.trade_type === "SELL") {
            markers.push({
              time: timestamp,
              position: "aboveBar",
              color: "#ef4444",
              shape: "arrowDown",
              text: "SELL",
            });
          }

          if (markers.length > 0) {
            seriesRef.current.line.setMarkers(markers);
          }

          processedTradesRef.current.add(tradeId);
        }
      }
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
    if (!chartRef.current) return;

    // Remove old indicator series
    Object.keys(seriesRef.current).forEach((key) => {
      if (key !== "line") {
        chartRef.current.removeSeries(seriesRef.current[key]);
        delete seriesRef.current[key];
      }
    });

    if (!showIndicators || dataPointsRef.current.length === 0) return;

    calculateIndicators(dataPointsRef.current);
    const indicators = indicatorDataRef.current;

    // Add indicator series based on strategy
    if (strategyConfig.lines.includes("sma20") && indicators.sma20.length > 0) {
      const sma20Series = chartRef.current.addLineSeries({
        color: "#f59e0b",
        lineWidth: 2,
        lineStyle: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      sma20Series.setData(indicators.sma20);
      seriesRef.current.sma20 = sma20Series;
    }

    if (strategyConfig.lines.includes("sma50") && indicators.sma50.length > 0) {
      const sma50Series = chartRef.current.addLineSeries({
        color: "#ef4444",
        lineWidth: 2,
        lineStyle: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      sma50Series.setData(indicators.sma50);
      seriesRef.current.sma50 = sma50Series;
    }

    if (strategyConfig.lines.includes("ema12") && indicators.ema12.length > 0) {
      const ema12Series = chartRef.current.addLineSeries({
        color: "#8b5cf6",
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ema12Series.setData(indicators.ema12);
      seriesRef.current.ema12 = ema12Series;
    }

    if (strategyConfig.lines.includes("ema26") && indicators.ema26.length > 0) {
      const ema26Series = chartRef.current.addLineSeries({
        color: "#ec4899",
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ema26Series.setData(indicators.ema26);
      seriesRef.current.ema26 = ema26Series;
    }

    if (strategyConfig.showBollinger && indicators.bollinger) {
      if (indicators.bollinger.upper.length > 0) {
        const upperSeries = chartRef.current.addLineSeries({
          color: "#6366f1",
          lineWidth: 1,
          lineStyle: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        upperSeries.setData(indicators.bollinger.upper);
        seriesRef.current.bollingerUpper = upperSeries;
      }

      if (indicators.bollinger.middle.length > 0) {
        const middleSeries = chartRef.current.addLineSeries({
          color: "#6366f1",
          lineWidth: 2,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        middleSeries.setData(indicators.bollinger.middle);
        seriesRef.current.bollingerMiddle = middleSeries;
      }

      if (indicators.bollinger.lower.length > 0) {
        const lowerSeries = chartRef.current.addLineSeries({
          color: "#6366f1",
          lineWidth: 1,
          lineStyle: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        lowerSeries.setData(indicators.bollinger.lower);
        seriesRef.current.bollingerLower = lowerSeries;
      }
    }
  }, [showIndicators, strategy, calculateIndicators, strategyConfig]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-200 dark:border-slate-700">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Live Price{" "}
            {currentSymbol && (
              <span className="text-blue-500">
                - {currentSymbol.toUpperCase()}
              </span>
            )}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time market data
          </p>

          <div className="flex gap-4 items-center mt-4">
            <div className="relative inline-block">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(Number(e.target.value))}
                className="px-4 py-2 pr-10 rounded-lg text-sm font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-2 border-slate-300 dark:border-slate-600 hover:border-blue-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer appearance-none"
              >
                <option value={30}>30 Sekunden</option>
                <option value={60}>1 Minute</option>
                <option value={120}>2 Minuten</option>
                <option value={300}>5 Minuten</option>
                <option value={600}>10 Minuten</option>
                <option value={900}>15 Minuten</option>
              </select>
              <svg
                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 dark:text-slate-300 pointer-events-none"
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
                <div className="w-11 h-6 bg-slate-300 dark:bg-slate-600 rounded-full peer peer-checked:bg-green-500 transition-colors"></div>
                <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow-sm"></div>
              </div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300 group-hover:text-green-500 transition-colors">
                Indicators
              </span>
            </label>
          </div>
        </div>
        {currentPrice && (
          <div ref={priceRef} className="text-right">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
              Current Price
            </p>
            <p className="text-5xl font-bold bg-linear-to-r from-blue-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent">
              ${currentPrice.toFixed(2)}
            </p>
          </div>
        )}
      </div>

      <div
        ref={chartContainerRef}
        className="h-[500px] xl:h-[600px] 2xl:h-[700px] w-full bg-slate-50/50 dark:bg-slate-950/50 rounded-2xl p-4"
      >
        {dataPointsRef.current.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
            <div className="text-7xl mb-6 animate-bounce">📊</div>
            <p className="text-xl font-semibold mb-2">
              Waiting for live data...
            </p>
            <p className="text-sm opacity-70">
              Start the bot to see real-time prices
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 dark:border-slate-700">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Data Points
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            {dataPointsRef.current.length}/{timeRange}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Time Range
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            {timeRange >= 60
              ? `${Math.round(timeRange / 60)}min`
              : `${timeRange}s`}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Update Freq.
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            Real-time
          </p>
        </div>
      </div>
    </div>
  );
}

export default LiveChart;
