import yfinance as yf

def get_stock_price(symbol: str) -> float:
    """
    Fetch the current or last closing price of a stock using yfinance.
    """
    try:
        ticker = yf.Ticker(symbol.upper())
        # To make it fast, we fetch the latest 1-day history
        data = ticker.history(period="1d")
        if data.empty:
            raise ValueError("No data found for symbol")
        return float(data['Close'].iloc[-1])
    except Exception as e:
        raise ValueError(f"Could not fetch stock price for {symbol}: {e}")
