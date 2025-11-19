# Trading Bot - Full Stack Application

A real-time trading bot built with Node.js and React that streams market data, analyzes trading signals using technical indicators, and provides a live dashboard for monitoring.

## Tech Stack

### Backend

- **Fastify** - Fast and low overhead web framework
- **Socket.io** - Real-time bidirectional event-based communication
- **PostgreSQL** - Relational database for trade history
- **Worker Threads** - For parallel strategy execution
- **WebSocket** - Live market data streaming from exchanges

### Frontend

- **React** (Vite) - Modern frontend framework
- **Socket.io Client** - Real-time updates
- **Recharts** - Interactive charts for price visualization
- **Axios** - HTTP client for REST API calls

## Project Structure

```
/trading-bot
├── backend/          # Node.js Fastify server
│   ├── server.js     # Main server entry point
│   ├── workers/      # Strategy worker threads
│   ├── services/     # WebSocket clients, DB connections
│   └── routes/       # API endpoints
├── frontend/         # React application
│   └── src/
│       ├── components/  # UI components
│       └── services/    # API & Socket.io clients
└── README.md
```

## Features

- ✅ Real-time market data streaming (Binance/Kraken)
- ✅ Trading signal analysis (RSI, Moving Averages)
- ✅ Live dashboard with charts and controls
- ✅ Trade history and logging
- ✅ Bot start/stop controls
- 🔜 Authentication & user management (planned)

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Docker & Docker Compose installed
- Exchange API keys (Binance/Kraken)

### Backend Setup

```bash
cd backend
npm install
docker-compose up -d  # Start PostgreSQL
cp .env.example .env  # Configure environment variables
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

See `backend/.env.example` for required configuration:

- Database connection string
- Exchange API keys
- Server ports

## License

MIT
