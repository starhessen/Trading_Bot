# API Integration Guide

## Multi-Market Support

Der Trading Bot unterstützt jetzt mehrere Datenquellen:

### 🪙 Cryptocurrencies (Binance)

- **API**: Binance WebSocket Stream
- **Latenz**: Echtzeit (<100ms)
- **Verfügbare Paare**: BTC, ETH, BNB, ADA, SOL, XRP, DOGE, DOT, MATIC, AVAX, LINK, UNI, LTC, ATOM
- **Kosten**: Kostenlos
- **API Key**: ❌ Nicht erforderlich
- **Rate Limits**: Keine für öffentliche WebSocket-Streams

### 📈 Stocks & Indices (Yahoo Finance)

- **API**: Yahoo Finance v8 API
- **Latenz**: ~15 Sekunden (Polling)
- **Verfügbare Märkte**:
  - DAX (^GDAXI)
  - S&P 500 (^GSPC)
  - NASDAQ (^IXIC)
  - Dow Jones (^DJI)
  - Nikkei 225 (^N225)
  - FTSE 100 (^FTSE)
  - CAC 40 (^FCHI)
  - Alle weltweiten Aktien (AAPL, MSFT, TSLA, etc.)
- **Kosten**: ✅ Komplett kostenlos!
- **API Key**: ❌ Nicht erforderlich!
- **Rate Limits**: ✅ Keine Limits!

## Setup

### Keine Konfiguration erforderlich! 🎉

Yahoo Finance benötigt **keinen API Key** und kann sofort verwendet werden:

1. ✅ Keine Registrierung nötig
2. ✅ Keine .env Konfiguration
3. ✅ Keine Rate Limits
4. ✅ Einfach Server starten und loslegen!

```bash
cd backend
npm run dev
```

## Wie es funktioniert

Der `MarketDataProvider` wählt automatisch die richtige API basierend auf dem Symbol:

```javascript
// Crypto → Binance WebSocket (Echtzeit)
btcusdt → wss://stream.binance.com:9443/ws/btcusdt@trade

// Stocks/Indices → Yahoo Finance (15s Polling)
daxusdt → https://query1.finance.yahoo.com/v8/finance/chart/^GDAXI
```

## Vorteile von Yahoo Finance

✅ **Kein API Key nötig** - Sofort einsatzbereit
✅ **Keine Rate Limits** - Unbegrenzte Requests
✅ **Schneller als Alpha Vantage** - 15s Updates statt 60s
✅ **Mehr Daten** - Weltweite Aktien + Indizes
✅ **Zuverlässig** - Von Yahoo betrieben
✅ **Kostenlos für immer** - Keine Premium-Pläne nötig

## Beispiel-Logs

Der Bot zeigt an, welche API verwendet wird:

```
📡 Using BINANCE for btcusdt
✅ binance connected for btcusdt
```

```
📡 Using YAHOO for daxusdt
✅ yahoo connected for daxusdt
📈 ^GDAXI: $18542.33 (+0.45%) [REGULAR]
```

## Weitere Märkte hinzufügen

Du kannst jeden Yahoo Finance Symbol hinzufügen:

### Aktien

```javascript
// In yahooFinanceAdapter.js oder direkt im Frontend
'AAPL' → Apple
'MSFT' → Microsoft
'TSLA' → Tesla
'GOOGL' → Google
'AMZN' → Amazon
```

### Internationale Indizes

```javascript
'^STOXX50E' → Euro Stoxx 50
'^HSI' → Hang Seng Index
'^BVSP' → Bovespa (Brasilien)
'^GSPTSE' → TSX (Kanada)
```

### Kryptowährungen (wenn auf Yahoo verfügbar)

```javascript
'BTC-USD' → Bitcoin
'ETH-USD' → Ethereum
```

Finde Symbole auf: https://finance.yahoo.com/

## Troubleshooting

### "Symbol not found on Yahoo Finance"

- Überprüfe das Symbol auf finance.yahoo.com
- Indizes brauchen meist ein `^` Präfix (z.B. ^GDAXI)
- US-Aktien ohne Suffix (z.B. AAPL)
- Internationale Aktien mit Börsen-Suffix (z.B. BMW.DE)

### Keine Updates

- Yahoo Finance hat Handelszeiten - außerhalb dieser wird der letzte Schlusskurs angezeigt
- Marktstatus wird im Log angezeigt: [REGULAR], [PRE], [POST], [CLOSED]

### Langsame Updates

- Standard Polling: 15 Sekunden (konfigurierbar in yahooFinanceAdapter.js)
- Für noch schnellere Updates, Intervall reduzieren (Zeile 76)

## Alternative APIs (falls Yahoo Finance nicht verfügbar)

Falls Yahoo Finance in deiner Region blockiert ist:

### Alpha Vantage

- Kostenloser API Key erforderlich
- 25 Requests/Tag (Free Tier)
- Website: https://www.alphavantage.co/

### Twelve Data

- WebSocket Support
- Mehr Requests
- Website: https://twelvedata.com/

### Polygon.io

- Echtzeit-Daten
- WebSocket Support
- Website: https://polygon.io/

Der `alphaVantageAdapter.js` ist bereits im Projekt enthalten, falls du wechseln möchtest.
