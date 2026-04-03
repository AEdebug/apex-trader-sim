import { motion } from "framer-motion";
import { Search, Bell, Settings, Zap } from "lucide-react";
import store from "@/store";
import { toast } from "sonner";
import { useState } from "react";

const TopNav = () => {
  const [searchInput, setSearchInput] = useState("");

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchInput.trim()) {
      const s = searchInput.trim().toUpperCase();
      localStorage.setItem("apex_active_asset", s);
      window.dispatchEvent(new Event("active-asset-changed"));
      toast.success(`Switched active asset to ${s}`);
      setSearchInput("");
    }
  };

  const username = localStorage.getItem("phantom_username") || "User";

  return (
    <motion.nav
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex items-center justify-between px-6 py-3 border-b border-border/30 bg-card/20 backdrop-blur-sm"
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Zap className="w-4 h-4 text-primary" />
          </div>
          <span className="text-lg font-bold text-foreground tracking-tight">Apex<span className="text-primary">Trader</span></span>
        </div>
        <div className="h-5 w-px bg-border/50 mx-2" />
        <div className="flex gap-1">
          {["Dashboard", "Markets", "Trade", "Earn"].map((item, i) => (
            <button
              key={item}
              onClick={() => {
                if (i !== 0) toast.info(`${item} feature coming soon!`);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                i === 0 ? "bg-secondary/50 text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative mr-2">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearch}
            placeholder="Search markets (e.g. TSLA) + Enter..."
            className="w-56 bg-secondary/30 border border-border/30 rounded-lg pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/30 transition-all font-mono"
          />
        </div>
        
        <div className="flex items-center gap-2 border border-warning/20 bg-warning/10 px-3 py-1 rounded-full mr-2">
          <span className="text-[10px] font-bold text-warning tracking-widest uppercase">Demo</span>
        </div>

        <button 
          onClick={() => {
            if (window.confirm("Reset your demo account? This clears all trades.")) {
              store.reset();
              window.location.reload();
            }
          }}
          className="px-3 py-1.5 rounded-lg border border-border/50 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-colors"
        >
          Reset
        </button>

        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold text-primary-foreground ml-1 uppercase">
          {username[0]}
        </div>
      </div>
    </motion.nav>
  );
};

export default TopNav;
