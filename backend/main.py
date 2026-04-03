from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from datetime import timedelta
from typing import List

import models, schemas, database, auth

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Mini Robinhood API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = schemas.TokenData(email=email)
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.email == token_data.email).first()
    if user is None:
        raise credentials_exception
    return user

# ─── Auth ────────────────────────────────────────────────────────────────────

@app.post("/register", response_model=schemas.UserResponse)
def register_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    new_user = models.User(email=user.email, password_hash=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/login", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

# ─── Portfolio ───────────────────────────────────────────────────────────────

@app.get("/portfolio")
def get_portfolio(current_user: models.User = Depends(get_current_user), db: Session = Depends(database.get_db)):
    positions = db.query(models.Position).filter(models.Position.user_id == current_user.id).all()
    
    portfolio_value = current_user.cash_balance
    holdings = []
    
    from crypto_service import get_crypto_price
    from stock_service import get_stock_price
    
    for p in positions:
        try:
            if p.asset_type == "CRYPTO":
                current_price = get_crypto_price(p.symbol)
            else:
                current_price = get_stock_price(p.symbol)
        except Exception:
            current_price = p.average_buy_price  # Fallback

        value = current_price * p.quantity
        pnl = (current_price - p.average_buy_price) * p.quantity
        pnl_pct = ((current_price / p.average_buy_price) - 1) * 100 if p.average_buy_price > 0 else 0
        portfolio_value += value
        holdings.append({
            "symbol": p.symbol,
            "asset_type": p.asset_type,
            "quantity": p.quantity,
            "average_buy_price": p.average_buy_price,
            "current_price": current_price,
            "value": value,
            "pnl": pnl,
            "pnl_pct": pnl_pct,
        })

    total_invested = sum(h["quantity"] * h["average_buy_price"] for h in holdings)

    return {
        "cash_balance": current_user.cash_balance,
        "portfolio_value": portfolio_value,
        "total_invested": total_invested,
        "holdings": holdings,
    }

# ─── Trading ─────────────────────────────────────────────────────────────────

@app.post("/trade")
def execute_trade(trade: schemas.TradeRequest, current_user: models.User = Depends(get_current_user), db: Session = Depends(database.get_db)):
    from crypto_service import get_crypto_price
    from stock_service import get_stock_price

    try:
        if trade.asset_type == "CRYPTO":
            price = get_crypto_price(trade.symbol)
        else:
            price = get_stock_price(trade.symbol)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch market price: {e}")
        
    total_cost = price * trade.quantity
    
    if trade.type == "BUY":
        if current_user.cash_balance < total_cost:
            raise HTTPException(status_code=400, detail="Insufficient funds")
        current_user.cash_balance -= total_cost
        
        position = db.query(models.Position).filter(
            models.Position.user_id == current_user.id,
            models.Position.symbol == trade.symbol
        ).first()
        
        if position:
            total_value = (position.quantity * position.average_buy_price) + total_cost
            position.quantity += trade.quantity
            position.average_buy_price = total_value / position.quantity
        else:
            position = models.Position(
                user_id=current_user.id,
                symbol=trade.symbol,
                asset_type=trade.asset_type,
                quantity=trade.quantity,
                average_buy_price=price
            )
            db.add(position)
            
    elif trade.type == "SELL":
        position = db.query(models.Position).filter(
            models.Position.user_id == current_user.id,
            models.Position.symbol == trade.symbol
        ).first()
        
        if not position or position.quantity < trade.quantity:
            raise HTTPException(status_code=400, detail="Insufficient quantity to sell")
            
        position.quantity -= trade.quantity
        current_user.cash_balance += total_cost
        
        if position.quantity == 0:
            db.delete(position)
    else:
        raise HTTPException(status_code=400, detail="Invalid trade type")
        
    transaction = models.Transaction(
        user_id=current_user.id,
        symbol=trade.symbol,
        asset_type=trade.asset_type,
        type=trade.type,
        quantity=trade.quantity,
        execution_price=price,
        total_value=total_cost,
    )
    db.add(transaction)
    db.commit()
    
    return {
        "status": "success",
        "execution_price": price,
        "total_value": total_cost,
        "message": f"Successfully executed {trade.type} of {trade.quantity} {trade.symbol} at ${price:.2f}",
    }

# ─── Transaction History ─────────────────────────────────────────────────────

@app.get("/transactions", response_model=List[schemas.TransactionResponse])
def get_transactions(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db),
):
    txns = (
        db.query(models.Transaction)
        .filter(models.Transaction.user_id == current_user.id)
        .order_by(models.Transaction.timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return txns

# ─── Watchlist ────────────────────────────────────────────────────────────────

@app.get("/watchlist", response_model=List[schemas.WatchlistItemResponse])
def get_watchlist(current_user: models.User = Depends(get_current_user), db: Session = Depends(database.get_db)):
    items = (
        db.query(models.WatchlistItem)
        .filter(models.WatchlistItem.user_id == current_user.id)
        .order_by(models.WatchlistItem.added_at.desc())
        .all()
    )
    return items

@app.post("/watchlist", response_model=schemas.WatchlistItemResponse)
def add_to_watchlist(item: schemas.WatchlistAdd, current_user: models.User = Depends(get_current_user), db: Session = Depends(database.get_db)):
    existing = (
        db.query(models.WatchlistItem)
        .filter(
            models.WatchlistItem.user_id == current_user.id,
            models.WatchlistItem.symbol == item.symbol.upper(),
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Symbol already in watchlist")

    new_item = models.WatchlistItem(
        user_id=current_user.id,
        symbol=item.symbol.upper(),
        asset_type=item.asset_type,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item

@app.delete("/watchlist/{symbol}")
def remove_from_watchlist(symbol: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(database.get_db)):
    item = (
        db.query(models.WatchlistItem)
        .filter(
            models.WatchlistItem.user_id == current_user.id,
            models.WatchlistItem.symbol == symbol.upper(),
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Symbol not in watchlist")
    db.delete(item)
    db.commit()
    return {"status": "removed", "symbol": symbol.upper()}

# ─── Market Data ──────────────────────────────────────────────────────────────

@app.get("/market/history/{symbol}")
def get_market_history(
    symbol: str,
    asset_type: str = Query("STOCK"),
    period: str = Query("1mo"),  # 1d, 5d, 1mo, 3mo, 1y
):
    """Return historical price data for charting."""
    if asset_type == "CRYPTO":
        return _get_crypto_history(symbol, period)
    else:
        return _get_stock_history(symbol, period)


def _get_stock_history(symbol: str, period: str):
    import yfinance as yf

    period_map = {"1d": "1d", "5d": "5d", "1mo": "1mo", "3mo": "3mo", "1y": "1y"}
    interval_map = {"1d": "5m", "5d": "15m", "1mo": "1d", "3mo": "1d", "1y": "1wk"}
    yf_period = period_map.get(period, "1mo")
    yf_interval = interval_map.get(period, "1d")

    try:
        ticker = yf.Ticker(symbol.upper())
        data = ticker.history(period=yf_period, interval=yf_interval)
        if data.empty:
            raise HTTPException(status_code=404, detail="No data found")

        points = []
        for ts, row in data.iterrows():
            points.append({
                "time": int(ts.timestamp()),
                "open": round(float(row["Open"]), 4),
                "high": round(float(row["High"]), 4),
                "low": round(float(row["Low"]), 4),
                "close": round(float(row["Close"]), 4),
                "value": round(float(row["Close"]), 4),
            })
        return {"symbol": symbol.upper(), "period": period, "data": points}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch history: {e}")


def _get_crypto_history(symbol: str, period: str):
    import requests

    normalized = symbol.replace("-", "").replace("USD", "USDT").upper()
    if not normalized.endswith("USDT") and not normalized.endswith("BTC"):
        normalized += "USDT"

    interval_map = {"1d": "5m", "5d": "15m", "1mo": "1d", "3mo": "1d", "1y": "1w"}
    limit_map = {"1d": 288, "5d": 480, "1mo": 30, "3mo": 90, "1y": 52}
    interval = interval_map.get(period, "1d")
    limit = limit_map.get(period, 30)

    try:
        url = f"https://api.binance.com/api/v3/klines?symbol={normalized}&interval={interval}&limit={limit}"
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        klines = response.json()

        points = []
        for k in klines:
            points.append({
                "time": int(k[0] / 1000),
                "open": float(k[1]),
                "high": float(k[2]),
                "low": float(k[3]),
                "close": float(k[4]),
                "value": float(k[4]),
            })
        return {"symbol": symbol.upper(), "period": period, "data": points}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch crypto history: {e}")

# ─── Market Price (single) ────────────────────────────────────────────────────

@app.get("/market/price/{symbol}")
def get_market_price(symbol: str, asset_type: str = Query("STOCK")):
    """Get current price for a single symbol — used by watchlist."""
    from crypto_service import get_crypto_price
    from stock_service import get_stock_price

    try:
        if asset_type == "CRYPTO":
            price = get_crypto_price(symbol)
        else:
            price = get_stock_price(symbol)
        return {"symbol": symbol.upper(), "price": price}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
