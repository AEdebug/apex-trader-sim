import { motion } from "framer-motion";
import { BookOpen } from "lucide-react";

const asks = [
  { price: 43580, amount: 2.451, total: 106816.58 },
  { price: 43565, amount: 1.832, total: 79810.68 },
  { price: 43550, amount: 3.120, total: 135876.00 },
  { price: 43535, amount: 0.945, total: 41140.58 },
  { price: 43520, amount: 1.567, total: 68155.84 },
  { price: 43510, amount: 2.890, total: 125743.90 },
];

const bids = [
  { price: 43490, amount: 1.234, total: 53666.46 },
  { price: 43475, amount: 2.678, total: 116385.05 },
  { price: 43460, amount: 0.891, total: 38722.86 },
  { price: 43445, amount: 3.456, total: 150145.92 },
  { price: 43430, amount: 1.789, total: 77696.27 },
  { price: 43415, amount: 2.123, total: 92168.25 },
];

const maxTotal = Math.max(...[...asks, ...bids].map((o) => o.total));

const OrderBook = () => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.3 }}
    className="glass-card p-6"
  >
    <div className="flex items-center gap-2 mb-4">
      <BookOpen className="w-4 h-4 text-primary" />
      <h3 className="font-semibold text-foreground text-sm">Order Book</h3>
    </div>

    <div className="grid grid-cols-3 text-[10px] text-muted-foreground font-mono mb-2 px-1">
      <span>Price</span>
      <span className="text-right">Amount</span>
      <span className="text-right">Total</span>
    </div>

    <div className="space-y-[2px] mb-3">
      {asks.reverse().map((ask, i) => (
        <div key={i} className="relative grid grid-cols-3 text-[11px] font-mono py-[3px] px-1 rounded-sm">
          <div className="absolute inset-0 rounded-sm bg-destructive/10" style={{ width: `${(ask.total / maxTotal) * 100}%`, right: 0, left: "auto" }} />
          <span className="relative text-destructive">{ask.price.toLocaleString()}</span>
          <span className="relative text-right text-foreground/70">{ask.amount.toFixed(3)}</span>
          <span className="relative text-right text-foreground/50">{(ask.total / 1000).toFixed(1)}k</span>
        </div>
      ))}
    </div>

    <div className="text-center py-2 border-y border-border/50 mb-3">
      <span className="text-lg font-bold font-mono text-primary text-glow-primary">43,500.00</span>
    </div>

    <div className="space-y-[2px]">
      {bids.map((bid, i) => (
        <div key={i} className="relative grid grid-cols-3 text-[11px] font-mono py-[3px] px-1 rounded-sm">
          <div className="absolute inset-0 rounded-sm bg-success/10" style={{ width: `${(bid.total / maxTotal) * 100}%`, right: 0, left: "auto" }} />
          <span className="relative text-success">{bid.price.toLocaleString()}</span>
          <span className="relative text-right text-foreground/70">{bid.amount.toFixed(3)}</span>
          <span className="relative text-right text-foreground/50">{(bid.total / 1000).toFixed(1)}k</span>
        </div>
      ))}
    </div>
  </motion.div>
);

export default OrderBook;
