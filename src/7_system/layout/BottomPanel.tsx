import React, { useState } from 'react';
import { useTradeStore } from '../store/tradeStore';
import { useReplayStore } from '../store/replayStore';
import { format } from 'date-fns';
import { History, FileText, Download, Wallet, TrendingUp } from 'lucide-react';
import * as ReactWindow from 'react-window';

const HistoryRow = ({ index, style, data }: { index: number, style: React.CSSProperties, data: any }) => {
  const trade = data.history[index];
  return (
    <div style={style} className="flex items-center hover:bg-bg-secondary transition-colors group border-b border-border text-[11px]">
      <div className="w-20 px-4 py-2 font-mono text-text-secondary group-hover:text-text-primary opacity-60 truncate">{trade.id}</div>
      <div className="w-20 px-4 py-2">
        <span className={`font-bold text-[10px] px-1.5 py-0.5 rounded bg-opacity-10 ${trade.type === 'BUY' ? 'text-bull bg-bull' : 'text-bear bg-bear'}`}>
          {trade.type}
        </span>
      </div>
      <div className="flex-1 px-4 py-2 font-mono font-medium">{trade.entryPrice.toFixed(5)}</div>
      <div className="flex-1 px-4 py-2 font-mono font-medium">{trade.closePrice?.toFixed(5)}</div>
      <div className={`w-32 px-4 py-2 font-mono font-bold ${trade.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
        {trade.pnl >= 0 ? '+' : ''}{trade.pnl.toFixed(2)}
      </div>
      <div className="w-40 px-4 py-2 text-text-secondary font-medium opacity-70">
        {trade.closeTime ? format(trade.closeTime, 'MMM dd, HH:mm:ss') : '-'}
      </div>
    </div>
  );
};

const PositionRow = ({ index, style, data }: { index: number, style: React.CSSProperties, data: any }) => {
  const pos = data.positions[index];
  return (
    <div style={style} className="flex items-center hover:bg-bg-secondary transition-colors group border-b border-border text-[11px]">
      <div className="w-20 px-4 py-2 font-mono text-text-secondary group-hover:text-text-primary opacity-60 truncate">{pos.id}</div>
      <div className="w-20 px-4 py-2">
        <span className={`font-bold text-[10px] px-1.5 py-0.5 rounded bg-opacity-10 ${pos.type === 'BUY' ? 'text-bull bg-bull' : 'text-bear bg-bear'}`}>
          {pos.type}
        </span>
      </div>
      <div className="flex-1 px-4 py-2 font-mono font-medium">{pos.entryPrice.toFixed(5)}</div>
      <div className="w-24 px-4 py-2 font-mono font-medium">{pos.size.toFixed(2)}</div>
      <div className={`w-32 px-4 py-2 font-mono font-bold ${pos.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
        {pos.pnl >= 0 ? '+' : ''}{pos.pnl.toFixed(2)}
      </div>
      <div className="flex-1 px-4 py-2 text-text-secondary font-medium opacity-70">
        {format(pos.entryTime, 'MMM dd, HH:mm:ss')}
      </div>
      <div className="w-24 px-4 py-2 text-right">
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
      </div>
    </div>
  );
};

export const BottomPanel: React.FC = () => {
  const { history, positions, balance, equity } = useTradeStore();
  const [activeTab, setActiveTab] = useState<'journal' | 'notes'>('journal');

  const FixedSizeList = (ReactWindow as any).FixedSizeList || (ReactWindow as any).default?.FixedSizeList;



  return (
    <div className="w-full h-full bg-bg-secondary flex flex-col select-none border-t border-border">
      <div className="h-8 border-b border-border bg-bg-secondary flex items-center px-1">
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
      
      <div className="flex-1 overflow-hidden bg-bg-primary/30">
        {activeTab === 'journal' ? (
          <div className="h-full flex flex-col">
            <div className="flex items-center bg-bg-secondary/80 backdrop-blur-sm text-text-secondary border-b border-border z-10 text-[9px] font-bold uppercase tracking-widest">
              <div className="w-20 px-4 py-2">ID</div>
              <div className="w-20 px-4 py-2">Side</div>
              <div className="flex-1 px-4 py-2">Entry Price</div>
              <div className="flex-1 px-4 py-2">Exit Price</div>
              <div className="w-32 px-4 py-2">Profit/Loss</div>
              <div className="w-40 px-4 py-2">Close Time</div>
            </div>
            <div className="flex-1">
              {history.length > 0 ? (
                <FixedSizeList
                  height={200} // This will be overridden by parent flex-1
                  itemCount={history.length}
                  itemSize={32}
                  width="100%"
                  className="scrollbar-thin"
                  style={{ height: '100%' }}
                  itemData={{ history }}
                >
                  {HistoryRow}
                </FixedSizeList>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-text-secondary">
                  <History size={40} className="mb-3 opacity-20" />
                  <p className="text-xs font-medium italic">No trade history available yet.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col">
            <div className="flex items-center bg-bg-secondary/80 backdrop-blur-sm text-text-secondary border-b border-border z-10 text-[9px] font-bold uppercase tracking-widest">
              <div className="w-20 px-4 py-2">ID</div>
              <div className="w-20 px-4 py-2">Side</div>
              <div className="flex-1 px-4 py-2">Entry Price</div>
              <div className="w-24 px-4 py-2">Size</div>
              <div className="w-32 px-4 py-2">Unrealized PnL</div>
              <div className="flex-1 px-4 py-2">Entry Time</div>
              <div className="w-24 px-4 py-2 text-right">Action</div>
            </div>
            <div className="flex-1">
              {positions.length > 0 ? (
                <FixedSizeList
                  height={200}
                  itemCount={positions.length}
                  itemSize={32}
                  width="100%"
                  className="scrollbar-thin"
                  style={{ height: '100%' }}
                  itemData={{ positions }}
                >
                  {PositionRow}
                </FixedSizeList>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-text-secondary">
                  <FileText size={40} className="mb-3 opacity-20" />
                  <p className="text-xs font-medium italic">No active positions.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
