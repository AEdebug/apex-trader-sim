// ─── Phantom Store ─────────────────────────────────────────────────────────
// All portfolio, transaction, and watchlist state persisted in localStorage.
// No backend required — pure client-side demo trading engine.

const KEYS = {
  STARTED: 'phantom_started',
  BALANCE: 'phantom_balance',
  HOLDINGS: 'phantom_holdings',
  TRANSACTIONS: 'phantom_transactions',
  WATCHLIST: 'phantom_watchlist',
};

const INITIAL_BALANCE = 100000;

// ─── Helpers ────────────────────────────────────────────────────────────────

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Store ──────────────────────────────────────────────────────────────────

const store = {
  // ── Session ─────────────────────────────────────────────────────────────

  hasStarted() {
    return localStorage.getItem(KEYS.STARTED) === 'true';
  },

  initialize() {
    if (!this.hasStarted()) {
      write(KEYS.BALANCE, INITIAL_BALANCE);
      write(KEYS.HOLDINGS, []);
      write(KEYS.TRANSACTIONS, []);
      write(KEYS.WATCHLIST, [
        { symbol: 'AAPL', asset_type: 'STOCK' },
        { symbol: 'TSLA', asset_type: 'STOCK' },
        { symbol: 'MSFT', asset_type: 'STOCK' },
      ]);
      localStorage.setItem(KEYS.STARTED, 'true');
    }
  },

  reset() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    this.initialize();
  },

  // ── Balance ─────────────────────────────────────────────────────────────

  getBalance() {
    return read(KEYS.BALANCE, INITIAL_BALANCE);
  },

  setBalance(bal) {
    write(KEYS.BALANCE, bal);
  },

  // ── Holdings ────────────────────────────────────────────────────────────
  // Each holding: { symbol, asset_type, quantity, average_buy_price }

  getHoldings() {
    return read(KEYS.HOLDINGS, []);
  },

  setHoldings(h) {
    write(KEYS.HOLDINGS, h);
  },

  // ── Trade Execution ─────────────────────────────────────────────────────

  executeTrade(symbol, asset_type, side, quantity, price) {
    const bal = this.getBalance();
    const holdings = this.getHoldings();
    const total = price * quantity;

    if (side === 'BUY') {
      if (total > bal) {
        throw new Error(`Insufficient funds. Need ${formatMoney(total)}, have ${formatMoney(bal)}.`);
      }

      // Update balance
      this.setBalance(bal - total);

      // Update holdings
      const idx = holdings.findIndex((h) => h.symbol === symbol);
      if (idx >= 0) {
        const existing = holdings[idx];
        const newQty = existing.quantity + quantity;
        const newAvg = (existing.average_buy_price * existing.quantity + price * quantity) / newQty;
        holdings[idx] = { ...existing, quantity: newQty, average_buy_price: newAvg };
      } else {
        holdings.push({ symbol, asset_type, quantity, average_buy_price: price });
      }
      this.setHoldings(holdings);
    } else {
      // SELL
      const idx = holdings.findIndex((h) => h.symbol === symbol);
      if (idx < 0) {
        throw new Error(`You don't own any ${symbol}.`);
      }
      const existing = holdings[idx];
      if (quantity > existing.quantity) {
        throw new Error(`You only have ${existing.quantity} shares of ${symbol}.`);
      }

      // Update balance
      this.setBalance(bal + total);

      // Update holdings
      const newQty = existing.quantity - quantity;
      if (newQty <= 0.0001) {
        holdings.splice(idx, 1);
      } else {
        holdings[idx] = { ...existing, quantity: newQty };
      }
      this.setHoldings(holdings);
    }

    // Record transaction
    const tx = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      symbol,
      asset_type,
      type: side,
      quantity,
      execution_price: price,
      total_value: total,
      timestamp: new Date().toISOString(),
    };
    const txs = this.getTransactions();
    txs.unshift(tx); // newest first
    write(KEYS.TRANSACTIONS, txs);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("portfolio-updated"));
    }

    return { message: 'Order executed successfully!', transaction: tx };
  },

  // ── Portfolio View ──────────────────────────────────────────────────────
  // Returns { cash_balance, holdings, portfolio_value, total_invested }
  // holdings enriched with: current_price, value, pnl, pnl_pct
  // Caller must supply live prices map: { symbol: price }

  getPortfolio(livePrices = {}) {
    const balance = this.getBalance();
    const holdings = this.getHoldings().map((h) => {
      const currentPrice = livePrices[h.symbol] || h.average_buy_price;
      const value = currentPrice * h.quantity;
      const cost = h.average_buy_price * h.quantity;
      const pnl = value - cost;
      const pnl_pct = cost > 0 ? (pnl / cost) * 100 : 0;
      return { ...h, current_price: currentPrice, value, pnl, pnl_pct };
    });

    const totalInvested = holdings.reduce((s, h) => s + h.average_buy_price * h.quantity, 0);
    const totalValue = holdings.reduce((s, h) => s + h.value, 0);

    return {
      cash_balance: balance,
      holdings,
      portfolio_value: balance + totalValue,
      total_invested: totalInvested,
    };
  },

  // ── Transactions ────────────────────────────────────────────────────────

  getTransactions(limit = 50, offset = 0) {
    const all = read(KEYS.TRANSACTIONS, []);
    return all.slice(offset, offset + limit);
  },

  getTransactionCount() {
    return read(KEYS.TRANSACTIONS, []).length;
  },

  // ── Watchlist ───────────────────────────────────────────────────────────

  getWatchlist() {
    return read(KEYS.WATCHLIST, []);
  },

  addToWatchlist(symbol, asset_type) {
    const list = this.getWatchlist();
    if (list.find((i) => i.symbol === symbol)) {
      throw new Error(`${symbol} is already in your watchlist.`);
    }
    list.push({ symbol: symbol.toUpperCase(), asset_type });
    write(KEYS.WATCHLIST, list);
    return list;
  },

  removeFromWatchlist(symbol) {
    const list = this.getWatchlist().filter((i) => i.symbol !== symbol);
    write(KEYS.WATCHLIST, list);
    return list;
  },
};

function formatMoney(n) {
  return '$' + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default store;
