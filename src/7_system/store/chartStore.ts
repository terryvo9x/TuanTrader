import { create } from 'zustand';

export type DrawingType = 'cursor' | 'trendline' | 'rectangle' | 'fibonacci' | 'text' | 'long' | 'short' | 'callout' | 'hline' | 'measure';

export interface Drawing {
  id: string;
  type: DrawingType;
  points: { x: number; y: number; time?: number; price?: number; index?: number }[];
  color?: string;
  backgroundColor?: string;
  fontSize?: number;
  text?: string;
  lineWidth?: number;
  opacity?: number;
  settings?: any;
  status?: 'PENDING' | 'OPEN' | 'CLOSED';
  pnl?: number;
  positionId?: string;
}

export interface ChartTheme {
  bullColor: string;
  bearColor: string;
  backgroundColor: string;
  gridColor: string;
  textColor: string;
  accentColor: string;
}

interface ChartState {
  showEMA: boolean;
  setShowEMA: (show: boolean) => void;
  
  timeframe: string;
  setTimeframe: (tf: string) => void;
  
  activeTool: DrawingType;
  setActiveTool: (tool: DrawingType) => void;
  
  selectedDrawingId: string | null;
  setSelectedDrawingId: (id: string | null) => void;
  
  drawings: Drawing[];
  addDrawing: (drawing: Drawing) => void;
  updateDrawing: (id: string, drawing: Partial<Drawing>) => void;
  deleteDrawing: (id: string) => void;
  clearDrawings: () => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  
  theme: ChartTheme;
  setTheme: (theme: Partial<ChartTheme>) => void;

  // Trade Modal state for Long/Short double click
  tradeModal: {
    isOpen: boolean;
    type: 'BUY' | 'SELL';
    entry: number;
    sl: number;
    tp: number;
  } | null;
  setTradeModal: (modal: ChartState['tradeModal']) => void;
}

export const useChartStore = create<ChartState>((set) => ({
  showEMA: true,
  setShowEMA: (show) => set({ showEMA: show }),
  
  timeframe: '15m',
  setTimeframe: (tf) => set({ timeframe: tf }),
  
  activeTool: 'cursor',
  setActiveTool: (tool) => set({ activeTool: tool }),
  
  selectedDrawingId: null,
  setSelectedDrawingId: (id) => set({ selectedDrawingId: id }),
  
  drawings: [],
  addDrawing: (drawing) => set((state) => ({ drawings: [...state.drawings, drawing] })),
  updateDrawing: (id, updated) => set((state) => ({
    drawings: state.drawings.map(d => d.id === id ? { ...d, ...updated } : d)
  })),
  deleteDrawing: (id) => set((state) => ({
    drawings: state.drawings.filter(d => d.id !== id),
    selectedDrawingId: state.selectedDrawingId === id ? null : state.selectedDrawingId
  })),
  clearDrawings: () => set({ drawings: [], selectedDrawingId: null }),
  bringToFront: (id) => set((state) => {
    const drawing = state.drawings.find(d => d.id === id);
    if (!drawing) return state;
    return {
      drawings: [...state.drawings.filter(d => d.id !== id), drawing]
    };
  }),
  sendToBack: (id) => set((state) => {
    const drawing = state.drawings.find(d => d.id === id);
    if (!drawing) return state;
    return {
      drawings: [drawing, ...state.drawings.filter(d => d.id !== id)]
    };
  }),
  
  theme: {
    bullColor: '#089981',
    bearColor: '#f23645',
    backgroundColor: '#ffffff',
    gridColor: '#f0f3fa',
    textColor: '#131722',
    accentColor: '#2962ff',
  },
  setTheme: (newTheme) => set((state) => ({ theme: { ...state.theme, ...newTheme } })),

  tradeModal: null,
  setTradeModal: (modal) => set({ tradeModal: modal }),
}));
