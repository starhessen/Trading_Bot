/**
 * Performance Monitor
 * Tracks memory usage and warns before issues occur
 */

class PerformanceMonitor {
  constructor() {
    this.lastCheck = Date.now();
    this.warningThreshold = 50 * 1024 * 1024; // 50MB
    this.criticalThreshold = 100 * 1024 * 1024; // 100MB
  }

  checkMemory() {
    if (!performance.memory) {
      return null;
    }

    const used = performance.memory.usedJSHeapSize;
    const limit = performance.memory.jsHeapSizeLimit;
    const percentage = (used / limit) * 100;

    return {
      used: (used / 1024 / 1024).toFixed(2) + " MB",
      limit: (limit / 1024 / 1024).toFixed(2) + " MB",
      percentage: percentage.toFixed(1) + "%",
      isWarning: used > this.warningThreshold,
      isCritical: used > this.criticalThreshold,
    };
  }

  startMonitoring(interval = 30000) {
    // Check every 30 seconds
    this.interval = setInterval(() => {
      const memory = this.checkMemory();
      if (memory) {
        if (memory.isCritical) {
          console.warn(
            "⚠️ CRITICAL: High memory usage detected:",
            memory.used,
            "/",
            memory.limit
          );
        } else if (memory.isWarning) {
          console.log("⚡ Memory usage:", memory.used, "/", memory.limit);
        }
      }
    }, interval);
  }

  stopMonitoring() {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }
}

export default new PerformanceMonitor();
