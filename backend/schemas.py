from pydantic import BaseModel, EmailStr, ConfigDict
from typing import List, Optional
import datetime

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    cash_balance: float
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class TradeRequest(BaseModel):
    symbol: str
    asset_type: str
    type: str
    quantity: float

class TransactionResponse(BaseModel):
    id: int
    symbol: str
    asset_type: str
    type: str
    quantity: float
    execution_price: float
    total_value: float
    timestamp: datetime.datetime
    model_config = ConfigDict(from_attributes=True)

class WatchlistAdd(BaseModel):
    symbol: str
    asset_type: str

class WatchlistItemResponse(BaseModel):
    id: int
    symbol: str
    asset_type: str
    added_at: datetime.datetime
    model_config = ConfigDict(from_attributes=True)
