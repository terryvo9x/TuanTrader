import React from 'react';
import { motion } from 'motion/react';
import { Play, Pause, SkipBack, SkipForward, GripVertical, RotateCcw } from 'lucide-react';
import { useReplayStore } from '../store/replayStore';
import { useChartStore } from '../store/chartStore';

export const ReplayBar: React.FC = () => {
  const isPlaying = useReplayStore(state => state.isPlaying);
  const setIsPlaying = useReplayStore(state => state.setIsPlaying);
  const nextStep = useReplayStore(state => state.nextStep);
  const prevStep = useReplayStore(state => state.prevStep);
  const speed = useReplayStore(state => state.speed);
  const setSpeed = useReplayStore(state => state.setSpeed);
  const tradeAmount = useReplayStore(state => state.tradeAmount);
  const setTradeAmount = useReplayStore(state => state.setTradeAmount);

  const timeframe = useChartStore(state => state.timeframe);

  const resetView = () => {
    window.dispatchEvent(new CustomEvent('reset-chart-view'));
  };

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
      initial={{ x: '50%', y: '90%' }}
      className="fixed z-50 bg-bg-secondary/60 backdrop-blur-2xl border border-border rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.3)] px-3 py-1.5 flex items-center gap-3 select-none cursor-default"
      style={{ left: '35%', bottom: '20px' }}
    >
      <div className="cursor-grab active:cursor-grabbing text-text-secondary opacity-40 hover:opacity-100 transition-opacity p-0.5">
        <GripVertical size={14} />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-bg-primary/40 px-2 py-1 rounded-full border border-border group hover:border-accent/30 transition-all">
          <span className="text-[8px] font-bold text-text-secondary uppercase tracking-wider group-hover:text-accent transition-colors">Risk</span>
          <div className="flex items-center">
            <span className="text-[9px] text-text-secondary mr-0.5 font-mono">$</span>
            <input 
              type="number" 
              value={tradeAmount} 
              onChange={(e) => setTradeAmount(Math.max(1, Number(e.target.value)))}
              className="w-10 bg-transparent text-[10px] font-mono font-bold text-accent outline-none"
            />
          </div>
        </div>
        
        <div className="w-20 h-1 bg-bg-primary/40 rounded-full relative group overflow-hidden">
          <input 
            type="range" 
            min="1" 
            max="100" 
            value={speed} 
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div 
            className="absolute left-0 top-0 h-full bg-accent transition-all"
            style={{ width: `${speed}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 ml-1">
        <button 
          onClick={() => prevStep(multiplier)}
          className="text-text-secondary hover:text-text-primary transition-all active:scale-75 p-1 hover:bg-bg-primary/40 rounded-full"
          title="Step Back"
        >
          <SkipBack size={14} fill="currentColor" />
        </button>

        <button 
          onClick={() => setIsPlaying(!isPlaying)}
          className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all active:scale-90 shadow-lg ${isPlaying ? 'bg-bear shadow-bear/20' : 'bg-accent shadow-accent/20'}`}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
        </button>

        <button 
          onClick={() => nextStep(multiplier)}
          className="text-text-secondary hover:text-text-primary transition-all active:scale-75 p-1 hover:bg-bg-primary/40 rounded-full"
          title="Step Forward"
        >
          <SkipForward size={14} fill="currentColor" />
        </button>

        <div className="h-4 w-px bg-border mx-0.5" />

        <button 
          onClick={resetView}
          className="text-text-secondary hover:text-accent transition-all active:scale-75 p-1 hover:bg-bg-primary/40 rounded-full"
          title="Reset View"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </motion.div>
  );
};
