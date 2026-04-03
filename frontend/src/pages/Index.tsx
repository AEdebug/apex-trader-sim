import TopNav from "@/components/trading/TopNav";
import MarketTicker from "@/components/trading/MarketTicker";
import StatsBar from "@/components/trading/StatsBar";
import PriceChart from "@/components/trading/PriceChart";
import OrderBook from "@/components/trading/OrderBook";
import TradePanel from "@/components/trading/TradePanel";
import PortfolioWidget from "@/components/trading/PortfolioWidget";
import RecentTrades from "@/components/trading/RecentTrades";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <MarketTicker />
      <div className="p-4">
        <StatsBar />
        <div className="grid grid-cols-4 gap-4 auto-rows-min">
          <PriceChart />
          <OrderBook />
          <TradePanel />
          <PortfolioWidget />
          <RecentTrades />
        </div>
      </div>
    </div>
  );
};

export default Index;
