# Trading Bot - Setup & Start Guide

## 🚀 Quick Start

### 1. PostgreSQL mit Docker starten

```bash
cd backend
docker-compose up -d
```

Dies startet PostgreSQL auf Port 5432 und führt automatisch die Datenbank-Schemas aus `init.sql` aus.

### 2. Backend starten

```bash
cd backend
npm run dev
```

Der Backend-Server läuft auf `http://localhost:3001`

### 3. Frontend starten

```bash
cd frontend
npm run dev
```

Das React-Frontend läuft auf `http://localhost:5173`

---

## ⚙️ Konfiguration

### Backend Environment Variables

Bearbeite `/backend/.env`:

```env
# Server
PORT=3001

# PostgreSQL (Docker)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=trading_bot
DB_USER=postgres
DB_PASSWORD=postgres

# Exchange API (Binance Websocket)
EXCHANGE_WS_URL=wss://stream.binance.com:9443/ws
TRADING_PAIR=btcusdt

# Bot Config
STRATEGY_INTERVAL=5000  # Analysis interval in ms

# Persistence & Aggregation (neu)
# Toggle writing aggregated price candles to DB (default: true)
PERSIST_PRICES=true
# Candle aggregation interval in milliseconds (default: 5000)
PRICE_CANDLE_INTERVAL_MS=5000

# Scalping Overrides (schnellere Reaktion im Scalping-Modus)
# 1s Candles für schnellere Signale (nur sinnvoll mit Binance WS)
SCALPING_CANDLE_INTERVAL_MS=1000
# Kürzerer Cooldown zwischen Entries
SCALPING_TRADE_COOLDOWN_MS=5000
# Mehr Trades pro Minute zulassen
SCALPING_MAX_TRADES_PER_MINUTE=6
```

**Wichtig:** Für echte Trading-API-Keys (nicht nur WebSocket), füge hinzu:

```env
EXCHANGE_API_KEY=your_binance_api_key
EXCHANGE_API_SECRET=your_binance_api_secret
```

---

## 📊 Features

### Backend

- ✅ **Fastify** REST API Server
- ✅ **Socket.io** für Echtzeit-Updates
- ✅ **WebSocket Client** für Binance Market Data Stream
- ✅ **Worker Threads** für parallele Strategie-Analyse
- ✅ **PostgreSQL** für Trade History & Bot Status (Preis-Candles optional)
- ✅ **Auto-Reconnect** für WebSocket-Verbindungen
- ✅ **Technische Indikatoren:** RSI, SMA, EMA

### Frontend

- ✅ **React (Vite)** für schnelles Development
- ✅ **Recharts** für Live-Price-Charts
- ✅ **Socket.io Client** für Echtzeit-Updates
- ✅ **Bot Control Panel** (Start/Stop Buttons)
- ✅ **Live Chart** mit automatischem Update
- ✅ **Trade Log** mit vollständiger Historie

---

## 🎯 Verwendung

1. **Dashboard öffnen:** `http://localhost:5173`
2. **Bot starten:** Klicke auf "▶️ Start Bot"
3. **Live-Daten beobachten:**
   - Chart zeigt Live-Preis-Updates
   - Trade Log zeigt ausgeführte Signale (BUY/SELL)
4. **Bot stoppen:** Klicke auf "⏹️ Stop Bot"

---

## 📈 Trading-Strategie

Die aktuelle Strategie nutzt:

### RSI (Relative Strength Index)

- **BUY Signal:** RSI < 30 (überverkauft)
- **SELL Signal:** RSI > 70 (überkauft)

### Moving Averages

- **Bullish:** EMA12 > EMA26 + SMA20 > SMA50 + Preis > SMA20
- **Bearish:** EMA12 < EMA26 + SMA20 < SMA50 + Preis < SMA20

Die Strategie analysiert alle 5 Sekunden (konfigurierbar) und generiert BUY/SELL-Signale basierend auf technischen Indikatoren.

---

## 🔧 Troubleshooting

### PostgreSQL Connection Error

```bash
# Prüfe ob Container läuft
docker ps

# Neustart
cd backend
docker-compose restart

# Logs prüfen
docker-compose logs postgres
```

### Backend startet nicht

```bash
# Prüfe ob Port 3001 frei ist
lsof -i :3001

# Installiere Dependencies neu
cd backend
rm -rf node_modules package-lock.json
npm install
```

### Frontend verbindet nicht

- Prüfe ob Backend auf Port 3001 läuft
- Öffne Browser Console für Fehler
- Prüfe Vite Proxy Config in `vite.config.js`

---

## 📦 API Endpoints

### REST API

- `GET /api/health` - Health Check
- `POST /api/bot/start` - Bot starten
- `POST /api/bot/stop` - Bot stoppen
- `GET /api/bot/status` - Bot Status abrufen
- `GET /api/trades/history?limit=100` - Trade History

### Socket.io Events

**Server → Client:**

- `live_price` - Live Preis-Updates
- `new_signal` - Neue Trade-Signale
- `bot_status` - Bot Status Changes
- `bot_error` - Fehler-Meldungen

---

## 🔐 Nächste Schritte (Todo)

- [ ] **Authentication System** (JWT oder OAuth2)
- [ ] **User Management** (Multi-User Support)
- [ ] **Backtesting** (Historische Daten testen)
- [ ] **Paper Trading Mode** (Virtuelles Trading)
- [ ] **Advanced Strategies** (Custom Indicator Builder)
- [ ] **Notifications** (Email/Telegram Alerts)
- [ ] **Portfolio Management** (Multi-Asset Tracking)
- [ ] **Risk Management** (Stop-Loss, Take-Profit)

---

## 📝 Datenbank-Struktur

### Tables

**trades**

- `id` - Primary Key
- `timestamp` - Trade Zeitstempel
- `trade_type` - BUY oder SELL
- `price` - Ausführungspreis
- `amount` - Handelsmenge
- `symbol` - Trading Pair (z.B. BTCUSDT)
- `signal_reason` - Grund für Signal
- `profit_loss` - P&L (optional)

**bot_status**

- `id` - Always 1 (single row)
- `status` - ACTIVE oder STOPPED
- `last_updated` - Letztes Update

**price_history**

- `id` - Primary Key
- `timestamp` - Zeitstempel
- `symbol` - Trading Pair
- `open, high, low, close` - OHLC Daten
- `volume` - Handelsvolumen

---

## 🐳 Docker Commands

```bash
# Start PostgreSQL
docker-compose up -d

# Stop PostgreSQL
docker-compose down

# Stop + Remove volumes (ACHTUNG: Löscht Daten!)
docker-compose down -v

# Logs anzeigen
docker-compose logs -f postgres

# PostgreSQL Shell öffnen
docker exec -it trading_bot_postgres psql -U postgres -d trading_bot
```

---

## 📄 License

MIT
