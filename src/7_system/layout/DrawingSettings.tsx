import React from 'react';
import { useChartStore, Drawing } from '../store/chartStore';
import { Trash2, Type, Palette, Square, Minus, BringToFront, SendToBack } from 'lucide-react';

export const DrawingSettings: React.FC = () => {
  const { selectedDrawingId, drawings, updateDrawing, deleteDrawing, bringToFront, sendToBack } = useChartStore();
  
  const selectedDrawing = drawings.find(d => d.id === selectedDrawingId);
  
  if (!selectedDrawing) return null;

  const colors = ['#2962ff', '#089981', '#f23645', '#f59e0b', '#787b86', '#ffffff'];

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-bg-secondary border border-border rounded-lg shadow-2xl p-1.5 flex items-center gap-2 z-[100] animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center gap-1 px-1 border-r border-border mr-1">
        {colors.map(color => (
          <button
            key={color}
            onClick={() => updateDrawing(selectedDrawing.id, { color })}
            className={`w-5 h-5 rounded-full border border-white/10 transition-transform hover:scale-110 ${selectedDrawing.color === color ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg-secondary' : ''}`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>

      {(selectedDrawing.type === 'text' || selectedDrawing.type === 'callout') && (
        <div className="flex items-center gap-2 px-2 border-r border-border">
          <Type size={14} className="text-text-secondary" />
          <select 
            value={selectedDrawing.fontSize || 14}
            onChange={(e) => updateDrawing(selectedDrawing.id, { fontSize: Number(e.target.value) })}
            className="bg-bg-primary border border-border rounded text-[10px] px-1 py-0.5 outline-none"
          >
            {[10, 12, 14, 16, 18, 20, 24, 32].map(size => (
              <option key={size} value={size}>{size}px</option>
            ))}
          </select>
        </div>
      )}

      {(selectedDrawing.type === 'text' || selectedDrawing.type === 'callout' || selectedDrawing.type === 'rectangle' || selectedDrawing.type === 'long' || selectedDrawing.type === 'short') && (
        <div className="flex items-center gap-2 px-2 border-r border-border">
          <Palette size={14} className="text-text-secondary" />
          <input 
            type="color" 
            value={selectedDrawing.backgroundColor?.startsWith('rgba') ? '#2a2e39' : (selectedDrawing.backgroundColor || '#2a2e39')}
            onChange={(e) => updateDrawing(selectedDrawing.id, { backgroundColor: e.target.value })}
            className="w-4 h-4 bg-transparent border-none cursor-pointer"
            title="Background Color"
          />
        </div>
      )}

      {(selectedDrawing.type === 'rectangle' || selectedDrawing.type === 'long' || selectedDrawing.type === 'short' || selectedDrawing.type === 'callout') && (
        <div className="flex items-center gap-2 px-2 border-r border-border">
          <Square size={14} className="text-text-secondary" />
          <input 
            type="range" 
            min="0" 
            max="1" 
            step="0.1"
            value={selectedDrawing.opacity ?? 0.2}
            onChange={(e) => updateDrawing(selectedDrawing.id, { opacity: Number(e.target.value) })}
            className="w-16 accent-accent"
            title="Opacity"
          />
        </div>
      )}

      <div className="flex items-center gap-2 px-2 border-r border-border">
        <Minus size={14} className="text-text-secondary" />
        <select 
          value={selectedDrawing.lineWidth || 2}
          onChange={(e) => updateDrawing(selectedDrawing.id, { lineWidth: Number(e.target.value) })}
          className="bg-bg-primary border border-border rounded text-[10px] px-1 py-0.5 outline-none"
        >
          {[1, 2, 3, 4, 5].map(w => (
            <option key={w} value={w}>{w}px</option>
          ))}
        </select>
      </div>

      {selectedDrawing.type === 'fibonacci' && (
        <div className="flex flex-col gap-2 p-2 border-r border-border min-w-[200px]">
          <div className="text-[10px] font-bold text-text-secondary uppercase mb-1">Fibonacci Levels</div>
          <div className="grid grid-cols-1 gap-1 max-h-[200px] overflow-y-auto pr-1">
            {(selectedDrawing.settings?.levels || [
              { level: 0, color: selectedDrawing.color || '#787b86', enabled: true },
              { level: 0.236, color: selectedDrawing.color || '#787b86', enabled: true },
              { level: 0.382, color: selectedDrawing.color || '#787b86', enabled: true },
              { level: 0.5, color: selectedDrawing.color || '#787b86', enabled: true },
              { level: 0.618, color: selectedDrawing.color || '#787b86', enabled: true },
              { level: 0.786, color: selectedDrawing.color || '#787b86', enabled: true },
              { level: 1, color: selectedDrawing.color || '#787b86', enabled: true },
            ]).map((lvl: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between gap-2 bg-bg-primary/50 p-1 rounded">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={lvl.enabled}
                    onChange={(e) => {
                      const newLevels = [...(selectedDrawing.settings?.levels || [])];
                      if (newLevels.length === 0) {
                        // Initialize if empty
                        const defaults = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].map(l => ({ level: l, color: '#787b86', enabled: true }));
                        defaults[idx].enabled = e.target.checked;
                        updateDrawing(selectedDrawing.id, { settings: { ...selectedDrawing.settings, levels: defaults } });
                      } else {
                        newLevels[idx] = { ...newLevels[idx], enabled: e.target.checked };
                        updateDrawing(selectedDrawing.id, { settings: { ...selectedDrawing.settings, levels: newLevels } });
                      }
                    }}
                    className="accent-accent w-3 h-3"
                  />
                  <span className="text-[10px] text-text-primary w-8">{lvl.level}</span>
                </div>
                <input 
                  type="color" 
                  value={lvl.color.startsWith('rgba') ? '#787b86' : lvl.color} 
                  onChange={(e) => {
                    const newLevels = [...(selectedDrawing.settings?.levels || [])];
                    if (newLevels.length === 0) {
                      const defaults = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].map(l => ({ level: l, color: '#787b86', enabled: true }));
                      defaults[idx].color = e.target.value;
                      updateDrawing(selectedDrawing.id, { settings: { ...selectedDrawing.settings, levels: defaults } });
                    } else {
                      newLevels[idx] = { ...newLevels[idx], color: e.target.value };
                      updateDrawing(selectedDrawing.id, { settings: { ...selectedDrawing.settings, levels: newLevels } });
                    }
                  }}
                  className="w-4 h-4 bg-transparent border-none cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1 px-1 border-r border-border">
        <button 
          onClick={() => bringToFront(selectedDrawing.id)}
          className="p-1.5 text-text-secondary hover:text-accent transition-colors"
          title="Bring to Front"
        >
          <BringToFront size={16} />
        </button>
        <button 
          onClick={() => sendToBack(selectedDrawing.id)}
          className="p-1.5 text-text-secondary hover:text-accent transition-colors"
          title="Send to Back"
        >
          <SendToBack size={16} />
        </button>
      </div>

      <button 
        onClick={() => deleteDrawing(selectedDrawing.id)}
        className="p-1.5 text-text-secondary hover:text-bear transition-colors"
        title="Delete"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
};
