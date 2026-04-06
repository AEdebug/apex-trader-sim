# ApexTrader: Mini Robinhood Sim

![ApexTrader](https://img.shields.io/badge/Status-Beta-blue)
![License](https://img.shields.io/badge/License-MIT-green)

ApexTrader is a professional-grade "paper trading" platform built to simulate real-time market trading and portfolio management. Experience a highly polished, responsive interface combined with a robust backend architecture dealing in simulated executions and real-time market data representation.

## ✨ Features

- **Real-Time Market Data:** Live price updates and interactive chart timeframes for precise technical analysis.
- **Paper Trading:** Execute simulated buy and sell orders with instant portfolio updates.
- **High-Performance UI:** Built with React, Vite, Shadcn UI, and Framer Motion for premium aesthetics and micro-animations.
- **Robust Backend:** Powered by Python/FastAPI with SQLite, providing fast execution for auth, trades, and market snapshots.
- **Secure Authentication:** Complete user login gateway and secure sessions.

## 🛠️ Technology Stack

**Frontend:**
- React 18
- Vite
- Tailwind CSS
- Shadcn UI
- Framer Motion & Recharts (Lucide Icons)

**Backend:**
- Python 3
- FastAPI
- SQLite
- SQLAlchemy (ORM)

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- Python (v3.10 or higher)

### 1. Clone the repository
```bash
git clone https://github.com/AEdebug/apex-trader-sim.git
cd apex-trader-sim
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows use `venv\Scripts\activate`
pip install -r requirements.txt
uvicorn main:app --reload
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 4. Open Application
Navigate to `http://localhost:5173` in your browser.

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!

## 📜 License
This project is [MIT](https://choosealicense.com/licenses/mit/) licensed.
