import React from 'react';
import { MousePointer2, TrendingUp, Square, Type, Hash, Layers, Search, ArrowUpCircle, ArrowDownCircle, Trash2, MessageSquare, Minus, Ruler } from 'lucide-react';
import { useChartStore, DrawingType } from '../store/chartStore';

export const LeftToolbar: React.FC = () => {
  const showEMA = useChartStore(state => state.showEMA);
  const setShowEMA = useChartStore(state => state.setShowEMA);
  const activeTool = useChartStore(state => state.activeTool);
  const setActiveTool = useChartStore(state => state.setActiveTool);
  const clearDrawings = useChartStore(state => state.clearDrawings);
  
  const tools: { icon: any, label: string, type: DrawingType }[] = [
    { icon: MousePointer2, label: 'Cursor', type: 'cursor' },
    { icon: TrendingUp, label: 'Trendline', type: 'trendline' },
    { icon: Minus, label: 'Horizontal Line', type: 'hline' },
    { icon: Hash, label: 'Fibonacci', type: 'fibonacci' },
    { icon: Square, label: 'Rectangle', type: 'rectangle' },
    { icon: Ruler, label: 'Measure', type: 'measure' },
    { icon: ArrowUpCircle, label: 'Long Position', type: 'long' },
    { icon: ArrowDownCircle, label: 'Short Position', type: 'short' },
    { icon: Type, label: 'Text', type: 'text' },
    { icon: MessageSquare, label: 'Callout', type: 'callout' },
  ];

  return (
    <div className="w-[48px] border-r border-border bg-bg-primary/80 backdrop-blur-md flex flex-col items-center py-4 gap-2 select-none z-50">
      <button className="tv-button w-9 h-9 mb-2 hover:bg-bg-secondary rounded-lg transition-all active:scale-90">
        <Search size={18} className="text-text-secondary" />
      </button>
      <div className="h-px w-6 bg-border mb-2" />
      
      {tools.map((tool, i) => (
        <button 
          key={i}
          title={tool.label}
          onClick={() => setActiveTool(tool.type)}
          className={`tv-button w-9 h-9 rounded-lg transition-all active:scale-90 ${activeTool === tool.type ? 'bg-accent text-white shadow-lg shadow-accent/20' : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary'}`}
        >
          <tool.icon size={18} strokeWidth={activeTool === tool.type ? 2.5 : 2} />
        </button>
      ))}
      <div className="h-px w-6 bg-border my-2" />
      <button 
        onClick={() => setShowEMA(!showEMA)}
        title="Indicators"
        className={`tv-button w-9 h-9 rounded-lg transition-all active:scale-90 ${showEMA ? 'bg-accent/10 text-accent border border-accent/20' : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary'}`}
      >
        <Layers size={18} />
      </button>
      <button 
        onClick={clearDrawings}
        title="Clear All Drawings"
        className="tv-button w-9 h-9 hover:text-bear hover:bg-bear/10 rounded-lg mt-auto transition-all active:scale-90"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
};
