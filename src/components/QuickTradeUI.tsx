import React from 'react';

interface QuickTradeUIProps {
  x: number;
  y: number;
  onQuickTrade: () => void;
  onDelete: () => void;
}

export const QuickTradeUI: React.FC<QuickTradeUIProps> = ({ x, y, onQuickTrade, onDelete }) => {
  return (
    <div 
      className="absolute z-20 flex gap-1"
      style={{ left: x + 10, top: y - 40 }}
    >
      <button
        onClick={onQuickTrade}
        className="px-2 py-1 bg-accent text-white text-[10px] rounded shadow-lg hover:bg-accent/80 transition-colors"
      >
        QuickTrade
      </button>
      <button
        onClick={onDelete}
        className="px-2 py-1 bg-bg-secondary text-text-primary text-[10px] rounded shadow-lg hover:bg-red-500/20 transition-colors"
      >
        Delete
      </button>
    </div>
  );
};
