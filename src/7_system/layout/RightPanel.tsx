import React from 'react';

export const RightPanel: React.FC = () => {
  return (
    <div className="w-full h-full bg-bg-primary flex flex-col select-none border-l border-white/5">
      <div className="tv-panel-header bg-bg-secondary/50">
        <div className="flex items-center gap-2">
          <span className="tracking-widest">Watchlist</span>
        </div>
      </div>
      
      <div className="flex-1 flex items-center justify-center p-4 text-center">
        <p className="text-[9px] text-text-secondary uppercase font-bold tracking-[0.2em] opacity-20">
          No Data Available
        </p>
      </div>
    </div>
  );
};
