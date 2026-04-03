import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import { useState, useEffect } from "react";
import api from "@/api";

const timeframes = ["1D", "5D", "1M", "3M", "1Y"];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card px-3 py-2 text-xs">
        <p className="font-mono text-foreground">${payload[0].value.toLocaleString()}</p>
        <p className="text-muted-foreground">{payload[0].payload.time}</p>
      </div>
    );
  }
  return null;
};

const PriceChart = () => {
  const [activeTimeframe, setActiveTimeframe] = useState("1M");
  const [data, setData] = useState<any[]>([]);
  const [symbol, setSymbol] = useState(localStorage.getItem("apex_active_asset") || "BTC");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleAssetChange = () => {
      setSymbol(localStorage.getItem("apex_active_asset") || "BTC");
    };
    window.addEventListener("active-asset-changed", handleAssetChange);
    return () => window.removeEventListener("active-asset-changed", handleAssetChange);
  }, []);

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      try {
        const assetType = ["BTC", "ETH", "SOL", "DOGE"].includes(symbol) ? "CRYPTO" : "STOCK";
        // Map UI timeframe to Yahoo Finance period
        const periodMap: Record<string, string> = {
          "1D": "1d",
          "5D": "5d",
          "1M": "1mo",
          "3M": "3mo",
          "1Y": "1y"
        };
        const period = periodMap[activeTimeframe] || "1mo";
        
        const history = await api.getMarketHistory(symbol, assetType, period);
        
        if (history && history.chart && history.chart.result) {
          const result = history.chart.result[0];
          const timestamps = result.timestamp;
          const quotes = result.indicators.quote[0];
          
          if (timestamps && quotes && quotes.close) {
            const formattedData = timestamps.map((ts: number, i: number) => {
              const date = new Date(ts * 1000);
              let timeStr = "";
              if (activeTimeframe === "1D" || activeTimeframe === "5D") {
                timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              } else {
                timeStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
              }
              return {
                time: timeStr,
                price: quotes.close[i] ? Number(quotes.close[i].toFixed(2)) : null
              };
            }).filter((d: any) => d.price !== null);
            
            setData(formattedData);
          }
        }
      } catch (err) {
        console.error("Failed to fetch historical data", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, [symbol, activeTimeframe]);

  const lastPrice = data.length > 0 ? data[data.length - 1].price : 0;
  const firstPrice = data.length > 0 ? data[0].price : 0;
  const change = lastPrice - firstPrice;
  const changePercent = firstPrice > 0 ? (change / firstPrice) * 100 : 0;
  const isPositive = change >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="glass-card p-6 col-span-2 row-span-2 relative"
    >
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-lg font-semibold text-foreground tracking-widest">{symbol} / USD</h2>
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-mono tracking-widest">LIVE</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold font-mono text-foreground">
              ${lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`flex items-center gap-1 text-sm font-mono ${isPositive ? "text-success text-glow-success" : "text-destructive text-glow-destructive"}`}>
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {isPositive ? "+" : ""}{changePercent.toFixed(2)}%
            </span>
          </div>
        </div>
        <div className="flex gap-1 bg-secondary/50 rounded-lg p-1">
          {timeframes.map((tf) => (
            <button
              key={tf}
              onClick={() => setActiveTimeframe(tf)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
                activeTimeframe === tf
                  ? "bg-primary text-primary-foreground shadow-lg"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[280px] -mx-2 relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-card/10 backdrop-blur-[2px] z-10">
            <Activity className="w-8 h-8 text-primary animate-spin" />
          </div>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isPositive ? "hsl(145, 65%, 48%)" : "hsl(0, 72%, 55%)"} stopOpacity={0.4} />
                <stop offset="100%" stopColor={isPositive ? "hsl(145, 65%, 48%)" : "hsl(0, 72%, 55%)"} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "hsl(215, 12%, 50%)", fontSize: 10 }} interval="preserveStartEnd" minTickGap={30} />
            <YAxis domain={["auto", "auto"]} axisLine={false} tickLine={false} tick={{ fill: "hsl(215, 12%, 50%)", fontSize: 10 }} orientation="right" tickFormatter={(v) => `$${v.toLocaleString()}`} width={60} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="price"
              stroke={isPositive ? "hsl(145, 65%, 48%)" : "hsl(0, 72%, 55%)"}
              strokeWidth={2}
              fill="url(#priceGradient)"
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

export default PriceChart;
