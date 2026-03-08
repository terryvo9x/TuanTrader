import React from 'react';
import { MousePointer2, TrendingUp, Square, Type, Hash, Layers, Search, ArrowUpCircle, ArrowDownCircle, Trash2, MessageSquare, Minus } from 'lucide-react';
import { useChartStore, DrawingType } from '../store/chartStore';

export const LeftToolbar: React.FC = () => {
  const { showEMA, setShowEMA, activeTool, setActiveTool, clearDrawings } = useChartStore();
  
  const tools: { icon: any, label: string, type: DrawingType }[] = [
    { icon: MousePointer2, label: 'Cursor', type: 'cursor' },
    { icon: TrendingUp, label: 'Trendline', type: 'trendline' },
    { icon: Minus, label: 'Horizontal Line', type: 'hline' },
    { icon: Hash, label: 'Fibonacci', type: 'fibonacci' },
    { icon: Square, label: 'Rectangle', type: 'rectangle' },
    { icon: ArrowUpCircle, label: 'Long Position', type: 'long' },
    { icon: ArrowDownCircle, label: 'Short Position', type: 'short' },
    { icon: Type, label: 'Text', type: 'text' },
    { icon: MessageSquare, label: 'Callout', type: 'callout' },
  ];

  return (
    <div className="w-[48px] border-r border-border bg-bg-primary flex flex-col items-center py-3 gap-2 select-none">
      <button className="tv-button w-9 h-9 mb-1">
        <Search size={18} />
      </button>
      <div className="h-px w-6 bg-border/50 mb-1" />
      
      {tools.map((tool, i) => (
        <button 
          key={i}
          title={tool.label}
          onClick={() => setActiveTool(tool.type)}
          className={`tv-button w-9 h-9 ${activeTool === tool.type ? 'tv-button-active' : ''}`}
        >
          <tool.icon size={18} strokeWidth={activeTool === tool.type ? 2.5 : 2} />
        </button>
      ))}
      <div className="h-px w-6 bg-border/50 my-1" />
      <button 
        onClick={() => setShowEMA(!showEMA)}
        title="Indicators"
        className={`tv-button w-9 h-9 ${showEMA ? 'tv-button-active' : ''}`}
      >
        <Layers size={18} />
      </button>
      <button 
        onClick={clearDrawings}
        title="Clear All Drawings"
        className="tv-button w-9 h-9 hover:text-bear mt-auto"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
};
