import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import store from "@/store";

const RecentTrades = () => {
  const [trades, setTrades] = useState([]);

  useEffect(() => {
    store.initialize();
    setTrades(store.getTransactions(20)); // get last 20

    const handleUpdate = () => {
      setTrades(store.getTransactions(20));
    };

    window.addEventListener("portfolio-updated", handleUpdate);
    return () => window.removeEventListener("portfolio-updated", handleUpdate);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="glass-card p-6 flex flex-col h-full"
    >
      <div className="flex items-center gap-2 mb-4 shrink-0">
        <Activity className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-foreground text-sm">Recent Trades</h3>
        <div className="ml-auto w-2 h-2 rounded-full bg-success animate-pulse" />
      </div>

      <div className="grid grid-cols-4 text-[10px] text-muted-foreground font-mono mb-2 px-1 shrink-0">
        <span>Asset</span>
        <span className="text-right">Price</span>
        <span className="text-right">Amount</span>
        <span className="text-right">Time</span>
      </div>

      <div className="space-y-[2px] overflow-y-auto flex-1 pr-1 custom-scrollbar">
        {trades.map((trade, i) => {
          const date = new Date(trade.timestamp || Date.now());
          const timeString = isNaN(date.getTime()) 
            ? "--:--:--" 
            : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          const isBuy = trade.type === "BUY";
          
          return (
            <motion.div
              key={trade.id || i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i < 15 ? 0.6 + i * 0.05 : 0 }}
              className="grid grid-cols-4 text-[11px] font-mono py-[3px] px-1 rounded-sm hover:bg-secondary/30 transition-colors"
            >
              <span className="text-foreground/70">{trade.symbol || "UNK"}</span>
              <span className={`text-right ${isBuy ? "text-success" : "text-destructive"}`}>
                {(trade.execution_price || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-right text-foreground/70">
                {((trade.quantity || 0) % 1 === 0 ? (trade.quantity || 0) : Number((trade.quantity || 0).toFixed(4))).toLocaleString()}
              </span>
              <span className="text-right text-muted-foreground">{timeString}</span>
            </motion.div>
          );
        })}
        {trades.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">No recent trades.</p>
        )}
      </div>
    </motion.div>
  );
};

export default RecentTrades;
