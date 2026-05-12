import { useEffect } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { TopBar } from './7_system/layout/TopBar';
import { LeftToolbar } from './7_system/layout/LeftToolbar';
import { RightPanel } from './7_system/layout/RightPanel';
import { BottomPanel } from './7_system/layout/BottomPanel';
import { Chart } from './3_chart/Chart';
import { ReplayBar } from './7_system/layout/ReplayBar';
import { useReplayStore } from './7_system/store/replayStore';
import { useChartStore } from './7_system/store/chartStore';
import { useTradeStore } from './7_system/store/tradeStore';
import { useThemeStore } from './7_system/store/themeStore';

export default function App() {
  const isPlaying = useReplayStore(state => state.isPlaying);
  const nextStep = useReplayStore(state => state.nextStep);
  const speed = useReplayStore(state => state.speed);
  const timeframe = useChartStore(state => state.timeframe);
  const isDarkMode = useThemeStore(state => state.isDarkMode);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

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

  useEffect(() => {
    let frameId: number;
    let lastTime = 0;
    
    const loop = (time: number) => {
      if (isPlaying) {
        const delta = time - lastTime;
        const interval = 1000 / (speed * 2);
        
        if (delta >= interval) {
          nextStep(multiplier);
          lastTime = time;
        }
      }
      frameId = requestAnimationFrame(loop);
    };
    
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, nextStep, speed, multiplier]);

  // Hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          useReplayStore.getState().setIsPlaying(!useReplayStore.getState().isPlaying);
          break;
        case 'ArrowRight':
          e.preventDefault();
          useReplayStore.getState().nextStep(multiplier);
          break;
        case 'KeyB':
          // Quick Buy at current price
          const currentCandle = useReplayStore.getState().candles[useReplayStore.getState().currentIndex];
          if (currentCandle) {
            useTradeStore.getState().openPosition({
              type: 'BUY',
              entryPrice: currentCandle.close,
              entryTime: currentCandle.time,
              size: useReplayStore.getState().tradeAmount
            });
          }
          break;
        case 'KeyS':
          // Quick Sell at current price
          const currentCandleS = useReplayStore.getState().candles[useReplayStore.getState().currentIndex];
          if (currentCandleS) {
            useTradeStore.getState().openPosition({
              type: 'SELL',
              entryPrice: currentCandleS.close,
              entryTime: currentCandleS.time,
              size: useReplayStore.getState().tradeAmount
            });
          }
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [multiplier]);

  return (
    <div className="flex flex-col h-screen bg-bg-primary text-text-primary overflow-hidden font-sans">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <LeftToolbar />
        <div className="flex-1 flex overflow-hidden">
          <PanelGroup direction="horizontal">
            <Panel defaultSize={80} minSize={30}>
              <PanelGroup direction="vertical">
                <Panel defaultSize={75} minSize={20}>
                  <div className="w-full h-full relative bg-bg-primary">
                    <Chart />
                    <ReplayBar />
                  </div>
                </Panel>
                <PanelResizeHandle className="h-0.5 bg-border hover:bg-accent transition-colors cursor-row-resize" />
                <Panel defaultSize={25} minSize={5}>
                  <BottomPanel />
                </Panel>
              </PanelGroup>
            </Panel>
            <PanelResizeHandle className="w-0.5 bg-border hover:bg-accent transition-colors cursor-col-resize" />
            <Panel defaultSize={20} minSize={0}>
              <RightPanel />
            </Panel>
          </PanelGroup>
        </div>
      </div>
    </div>
  );
}
