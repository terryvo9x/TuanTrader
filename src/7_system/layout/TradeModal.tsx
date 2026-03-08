import React, { useState, useEffect } from 'react';
import { useChartStore } from '../store/chartStore';
import { useTradeStore } from '../store/tradeStore';
import { useReplayStore } from '../store/replayStore';
import { X } from 'lucide-react';

export const TradeModal: React.FC = () => {
  const { tradeModal, setTradeModal } = useChartStore();
  const { openPosition } = useTradeStore();
  const { tradeAmount, candles, currentIndex } = useReplayStore();
  const currentCandle = candles[currentIndex];

  const [data, setData] = useState({
    entry: 0,
    sl: 0,
    tp: 0,
    risk: 100
  });

  useEffect(() => {
    if (tradeModal) {
      setData({
        entry: tradeModal.entry,
        sl: tradeModal.sl,
        tp: tradeModal.tp,
        risk: tradeAmount
      });
    }
  }, [tradeModal, tradeAmount]);

  if (!tradeModal || !tradeModal.isOpen) return null;

  const handleTrade = () => {
    openPosition({
      type: tradeModal.type,
      entryPrice: data.entry,
      entryTime: currentCandle ? currentCandle.time : Date.now(),
      size: data.risk, // We pass risk as size, and openPosition calculates the actual lot size
      sl: data.sl,
      tp: data.tp,
    });
    setTradeModal(null);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-xs bg-bg-secondary border border-border rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-4 border-b border-border flex items-center justify-between bg-bg-primary/50">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${tradeModal.type === 'BUY' ? 'bg-bull' : 'bg-bear'}`} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              {tradeModal.type === 'BUY' ? 'Buy' : 'Sell'} Order
            </h3>
          </div>
          <button onClick={() => setTradeModal(null)} className="text-text-secondary hover:text-text-primary transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Risk Amount ($)</label>
              <input 
                type="number" 
                value={data.risk}
                onChange={(e) => setData(prev => ({ ...prev, risk: Number(e.target.value) }))}
                className="bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs w-full outline-none focus:border-accent transition-colors font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Entry Price</label>
              <input 
                type="number" 
                step="0.00001"
                value={data.entry}
                onChange={(e) => setData(prev => ({ ...prev, entry: Number(e.target.value) }))}
                className="bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs w-full outline-none focus:border-accent transition-colors font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-bear uppercase tracking-wider">Stop Loss</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={data.sl}
                  onChange={(e) => setData(prev => ({ ...prev, sl: Number(e.target.value) }))}
                  className="bg-bg-primary border border-bear/30 rounded-lg px-3 py-2 text-xs w-full outline-none focus:border-bear transition-colors font-mono text-bear"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-bull uppercase tracking-wider">Take Profit</label>
                <input 
                  type="number" 
                  step="0.00001"
                  value={data.tp}
                  onChange={(e) => setData(prev => ({ ...prev, tp: Number(e.target.value) }))}
                  className="bg-bg-primary border border-bull/30 rounded-lg px-3 py-2 text-xs w-full outline-none focus:border-bull transition-colors font-mono text-bull"
                />
              </div>
            </div>
          </div>

          <button 
            onClick={handleTrade}
            className={`w-full py-3 rounded-lg font-bold text-xs uppercase tracking-widest transition-all active:scale-[0.98] shadow-lg ${
              tradeModal.type === 'BUY' 
                ? 'bg-bull hover:bg-bull/90 text-white shadow-bull/20' 
                : 'bg-bear hover:bg-bear/90 text-white shadow-bear/20'
            }`}
          >
            Place {tradeModal.type === 'BUY' ? 'Buy' : 'Sell'} Order
          </button>
        </div>
      </div>
    </div>
  );
};
