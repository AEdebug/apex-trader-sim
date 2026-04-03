import { motion } from "framer-motion";

const tickers = [
  { symbol: "BTC", price: "43,521.80", change: "+2.34%", positive: true },
  { symbol: "ETH", price: "2,281.45", change: "+1.87%", positive: true },
  { symbol: "SOL", price: "115.82", change: "-0.94%", positive: false },
  { symbol: "AVAX", price: "38.45", change: "+4.12%", positive: true },
  { symbol: "DOT", price: "7.82", change: "-1.23%", positive: false },
  { symbol: "LINK", price: "15.67", change: "+3.56%", positive: true },
  { symbol: "MATIC", price: "0.89", change: "+0.45%", positive: true },
  { symbol: "ARB", price: "1.34", change: "-2.10%", positive: false },
];

const MarketTicker = () => (
  <div className="w-full overflow-hidden border-b border-border/30 bg-card/30 backdrop-blur-sm">
    <motion.div
      animate={{ x: [0, -1200] }}
      transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
      className="flex items-center gap-8 py-2.5 px-4 whitespace-nowrap"
    >
      {[...tickers, ...tickers].map((t, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs font-semibold text-foreground">{t.symbol}</span>
          <span className="text-xs font-mono text-foreground/80">${t.price}</span>
          <span className={`text-[11px] font-mono ${t.positive ? "text-success" : "text-destructive"}`}>
            {t.change}
          </span>
        </div>
      ))}
    </motion.div>
  </div>
);

export default MarketTicker;
