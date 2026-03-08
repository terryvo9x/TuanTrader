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

export default function App() {
  const { isPlaying, nextStep, speed, candles, currentIndex } = useReplayStore();
  const { timeframe } = useChartStore();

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
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        nextStep(multiplier);
      }, 1000 / (speed * 2)); // Faster speed scaling
    }
    return () => clearInterval(interval);
  }, [isPlaying, nextStep, speed, multiplier]);

  return (
    <div className="flex flex-col h-screen bg-[#131722] text-[#d1d4dc] overflow-hidden font-sans">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <LeftToolbar />
        <div className="flex-1 flex overflow-hidden">
          <PanelGroup direction="horizontal">
            <Panel defaultSize={80} minSize={30}>
              <PanelGroup direction="vertical">
                <Panel defaultSize={75} minSize={20}>
                  <div className="w-full h-full relative bg-[#131722]">
                    <Chart />
                    <ReplayBar />
                  </div>
                </Panel>
                <PanelResizeHandle className="h-0.5 bg-white/5 hover:bg-accent transition-colors cursor-row-resize" />
                <Panel defaultSize={25} minSize={5}>
                  <BottomPanel />
                </Panel>
              </PanelGroup>
            </Panel>
            <PanelResizeHandle className="w-0.5 bg-white/5 hover:bg-accent transition-colors cursor-col-resize" />
            <Panel defaultSize={20} minSize={0}>
              <RightPanel />
            </Panel>
          </PanelGroup>
        </div>
      </div>
    </div>
  );
}
