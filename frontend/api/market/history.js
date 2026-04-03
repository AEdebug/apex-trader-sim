// Vercel Serverless Function — Yahoo Finance Historical Data Proxy
// Endpoint: GET /api/market/history?symbol=AAPL&period=1mo&asset_type=STOCK

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { symbol, period = '1mo', asset_type = 'STOCK' } = req.query;
  if (!symbol) {
    return res.status(400).json({ error: 'symbol is required' });
  }

  // Map period to Yahoo Finance interval
  const intervalMap = {
    '1d': '5m',
    '5d': '15m',
    '1mo': '1d',
    '3mo': '1d',
    '1y': '1wk',
  };

  const interval = intervalMap[period] || '1d';

  // For crypto, convert symbol format (BTC → BTC-USD)
  let ySymbol = symbol.toUpperCase();
  if (asset_type === 'CRYPTO') {
    if (ySymbol.endsWith('USDT')) {
      ySymbol = ySymbol.replace('USDT', '-USD');
    } else if (!ySymbol.includes('-')) {
      ySymbol = ySymbol + '-USD';
    }
  }

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ySymbol}?interval=${interval}&range=${period}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch market data' });
    }

    const raw = await response.json();
    const result = raw?.chart?.result?.[0];

    if (!result) {
      return res.status(404).json({ error: 'No data found for symbol' });
    }

    const timestamps = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];

    const data = timestamps
      .map((t, i) => ({
        time: t,
        value: closes[i],
      }))
      .filter((d) => d.value != null);

    return res.status(200).json({
      symbol: ySymbol,
      period,
      data,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error', detail: err.message });
  }
}
