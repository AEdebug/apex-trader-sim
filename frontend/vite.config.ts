import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      '/api/market/history': {
        target: 'https://query1.finance.yahoo.com',
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL('http://localhost' + path);
          const symbol = url.searchParams.get('symbol') || 'AAPL';
          const period = url.searchParams.get('period') || '1mo';
          const asset_type = url.searchParams.get('asset_type') || 'STOCK';

          const intervalMap = { '1d': '5m', '5d': '15m', '1mo': '1d', '3mo': '1d', '1y': '1wk' };
          const interval = intervalMap[period as keyof typeof intervalMap] || '1d';

          let ySymbol = symbol.toUpperCase();
          if (asset_type === 'CRYPTO') {
            if (ySymbol.endsWith('USDT')) ySymbol = ySymbol.replace('USDT', '-USD');
            else if (!ySymbol.includes('-')) ySymbol = ySymbol + '-USD';
          }

          return `/v8/finance/chart/${ySymbol}?interval=${interval}&range=${period}`;
        },
      },
      '/api/market/price': {
        target: 'https://query1.finance.yahoo.com',
        changeOrigin: true,
        rewrite: (path) => {
          const url = new URL('http://localhost' + path);
          const symbol = url.searchParams.get('symbol') || 'AAPL';
          const asset_type = url.searchParams.get('asset_type') || 'STOCK';

          let ySymbol = symbol.toUpperCase();
          if (asset_type === 'CRYPTO') {
            if (ySymbol.endsWith('USDT')) ySymbol = ySymbol.replace('USDT', '-USD');
            else if (!ySymbol.includes('-')) ySymbol = ySymbol + '-USD';
          }

          return `/v8/finance/chart/${ySymbol}?interval=1d&range=1d`;
        },
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
