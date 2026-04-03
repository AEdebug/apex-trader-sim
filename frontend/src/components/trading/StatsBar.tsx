import { motion } from "framer-motion";
import { BarChart3, Clock, DollarSign, Flame } from "lucide-react";

const stats = [
  { icon: DollarSign, label: "24h Volume", value: "$2.84B", change: "+12.4%" },
  { icon: BarChart3, label: "Open Interest", value: "$892M", change: "+3.2%" },
  { icon: Flame, label: "Liquidations", value: "$45.2M", change: "-8.1%" },
  { icon: Clock, label: "Funding Rate", value: "0.0123%", change: "" },
];

const StatsBar = () => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6 }}
    className="grid grid-cols-4 gap-3 mb-4"
  >
    {stats.map((stat, i) => (
      <motion.div
        key={stat.label}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: i * 0.1 }}
        className="glass-card p-4 flex items-center gap-3 group hover:border-primary/20 transition-all cursor-default"
      >
        <div className="w-9 h-9 rounded-lg bg-primary/5 flex items-center justify-center group-hover:bg-primary/10 transition-colors">
          <stat.icon className="w-4 h-4 text-primary" />
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
          <div className="flex items-baseline gap-2">
            <p className="text-sm font-bold font-mono text-foreground">{stat.value}</p>
            {stat.change && (
              <span className={`text-[10px] font-mono ${stat.change.startsWith("+") ? "text-success" : "text-destructive"}`}>
                {stat.change}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    ))}
  </motion.div>
);

export default StatsBar;
