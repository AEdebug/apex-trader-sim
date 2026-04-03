import requests

def get_crypto_price(symbol: str) -> float:
    """
    Fetch the current price of a cryptocurrency from Binance.
    Symbol format expected by Binance: BTCUSDT, ETHUSDT etc.
    If the requested symbol is like 'BTC-USD', it automatically maps it.
    """
    normalized = symbol.replace("-", "").replace("USD", "USDT").upper()
    if not normalized.endswith("USDT") and not normalized.endswith("BTC"):
         normalized += "USDT" 

    try:
        url = f"https://api.binance.com/api/v3/ticker/price?symbol={normalized}"
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        return float(data["price"])
    except Exception as e:
        raise ValueError(f"Could not fetch crypto price for {symbol}: {e}")
