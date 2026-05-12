import React, { useState, useRef, useEffect } from 'react';
import { useReplayStore } from '../store/replayStore';
import { useChartStore } from '../store/chartStore';
import { useTradeStore } from '../store/tradeStore';
import { Play, Pause, SkipForward, Upload, Database, Settings, Layers, Zap, X, Camera, Sun, Moon } from 'lucide-react';
import { parseMT5CSV } from '../../2_data/csvParser';
import { Candle } from '../../2_data/timeSeries';
import { SettingsModal } from './SettingsModal';
import { IndicatorModal } from './IndicatorModal';
import { TradeModal } from './TradeModal';
import { useThemeStore } from '../store/themeStore';

export const TopBar: React.FC = () => {
  const isPlaying = useReplayStore(state => state.isPlaying);
  const setIsPlaying = useReplayStore(state => state.setIsPlaying);
  const setCandles = useReplayStore(state => state.setCandles);
  const tradeAmount = useReplayStore(state => state.tradeAmount);
  
  const timeframe = useChartStore(state => state.timeframe);
  const setTimeframe = useChartStore(state => state.setTimeframe);
  const showEMA = useChartStore(state => state.showEMA);
  const selectedDrawingId = useChartStore(state => state.selectedDrawingId);
  const drawings = useChartStore(state => state.drawings);
  const setTradeModal = useChartStore(state => state.setTradeModal);
  
  const openPosition = useTradeStore(state => state.openPosition);
  const isDarkMode = useThemeStore(state => state.isDarkMode);
  const toggleTheme = useThemeStore(state => state.toggleTheme);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isIndicatorsOpen, setIsIndicatorsOpen] = useState(false);
  const [isQuickTradeOpen, setIsQuickTradeOpen] = useState(false);

  const [quickTradeData, setQuickTradeData] = useState({
    entry: 0,
    sl: 0,
    tp: 0,
    risk: 100
  });

  useEffect(() => {
    setQuickTradeData(prev => ({ ...prev, risk: tradeAmount }));
  }, [tradeAmount]);

  const handleQuickTrade = (type: 'BUY' | 'SELL') => {
    const state = useReplayStore.getState();
    const currentCandle = state.candles[state.currentIndex];
    if (!currentCandle) return;
    
    openPosition({
      type,
      entryPrice: quickTradeData.entry || currentCandle.close,
      entryTime: currentCandle.time,
      size: quickTradeData.risk, // Risk amount in $
      sl: quickTradeData.sl || undefined,
      tp: quickTradeData.tp || undefined,
    });
    setIsQuickTradeOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const candles = parseMT5CSV(content);
      setCandles(candles);
      // Reset chart view after loading new data
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('reset-chart-view'));
      }, 100);
    };
    reader.readAsText(file);
  };

  const handleMockData = () => {
    const mockCandles: Candle[] = [];
    let price = 1.1000;
    const now = Date.now();
    for (let i = 0; i < 500; i++) {
      const change = (Math.random() - 0.5) * 0.002;
      const open = price;
      const close = price + change;
      const high = Math.max(open, close) + Math.random() * 0.001;
      const low = Math.min(open, close) - Math.random() * 0.001;
      mockCandles.push({
        time: now - (500 - i) * 60000,
        open,
        high,
        low,
        close,
        volume: Math.random() * 100
      });
      price = close;
    }
    setCandles(mockCandles);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('reset-chart-view'));
    }, 100);
  };

  const timeframes = ['1m', '5m', '15m', '1h', '4h', 'D', 'W', 'M'];

  const handleQuickTradeClick = () => {
    if (selectedDrawingId) {
      const drawing = drawings.find(d => d.id === selectedDrawingId);
      if (drawing && (drawing.type === 'long' || drawing.type === 'short')) {
        const entry = drawing.points[0].price!;
        const tp = drawing.points[2].price!;
        const sl = drawing.points[3].price!;
        setTradeModal({
          isOpen: true,
          type: drawing.type === 'long' ? 'BUY' : 'SELL',
          entry,
          sl,
          tp
        });
        return;
      }
    }
    
    if (!isQuickTradeOpen) {
      const state = useReplayStore.getState();
      const currentCandle = state.candles[state.currentIndex];
      if (currentCandle) {
        setQuickTradeData(prev => ({
          ...prev,
          entry: currentCandle.close,
          risk: tradeAmount
        }));
      }
    }
    
    setIsQuickTradeOpen(!isQuickTradeOpen);
  };

  return (
    <div className="h-[38px] border-b border-border bg-bg-primary/80 backdrop-blur-md flex items-center px-3 justify-between select-none relative z-[60]">
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-2 mr-6 group cursor-pointer">
          <div className="w-6 h-6 bg-accent rounded-lg flex items-center justify-center text-white font-black text-[11px] shadow-lg shadow-accent/20 group-hover:scale-110 transition-transform">TR</div>
          <span className="font-bold text-xs text-text-primary hidden lg:block tracking-tight group-hover:text-accent transition-colors">TradeReplay</span>
        </div>
        
        <div className="flex items-center px-2 py-1 hover:bg-bg-secondary rounded-md cursor-pointer gap-2 group transition-all">
          <span className="text-sm font-black text-text-primary group-hover:text-accent tracking-tighter">EURUSD</span>
          <span className="text-[10px] font-bold text-text-secondary opacity-60 bg-bg-secondary px-1.5 rounded uppercase">{timeframe}</span>
        </div>

        <div className="h-4 w-px bg-border mx-2" />
        
        <div className="flex items-center gap-0.5">
          {timeframes.map(tf => (
            <button 
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`h-7 px-2.5 text-[10px] font-bold rounded-md transition-all ${
                timeframe === tf 
                  ? 'bg-accent text-white shadow-lg shadow-accent/20' 
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-border mx-2" />

        <button 
          onClick={() => setIsIndicatorsOpen(true)}
          className={`tv-button h-7 px-2.5 text-[11px] gap-2 rounded-md transition-all ${showEMA ? 'bg-accent/10 text-accent border border-accent/20' : 'hover:bg-bg-secondary'}`}
          title="Indicators"
        >
          <Layers size={14} />
          <span className="hidden sm:block font-bold uppercase tracking-wider text-[9px]">Indicators</span>
        </button>

        <button 
          onClick={handleQuickTradeClick}
          className={`tv-button h-7 px-2.5 text-[11px] gap-2 rounded-md transition-all ml-1 ${isQuickTradeOpen ? 'bg-accent/10 text-accent border border-accent/20' : 'hover:bg-bg-secondary'}`}
          title="Quick Trade"
        >
          <Zap size={14} />
          <span className="hidden sm:block font-bold uppercase tracking-wider text-[9px]">QuickTrade</span>
        </button>

        {isQuickTradeOpen && (
          <div className={`absolute top-[44px] left-[500px] w-64 ${isDarkMode ? 'glass-dark' : 'bg-white border border-border shadow-2xl'} rounded-xl z-[100] p-5 flex flex-col gap-5 animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-200`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-text-primary uppercase tracking-widest flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                Quick Trade
              </span>
              <button onClick={() => setIsQuickTradeOpen(false)} className="text-text-secondary hover:text-text-primary transition-colors">
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => handleQuickTrade('BUY')}
                className="bg-bull hover:bg-bull/90 text-white font-black py-2.5 rounded-lg text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-bull/20"
              >
                Buy
              </button>
              <button 
                onClick={() => handleQuickTrade('SELL')}
                className="bg-bear hover:bg-bear/90 text-white font-black py-2.5 rounded-lg text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-bear/20"
              >
                Sell
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between group">
                <label className="text-[9px] font-black text-text-secondary uppercase tracking-widest group-hover:text-text-primary transition-colors">Risk Amount</label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-text-secondary font-mono">$</span>
                  <input 
                    type="number" 
                    value={quickTradeData.risk}
                    onChange={(e) => setQuickTradeData(prev => ({ ...prev, risk: Number(e.target.value) }))}
                    className="bg-white/5 border border-white/10 rounded-lg pl-5 pr-2 py-1.5 text-[11px] w-28 outline-none text-text-primary font-mono focus:border-accent/50 transition-all"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between group">
                <label className="text-[9px] font-black text-text-secondary uppercase tracking-widest group-hover:text-text-primary transition-colors">Entry Price</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={quickTradeData.entry}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, entry: Number(e.target.value) }))}
                  className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-[11px] w-28 outline-none text-text-primary font-mono focus:border-accent/50 transition-all"
                />
              </div>
              <div className="flex items-center justify-between group">
                <label className="text-[9px] font-black text-text-secondary uppercase tracking-widest group-hover:text-text-primary transition-colors">Stop Loss</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={quickTradeData.sl}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, sl: Number(e.target.value) }))}
                  className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-[11px] w-28 outline-none text-bear/80 font-mono focus:border-bear/50 transition-all"
                />
              </div>
              <div className="flex items-center justify-between group">
                <label className="text-[9px] font-black text-text-secondary uppercase tracking-widest group-hover:text-text-primary transition-colors">Take Profit</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={quickTradeData.tp}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, tp: Number(e.target.value) }))}
                  className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-[11px] w-28 outline-none text-bull/80 font-mono focus:border-bull/50 transition-all"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button 
          onClick={toggleTheme}
          className="tv-button h-7 px-2.5 text-[11px] hover:bg-bg-secondary rounded-md transition-all"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        <label className="tv-button h-7 px-2.5 text-[11px] gap-2 cursor-pointer hover:bg-bg-secondary rounded-md transition-all">
          <Upload size={14} />
          <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
        </label>
        
        <button onClick={handleMockData} className="tv-button h-7 px-2.5 text-[11px] gap-2 hover:bg-bg-secondary rounded-md transition-all">
          <Database size={14} />
        </button>

        <button 
          onClick={() => window.dispatchEvent(new CustomEvent('trigger-screenshot'))}
          className="tv-button h-7 px-2.5 text-[11px] hover:bg-bg-secondary rounded-md transition-all"
          title="Take Screenshot"
        >
          <Camera size={14} />
        </button>

        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="tv-button h-7 px-2.5 text-[11px] hover:bg-bg-secondary rounded-md transition-all"
        >
          <Settings size={14} />
        </button>

        <div className="h-4 w-px bg-border mx-1" />

        <div className="flex items-center gap-2 px-2 py-1 bg-bg-secondary rounded-full border border-border">
          <div className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-bull shadow-[0_0_8px_rgba(8,153,129,0.5)] animate-pulse' : 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)]'}`} />
          <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary hidden sm:block">
            {isPlaying ? "Live" : "Paused"}
          </span>
        </div>
      </div>
      
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <IndicatorModal isOpen={isIndicatorsOpen} onClose={() => setIsIndicatorsOpen(false)} />
      <TradeModal />
    </div>
  );
};
