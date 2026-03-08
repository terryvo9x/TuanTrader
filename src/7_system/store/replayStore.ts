import { create } from 'zustand';
import { Candle } from '../../2_data/timeSeries';

interface ReplayState {
  candles: Candle[];
  currentIndex: number;
  isPlaying: boolean;
  speed: number;
  tradeAmount: number;
  
  setCandles: (candles: Candle[]) => void;
  setCurrentIndex: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setTradeAmount: (amount: number) => void;
  nextStep: (step?: number) => void;
  prevStep: (step?: number) => void;
}

export const useReplayStore = create<ReplayState>((set) => ({
  candles: [],
  currentIndex: 0,
  isPlaying: false,
  speed: 1,
  tradeAmount: 100,
  
  setCandles: (candles) => set({ 
    candles, 
    currentIndex: candles.length > 0 ? Math.min(100, candles.length - 1) : 0 
  }),
  setCurrentIndex: (index) => set({ currentIndex: index }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setSpeed: (speed) => set({ speed }),
  setTradeAmount: (tradeAmount) => set({ tradeAmount }),
  
  nextStep: (step = 1) => set((state) => {
    if (state.candles.length === 0) return { currentIndex: 0 };
    return { 
      currentIndex: Math.min(state.currentIndex + step, state.candles.length - 1) 
    };
  }),
  prevStep: (step = 1) => set((state) => ({ 
    currentIndex: Math.max(0, state.currentIndex - step) 
  })),
}));
