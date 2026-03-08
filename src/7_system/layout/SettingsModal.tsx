import React from 'react';
import { useChartStore } from '../store/chartStore';
import { X } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { theme, setTheme } = useChartStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-bg-secondary rounded-lg border border-border shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider">Chart Settings</h3>
          <button onClick={onClose} className="tv-button w-8 h-8">
            <X size={16} />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <h4 className="text-[11px] font-bold text-text-secondary uppercase tracking-widest">Colors</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-text-secondary">Bull Candle</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="color" 
                    value={theme.bullColor} 
                    onChange={(e) => setTheme({ bullColor: e.target.value })}
                    className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono">{theme.bullColor}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs text-text-secondary">Bear Candle</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="color" 
                    value={theme.bearColor} 
                    onChange={(e) => setTheme({ bearColor: e.target.value })}
                    className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono">{theme.bearColor}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-text-secondary">Background</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="color" 
                    value={theme.backgroundColor} 
                    onChange={(e) => setTheme({ backgroundColor: e.target.value })}
                    className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono">{theme.backgroundColor}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-text-secondary">Grid</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="color" 
                    value={theme.gridColor} 
                    onChange={(e) => setTheme({ gridColor: e.target.value })}
                    className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono">{theme.gridColor}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-bg-primary border-t border-border flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded text-xs font-bold transition-colors"
          >
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
};
