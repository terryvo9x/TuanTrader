import React from 'react';
import { useChartStore } from '../store/chartStore';
import { X, Check } from 'lucide-react';

interface IndicatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IndicatorModal: React.FC<IndicatorModalProps> = ({ isOpen, onClose }) => {
  const { showEMA, setShowEMA } = useChartStore();

  if (!isOpen) return null;

  const indicators = [
    { id: 'ema20', name: 'EMA 20', active: showEMA, toggle: () => setShowEMA(!showEMA) },
    { id: 'rsi', name: 'RSI (Coming Soon)', active: false, toggle: () => {} },
    { id: 'macd', name: 'MACD (Coming Soon)', active: false, toggle: () => {} },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-bg-secondary rounded-lg border border-border shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider">Indicators</h3>
          <button onClick={onClose} className="tv-button w-8 h-8">
            <X size={16} />
          </button>
        </div>
        
        <div className="p-2 max-h-[400px] overflow-y-auto">
          {indicators.map(ind => (
            <button 
              key={ind.id}
              onClick={ind.toggle}
              className="w-full flex items-center justify-between p-3 hover:bg-bg-primary rounded transition-colors group"
            >
              <span className={`text-xs font-bold ${ind.active ? 'text-accent' : 'text-text-secondary group-hover:text-text-primary'}`}>
                {ind.name}
              </span>
              {ind.active && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </div>
        
        <div className="p-4 bg-bg-primary border-t border-border flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
