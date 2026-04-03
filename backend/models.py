from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    cash_balance = Column(Float, default=100000.0)

    positions = relationship("Position", back_populates="owner")
    transactions = relationship("Transaction", back_populates="owner")
    watchlist = relationship("WatchlistItem", back_populates="owner")

class Position(Base):
    __tablename__ = "positions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    symbol = Column(String, index=True)
    asset_type = Column(String)  # "CRYPTO" or "STOCK"
    quantity = Column(Float, default=0.0)
    average_buy_price = Column(Float, default=0.0)

    owner = relationship("User", back_populates="positions")

class Transaction(Base):
    __tablename__ = "transactions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    symbol = Column(String)
    asset_type = Column(String, default="STOCK")
    type = Column(String)  # "BUY" or "SELL"
    quantity = Column(Float)
    execution_price = Column(Float)
    total_value = Column(Float, default=0.0)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    owner = relationship("User", back_populates="transactions")

class WatchlistItem(Base):
    __tablename__ = "watchlist"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    symbol = Column(String, index=True)
    asset_type = Column(String, default="STOCK")
    added_at = Column(DateTime, default=datetime.datetime.utcnow)

    owner = relationship("User", back_populates="watchlist")
