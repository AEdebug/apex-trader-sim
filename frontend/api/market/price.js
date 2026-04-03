// Vercel Serverless Function — Yahoo Finance Price Proxy
// Endpoint: GET /api/market/price?symbol=AAPL&asset_type=STOCK

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { symbol, asset_type = 'STOCK' } = req.query;
  if (!symbol) {
    return res.status(400).json({ error: 'symbol is required' });
  }

  // For crypto, convert symbol format
  let ySymbol = symbol.toUpperCase();
  if (asset_type === 'CRYPTO') {
    if (ySymbol.endsWith('USDT')) {
      ySymbol = ySymbol.replace('USDT', '-USD');
    } else if (!ySymbol.includes('-')) {
      ySymbol = ySymbol + '-USD';
    }
  }

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ySymbol}?interval=1d&range=1d`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch price' });
    }

    const raw = await response.json();
    const meta = raw?.chart?.result?.[0]?.meta;

    if (!meta) {
      return res.status(404).json({ error: 'No data found for symbol' });
    }

    return res.status(200).json({
      symbol: ySymbol,
      price: meta.regularMarketPrice,
      previousClose: meta.previousClose || meta.chartPreviousClose,
      name: meta.shortName || meta.longName || ySymbol,
      currency: meta.currency || 'USD',
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error', detail: err.message });
  }
}
