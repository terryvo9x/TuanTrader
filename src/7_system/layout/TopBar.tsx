import React, { useState, useRef, useEffect } from 'react';
import { useReplayStore } from '../store/replayStore';
import { useChartStore } from '../store/chartStore';
import { useTradeStore } from '../store/tradeStore';
import { Play, Pause, SkipForward, Upload, Database, Settings, Layers, Zap, X, Camera } from 'lucide-react';
import { parseMT5CSV } from '../../2_data/csvParser';
import { Candle } from '../../2_data/timeSeries';
import { SettingsModal } from './SettingsModal';
import { IndicatorModal } from './IndicatorModal';
import { TradeModal } from './TradeModal';

export const TopBar: React.FC = () => {
  const { isPlaying, setIsPlaying, nextStep, setCandles, speed, setSpeed, tradeAmount, setTradeAmount, candles, currentIndex } = useReplayStore();
  const { timeframe, setTimeframe, showEMA, setShowEMA, selectedDrawingId, drawings, setTradeModal } = useChartStore();
  const { openPosition } = useTradeStore();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isIndicatorsOpen, setIsIndicatorsOpen] = useState(false);
  const [isQuickTradeOpen, setIsQuickTradeOpen] = useState(false);

  const [quickTradeData, setQuickTradeData] = useState({
    entry: 0,
    sl: 0,
    tp: 0,
    risk: 100
  });

  const currentCandle = candles[currentIndex];

  useEffect(() => {
    if (currentCandle) {
      setQuickTradeData(prev => ({
        ...prev,
        entry: currentCandle.close,
        risk: tradeAmount
      }));
    }
  }, [currentCandle, tradeAmount]);

  const handleQuickTrade = (type: 'BUY' | 'SELL') => {
    openPosition({
      type,
      entryPrice: quickTradeData.entry,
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
    setIsQuickTradeOpen(!isQuickTradeOpen);
  };

  return (
    <div className="h-[34px] border-b border-border bg-bg-primary flex items-center px-3 justify-between select-none relative">
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-2 mr-6">
          <div className="w-5 h-5 bg-accent rounded flex items-center justify-center text-white font-bold text-[10px]">TR</div>
          <span className="font-bold text-xs text-text-primary hidden lg:block tracking-tight">TradeReplay</span>
        </div>
        
        <div className="flex items-center px-2 py-0.5 hover:bg-bg-secondary rounded cursor-pointer gap-2 group transition-colors">
          <span className="text-sm font-black text-text-primary group-hover:text-accent tracking-tighter">EURUSD</span>
          <span className="text-[10px] font-bold text-text-secondary opacity-60">{timeframe}</span>
        </div>

        <div className="h-4 w-px bg-border mx-2" />
        
        <div className="flex items-center gap-0.5">
          {timeframes.map(tf => (
            <button 
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`h-6 px-2 text-[10px] font-bold rounded transition-all ${
                timeframe === tf 
                  ? 'bg-accent text-white opacity-100' 
                  : 'text-text-primary opacity-60 hover:opacity-100 hover:bg-black/[0.05]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-border mx-2" />

        <button 
          onClick={() => setIsIndicatorsOpen(true)}
          className={`tv-button h-7 px-2 text-[11px] gap-1.5 ${showEMA ? 'opacity-100 bg-black/[0.05] border-border-subtle' : ''}`}
          title="Indicators"
        >
          <Layers size={14} />
          <span className="hidden sm:block font-semibold">Indicators</span>
        </button>

        <button 
          onClick={handleQuickTradeClick}
          className={`tv-button h-7 px-2 text-[11px] gap-1.5 ml-1 ${isQuickTradeOpen ? 'opacity-100 bg-black/[0.05] border-border-subtle' : ''}`}
          title="Quick Trade"
        >
          <Zap size={14} />
          <span className="hidden sm:block font-semibold">QuickTrade</span>
        </button>

        {isQuickTradeOpen && (
          <div className="absolute top-[42px] left-[500px] w-64 bg-bg-primary border border-border rounded-lg shadow-2xl z-[100] p-4 flex flex-col gap-4 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-primary uppercase tracking-wider">Quick Trade</span>
              <button onClick={() => setIsQuickTradeOpen(false)} className="text-text-secondary hover:text-text-primary">
                <X size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => handleQuickTrade('BUY')}
                className="bg-bull hover:bg-bull/90 text-white font-bold py-2 rounded text-xs uppercase transition-all active:scale-95"
              >
                Buy
              </button>
              <button 
                onClick={() => handleQuickTrade('SELL')}
                className="bg-bear hover:bg-bear/90 text-white font-bold py-2 rounded text-xs uppercase transition-all active:scale-95"
              >
                Sell
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Risk $</label>
                <input 
                  type="number" 
                  value={quickTradeData.risk}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, risk: Number(e.target.value) }))}
                  className="bg-bg-secondary border border-border rounded px-2 py-1 text-[11px] w-24 outline-none text-text-primary font-mono"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Entry</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={quickTradeData.entry}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, entry: Number(e.target.value) }))}
                  className="bg-bg-secondary border border-border rounded px-2 py-1 text-[11px] w-24 outline-none text-text-primary font-mono"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-text-secondary uppercase">SL</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={quickTradeData.sl}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, sl: Number(e.target.value) }))}
                  className="bg-bg-secondary border border-border rounded px-2 py-1 text-[11px] w-24 outline-none text-text-primary font-mono"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-text-secondary uppercase">TP</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={quickTradeData.tp}
                  onChange={(e) => setQuickTradeData(prev => ({ ...prev, tp: Number(e.target.value) }))}
                  className="bg-bg-secondary border border-border rounded px-2 py-1 text-[11px] w-24 outline-none text-text-primary font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <label className="tv-button h-7 px-2 text-[11px] gap-1.5 cursor-pointer">
          <Upload size={14} />
          <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
        </label>
        
        <button onClick={handleMockData} className="tv-button h-7 px-2 text-[11px] gap-1.5">
          <Database size={14} />
        </button>

        <button 
          onClick={() => window.dispatchEvent(new CustomEvent('trigger-screenshot'))}
          className="tv-button h-7 px-2 text-[11px]"
          title="Take Screenshot"
        >
          <Camera size={14} />
        </button>

        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="tv-button h-7 px-2 text-[11px]"
        >
          <Settings size={14} />
        </button>

        <div className="h-4 w-px bg-border mx-1" />

        <div className="flex items-center gap-1.5 px-1">
          <div className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-bull animate-pulse' : 'bg-yellow-500'}`} />
          <span className="text-[9px] font-bold uppercase tracking-widest text-text-secondary hidden sm:block">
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
