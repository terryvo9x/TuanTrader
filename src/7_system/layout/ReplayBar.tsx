import React from 'react';
import { motion } from 'motion/react';
import { Play, Pause, SkipBack, SkipForward, GripVertical, RotateCcw } from 'lucide-react';
import { useReplayStore } from '../store/replayStore';
import { useChartStore } from '../store/chartStore';

export const ReplayBar: React.FC = () => {
  const { isPlaying, setIsPlaying, nextStep, prevStep, speed, setSpeed } = useReplayStore();
  const { timeframe } = useChartStore();

  const resetView = () => {
    window.dispatchEvent(new CustomEvent('reset-chart-view'));
  };

  const { tradeAmount, setTradeAmount } = useReplayStore();

  const getMultiplier = (tf: string): number => {
    switch (tf) {
      case '1m': return 1;
      case '5m': return 5;
      case '15m': return 15;
      case '1h': return 60;
      case '4h': return 240;
      case 'D': return 1440;
      case 'W': return 10080;
      case 'M': return 43200;
      default: return 1;
    }
  };

  const multiplier = getMultiplier(timeframe);

  return (
    <motion.div 
      drag
      dragMomentum={false}
      initial={{ x: '50%', y: '80%' }}
      className="fixed z-50 bg-white/80 backdrop-blur-xl border border-border rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.1)] px-4 py-1.5 flex items-center gap-4 select-none cursor-default"
      style={{ left: '25%', bottom: '60px' }}
    >
      <div className="cursor-grab active:cursor-grabbing text-text-primary opacity-60 hover:opacity-100 transition-opacity p-1">
        <GripVertical size={14} />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-black/5 px-2 py-1 rounded-full border border-black/5">
          <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Risk</span>
          <div className="flex items-center">
            <span className="text-[10px] text-text-secondary mr-0.5">$</span>
            <input 
              type="number" 
              value={tradeAmount} 
              onChange={(e) => setTradeAmount(Math.max(1, Number(e.target.value)))}
              className="w-12 bg-transparent text-[11px] font-mono font-bold text-accent outline-none"
            />
          </div>
        </div>
        
        <div className="w-24 h-1 bg-black/10 rounded-full relative group">
          <input 
            type="range" 
            min="1" 
            max="100" 
            value={speed} 
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div 
            className="absolute left-0 top-0 h-full bg-accent rounded-full"
            style={{ width: `${speed}%` }}
          />
          <div 
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-2 border-accent rounded-full shadow-lg transition-transform group-hover:scale-110"
            style={{ left: `calc(${speed}% - 6px)` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 ml-1">
        <button 
          onClick={() => prevStep(multiplier)}
          className="text-text-primary opacity-60 hover:opacity-100 transition-all active:scale-90 p-1 hover:bg-black/5 rounded"
          title="Step Back"
        >
          <SkipBack size={16} fill="currentColor" />
        </button>

        <button 
          onClick={() => setIsPlaying(!isPlaying)}
          className="w-8 h-8 bg-accent hover:bg-accent/90 rounded-full flex items-center justify-center text-white transition-all active:scale-90 shadow-lg"
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
        </button>

        <button 
          onClick={() => nextStep(multiplier)}
          className="text-text-primary opacity-60 hover:opacity-100 transition-all active:scale-90 p-1 hover:bg-black/5 rounded"
          title="Step Forward"
        >
          <SkipForward size={16} fill="currentColor" />
        </button>

        <div className="h-4 w-px bg-border mx-0.5" />

        <button 
          onClick={resetView}
          className="text-text-primary opacity-60 hover:opacity-100 transition-all active:scale-90 p-1 hover:bg-black/5 rounded"
          title="Reset View"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </motion.div>
  );
};
