## Preis-Persistenz & Candle Aggregation (Update November 2025)

Zur Reduktion der Datenbanklast werden einzelne Tick-Events nicht mehr direkt gespeichert. Stattdessen aggregiert der Bot eingehende Marktpreise zu OHLCV-Candles über ein konfigurierbares Intervall.

### Neue Environment Flags

| Variable                   | Default | Beschreibung                                                                                                      |
| -------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| `PERSIST_PRICES`           | `true`  | Wenn `false`, werden keine Candles in `price_history` geschrieben. Analyse nutzt ausschließlich In‑Memory Buffer. |
| `PRICE_CANDLE_INTERVAL_MS` | `5000`  | Aggregationsdauer für eine Candle (z.B. 1000=1s Scalping, 5000 Standard).                                         |

### Technische Umsetzung

1. `tradingBot.js` führt eine laufende Candle (`currentCandle`) mit `open/high/low/close/volume`.
2. Alle eingehenden Ticks aktualisieren High/Low/Close und akkumulieren Volumen.
3. Ein Intervall-Timer flush't die Candle (`flushCandle`) in die Datenbank – nur wenn `PERSIST_PRICES=true`.
4. Analyse (`analyzeAndTrade`) nutzt DB + Buffer wenn Persistenz aktiv, sonst ausschließlich Buffer.

### Vorteile

- Deutlich weniger Schreiboperationen (statt x Ticks nur 1 Insert pro Intervall).
- Flexible Performance-Anpassung für Demo vs. Produktionsbetrieb.
- Konsistentere Zeitreihen für spätere Backtests.

### Wann deaktivieren?

- Reines Frontend-Demo ohne historische Auswertung.
- Ressourcen-schwache Entwicklungsumgebung.

### Wann aktiv lassen?

- Backtesting / Performance Analyse.
- Mehrere parallele Clients benötigen konsistente Historie.
- Neustarts des Bots sollen Trends rekonstruieren können.

### Mögliche Erweiterungen (Future)

- Adaptive Candle-Länge (niedriges Volumen → längere Intervalle).
- Kompression/Archivierung alter Candles.
- In-Memory Ringbuffer mit Limit und optionaler Spill‑to‑Disk.

# Trading Bot - Design Update 🎨

## What's New

### ✨ Visual Design Overhaul

- **Fat Choy inspired design** - Bold, playful, street-style aesthetics
- **Brutalist UI** - Strong borders, bold typography, flat shadows
- **Courier New monospace font** - Technical, retro vibe
- **Zero border-radius** - Sharp, geometric shapes

### 🌓 Dark/Light Mode Toggle

- Smooth theme transitions with CSS variables
- Persistent theme selection (localStorage)
- Custom color palettes for each mode
- Theme toggle button in header

### 🎬 GSAP Animations

- **Smooth entrance animations** for all components
- **Elastic price updates** in LiveChart
- **Slide-in animations** for new trades
- **Bounce effects** on buttons and badges
- **Floating doodle decorations** in background

### 🎨 Color Scheme

**Dark Mode:**

- Background: `#0f0f1e` / `#1e1e2e`
- Accents: `#ff6b6b` (red), `#4ecdc4` (teal), `#ffe66d` (yellow)
- Buy: `#22c55e` | Sell: `#ef4444`

**Light Mode:**

- Background: `#faf8f3` / `#ffffff`
- Accents: `#ff6b6b`, `#4ecdc4`, `#ffa94d`
- Buy: `#16a34a` | Sell: `#dc2626`

### 📦 New Components

**ThemeContext** (`src/context/ThemeContext.jsx`)

- Theme state management
- LocalStorage persistence

**ThemeToggle** (`src/components/ThemeToggle.jsx`)

- Toggle button (☀️/🌙)
- Animated rotation on click

### 🔧 Updated Components

**BotControlPanel:**

- Skewed status badges
- 3D shadow effects
- GSAP entrance animation

**LiveChart:**

- Area chart with gradient fill
- Animated price counter
- Custom tooltip styling
- Decorative emoji backgrounds

**TradeLog:**

- Skewed badges for trade types
- Hover effects on rows
- Custom scrollbar design
- Animated new trade entries

**App:**

- Floating doodle decorations
- Pattern background overlay
- Sticky header with blur effect

## 🚀 Usage

The theme toggle automatically appears in the header. Click to switch between light/dark modes.

All animations run automatically using GSAP - no configuration needed!

## 🎯 Performance

- CSS variables for instant theme switching
- Efficient GSAP animations (GPU accelerated)
- Optimized re-renders with React refs
- Smooth 60fps animations

## 📱 Responsive

- Mobile-friendly breakpoints
- Flexible grid layouts
- Touch-optimized controls
- Readable on all screen sizes

Enjoy the new look! 🎉
