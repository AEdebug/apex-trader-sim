import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Wallet, ArrowUpRight } from "lucide-react";
import store from "@/store";
import api from "@/api";

function formatMoney(n) {
  return "$" + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatCryptoAmount(n) {
  if (n % 1 === 0) return n.toLocaleString();
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 });
}

const PortfolioWidget = () => {
  const [portfolio, setPortfolio] = useState({ cash_balance: 100000, holdings: [], portfolio_value: 100000, total_invested: 0 });
  const [livePrices, setLivePrices] = useState({});

  useEffect(() => {
    store.initialize();
    
    const fetchPrices = async () => {
      const currentHoldings = store.getHoldings();
      const prices = { ...livePrices };
      for (const h of currentHoldings) {
        try {
          const res = await api.getMarketPrice(h.symbol, h.asset_type);
          prices[h.symbol] = res.price;
        } catch (err) {
          console.error("Failed to fetch price for", h.symbol);
        }
      }
      setLivePrices(prices);
      setPortfolio(store.getPortfolio(prices));
    };

    fetchPrices();
    const interval = setInterval(fetchPrices, 10000);
    
    // Also add event listener for cross-component updates if we emit custom events, 
    // or just rely on fast polling so when someone buys, it updates in 10s.
    // For absolute fast UI, listening to 'storage' or window events is good.
    const handleUpdate = () => {
      setPortfolio(store.getPortfolio(livePrices));
    };
    window.addEventListener("portfolio-updated", handleUpdate);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("portfolio-updated", handleUpdate);
    };
  }, []); // Only run once on mount, state updates inside interval

  const totalValue = portfolio.portfolio_value;
  const totalInvested = portfolio.total_invested;
  const totalPnl = totalValue - store.getBalance() - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
  const isPositivePnl = totalPnl >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="glass-card p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <h3 className="font-semibold text-foreground text-sm">Portfolio</h3>
        </div>
        <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
      </div>

      <div className="mb-5">
        <p className="text-2xl font-bold font-mono text-foreground">{formatMoney(totalValue)}</p>
        <p className={`text-xs font-mono mt-1 ${isPositivePnl ? "text-success" : "text-destructive"}`}>
          {isPositivePnl ? "+" : "-"}{formatMoney(totalPnl)} ({isPositivePnl ? "+" : ""}{totalPnlPct.toFixed(2)}%)
        </p>
      </div>

      <div className="space-y-3">
        {portfolio.holdings.map((asset, i) => (
          <motion.div
            key={asset.symbol}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + i * 0.1 }}
            className="flex items-center justify-between group cursor-pointer p-2 -mx-2 rounded-lg hover:bg-secondary/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-primary/20 text-primary">
                {asset.symbol.slice(0, 2)}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{asset.symbol}</p>
                <p className="text-xs text-muted-foreground">{formatCryptoAmount(asset.quantity)}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-mono text-foreground">{formatMoney(asset.value)}</p>
              <p className={`text-xs font-mono ${asset.pnl >= 0 ? "text-success" : "text-destructive"}`}>
                {asset.pnl >= 0 ? "+" : ""}{asset.pnl_pct.toFixed(2)}%
              </p>
            </div>
          </motion.div>
        ))}
        {portfolio.holdings.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">No holdings yet.</p>
        )}
      </div>
    </motion.div>
  );
};

export default PortfolioWidget;
