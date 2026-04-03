// ─── Phantom API Layer ──────────────────────────────────────────────────────
// Market data → Vercel serverless functions (/api/market/*)
// Portfolio/trades/watchlist → localStorage store (imported by components directly)

const api = {
  // ─── Market Data (Serverless Functions) ────────────────────────────────

  async getMarketHistory(symbol, asset_type = 'STOCK', period = '1mo') {
    const params = new URLSearchParams({ symbol: symbol.toUpperCase(), asset_type, period });
    const res = await fetch(`/api/market/history?${params}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to fetch market data');
    }
    return res.json();
  },

  async getMarketPrice(symbol, asset_type = 'STOCK') {
    const params = new URLSearchParams({ symbol: symbol.toUpperCase(), asset_type });
    const res = await fetch(`/api/market/price?${params}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to fetch price');
    }
    return res.json();
  },
};

export default api;
