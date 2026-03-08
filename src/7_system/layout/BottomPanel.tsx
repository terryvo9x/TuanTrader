import React, { useState } from 'react';
import { useTradeStore } from '../store/tradeStore';
import { useReplayStore } from '../store/replayStore';
import { format } from 'date-fns';
import { History, FileText, Download, Wallet, TrendingUp } from 'lucide-react';

export const BottomPanel: React.FC = () => {
  const { history, positions, balance, equity } = useTradeStore();
  const [activeTab, setActiveTab] = useState<'journal' | 'notes'>('journal');

  return (
    <div className="w-full h-full bg-bg-secondary flex flex-col select-none border-t border-white/5">
      <div className="h-8 border-b border-white/5 bg-bg-secondary flex items-center px-1">
        <div className="flex items-center h-full">
          <button 
            onClick={() => setActiveTab('journal')}
            className={`h-full px-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all ${activeTab === 'journal' ? 'text-accent border-b-2 border-accent' : 'text-text-secondary hover:text-text-primary'}`}
          >
            <History size={12} />
            <span>Trade Journal</span>
          </button>
          <button 
            onClick={() => setActiveTab('notes')}
            className={`h-full px-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all ${activeTab === 'notes' ? 'text-accent border-b-2 border-accent' : 'text-text-secondary hover:text-text-primary'}`}
          >
            <FileText size={12} />
            <span>Active Positions</span>
          </button>
        </div>
        <div className="flex-1" />
        
        {/* Balance & Equity Info */}
        <div className="flex items-center gap-6 mr-6">
          <div className="flex items-center gap-2">
            <Wallet size={12} className="text-text-secondary opacity-50" />
            <span className="text-[9px] font-bold text-text-secondary uppercase tracking-widest">Balance</span>
            <span className="text-[11px] font-mono font-bold text-text-primary tracking-tighter">${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp size={12} className="text-text-secondary opacity-50" />
            <span className="text-[9px] font-bold text-text-secondary uppercase tracking-widest">Equity</span>
            <span className={`text-[11px] font-mono font-bold tracking-tighter ${equity >= balance ? 'text-bull' : 'text-bear'}`}>
              ${equity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <button className="tv-button w-7 h-7 mr-1 opacity-70 hover:opacity-100" title="Export CSV">
          <Download size={12} />
        </button>
      </div>
      
      <div className="flex-1 overflow-auto bg-bg-primary/30">
        {activeTab === 'journal' ? (
          <table className="w-full text-left text-[11px] border-collapse min-w-[600px]">
            <thead className="sticky top-0 bg-bg-secondary/80 backdrop-blur-sm text-text-secondary border-b border-white/5 z-10">
              <tr>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">ID</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Side</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Entry Price</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Exit Price</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Profit/Loss</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Close Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {history.map(trade => (
                <tr key={trade.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-4 py-2 font-mono text-text-secondary group-hover:text-text-primary opacity-60">{trade.id}</td>
                  <td className="px-4 py-2">
                    <span className={`font-bold text-[10px] px-1.5 py-0.5 rounded bg-opacity-10 ${trade.type === 'BUY' ? 'text-bull bg-bull' : 'text-bear bg-bear'}`}>
                      {trade.type}
                    </span>
                  </td>
                  <td className="px-4 py-2 font-mono font-medium">{trade.entryPrice.toFixed(5)}</td>
                  <td className="px-4 py-2 font-mono font-medium">{trade.closePrice?.toFixed(5)}</td>
                  <td className={`px-4 py-2 font-mono font-bold ${trade.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {trade.pnl >= 0 ? '+' : ''}{trade.pnl.toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-text-secondary font-medium opacity-70">
                    {trade.closeTime ? format(trade.closeTime, 'MMM dd, HH:mm:ss') : '-'}
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-text-secondary">
                      <History size={40} className="mb-3 opacity-20" />
                      <p className="text-xs font-medium italic">No trade history available yet.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-[11px] border-collapse min-w-[600px]">
            <thead className="sticky top-0 bg-bg-secondary/80 backdrop-blur-sm text-text-secondary border-b border-white/5 z-10">
              <tr>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">ID</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Side</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Entry Price</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Size</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Unrealized PnL</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px]">Entry Time</th>
                <th className="px-4 py-2 font-bold uppercase tracking-widest text-[9px] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {positions.map(pos => (
                <tr key={pos.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-4 py-2 font-mono text-text-secondary group-hover:text-text-primary opacity-60">{pos.id}</td>
                  <td className="px-4 py-2">
                    <span className={`font-bold text-[10px] px-1.5 py-0.5 rounded bg-opacity-10 ${pos.type === 'BUY' ? 'text-bull bg-bull' : 'text-bear bg-bear'}`}>
                      {pos.type}
                    </span>
                  </td>
                  <td className="px-4 py-2 font-mono font-medium">{pos.entryPrice.toFixed(5)}</td>
                  <td className="px-4 py-2 font-mono font-medium">{pos.size.toFixed(2)}</td>
                  <td className={`px-4 py-2 font-mono font-bold ${pos.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {pos.pnl >= 0 ? '+' : ''}{pos.pnl.toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-text-secondary font-medium opacity-70">
                    {format(pos.entryTime, 'MMM dd, HH:mm:ss')}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button 
                      onClick={() => {
                        const currentCandle = useReplayStore.getState().candles[useReplayStore.getState().currentIndex];
                        if (currentCandle) {
                          useTradeStore.getState().closePosition(pos.id, currentCandle.close, currentCandle.time);
                        }
                      }}
                      className="text-[9px] font-bold uppercase text-bear hover:bg-bear/10 px-2 py-1 rounded transition-all border border-bear/20 hover:border-bear/50"
                    >
                      Close
                    </button>
                  </td>
                </tr>
              ))}
              {positions.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-text-secondary">
                      <FileText size={40} className="mb-3 opacity-20" />
                      <p className="text-xs font-medium italic">No active positions.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
