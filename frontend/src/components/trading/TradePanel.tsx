import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import store from "@/store";
import api from "@/api";
import { toast } from "sonner";

const TradePanel = () => {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"limit" | "market">("market");
  const [amount, setAmount] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [livePrice, setLivePrice] = useState(0);
  const [symbol, setSymbol] = useState(localStorage.getItem("apex_active_asset") || "BTC");
  const [isExecuting, setIsExecuting] = useState(false);

  useEffect(() => {
    const handleAssetChange = () => {
      setSymbol(localStorage.getItem("apex_active_asset") || "BTC");
    };
    window.addEventListener("active-asset-changed", handleAssetChange);
    return () => window.removeEventListener("active-asset-changed", handleAssetChange);
  }, []);

  useEffect(() => {
    store.initialize();
    
    // Poll the current symbol's price
    const fetchPrice = async () => {
      try {
        // BTC usually means CRYPTO
        const assetType = ["BTC", "ETH", "SOL", "DOGE"].includes(symbol.toUpperCase()) ? "CRYPTO" : "STOCK";
        const res = await api.getMarketPrice(symbol, assetType);
        setLivePrice(res.price);
        if (orderType === "market") {
          setPriceInput(res.price.toString());
        }
      } catch (err) {
        console.error("Failed to fetch price");
      }
    };
    
    fetchPrice();
    const interval = setInterval(fetchPrice, 5000);
    return () => clearInterval(interval);
  }, [symbol, orderType]);

  const percentages = [25, 50, 75, 100];

  const handlePercentageChange = (p: number) => {
    const bal = store.getBalance();
    const currentPrice = Number(priceInput) || livePrice;
    if (!currentPrice) return;

    if (side === "buy") {
      const maxToSpend = bal * (p / 100);
      setAmount((maxToSpend / currentPrice).toFixed(6));
    } else {
      const holdings = store.getHoldings();
      const holding = holdings.find((h: any) => h.symbol === symbol.toUpperCase());
      if (holding) {
        setAmount((holding.quantity * (p / 100)).toFixed(6));
      } else {
        toast.error(`You do not own any ${symbol}`);
      }
    }
  };

  const executeTrade = () => {
    const qty = Number(amount);
    const prc = Number(priceInput) || livePrice;
    
    if (qty <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if (prc <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setIsExecuting(true);
    try {
      const assetType = ["BTC", "ETH", "SOL", "DOGE"].includes(symbol.toUpperCase()) ? "CRYPTO" : "STOCK";
      const res = store.executeTrade(symbol.toUpperCase(), assetType, side.toUpperCase(), qty, prc);
      toast.success(res.message);
      setAmount("");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsExecuting(false);
    }
  };

  const total = Number(amount) * (Number(priceInput) || livePrice);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="glass-card p-6"
    >
      <div className="flex rounded-lg bg-secondary/50 p-1 mb-5">
        <button
          onClick={() => setSide("buy")}
          className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all duration-300 ${
            side === "buy"
              ? "bg-success text-success-foreground shadow-lg"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => setSide("sell")}
          className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all duration-300 ${
            side === "sell"
              ? "bg-destructive text-destructive-foreground shadow-lg"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Sell
        </button>
      </div>

      <div className="flex gap-2 mb-5">
        {["market", "limit"].map((type) => (
          <button
            key={type}
            onClick={() => setOrderType(type as "market" | "limit")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
              orderType === type
                ? "bg-primary/10 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs text-muted-foreground mb-1.5 block">Asset</label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => {
                const s = e.target.value.toUpperCase();
                setSymbol(s);
                localStorage.setItem("apex_active_asset", s);
                window.dispatchEvent(new Event("active-asset-changed"));
              }}
              className="w-full bg-secondary/50 border border-border/50 rounded-lg px-4 py-3 font-mono text-sm text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all uppercase"
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-muted-foreground mb-1.5 block">Price (USD)</label>
            <input
              type="number"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              disabled={orderType === "market"}
              className="w-full bg-secondary/50 border border-border/50 rounded-lg px-4 py-3 font-mono text-sm text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-50"
            />
          </div>
        </div>
        
        <div>
          <label className="text-xs text-muted-foreground mb-1.5 block">Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            min="0"
            step="any"
            className="w-full bg-secondary/50 border border-border/50 rounded-lg px-4 py-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>
        <div className="flex gap-2">
          {percentages.map((p) => (
            <button
              key={p}
              onClick={() => handlePercentageChange(p)}
              className="flex-1 py-1.5 rounded-md bg-secondary/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
            >
              {p}%
            </button>
          ))}
        </div>
        <div className="pt-2 border-t border-border/30">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Total</span>
            <span className="font-mono text-foreground">≈ ${(total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={executeTrade}
          disabled={isExecuting || !amount}
          className={`w-full py-3.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
            side === "buy"
              ? "bg-success text-success-foreground shadow-lg shadow-success/20 disabled:opacity-50"
              : "bg-destructive text-destructive-foreground shadow-lg shadow-destructive/20 disabled:opacity-50"
          }`}
        >
          {side === "buy" ? `Buy ${symbol || "..."}` : `Sell ${symbol || "..."}`}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default TradePanel;
