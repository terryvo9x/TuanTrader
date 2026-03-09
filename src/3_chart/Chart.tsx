import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useReplayStore } from '../7_system/store/replayStore';
import { useChartStore, Drawing } from '../7_system/store/chartStore';
import { useTradeStore, OrderType } from '../7_system/store/tradeStore';
import { useThemeStore } from '../7_system/store/themeStore';
import { dataManager } from '../2_data/DataManager';
import { DrawingSettings } from '../7_system/layout/DrawingSettings';
import { CalloutUI } from '../components/CalloutUI';

// Modular imports
import { ScaleManager } from './modules/state/ScaleManager';
import { GridRenderer } from './modules/rendering/GridRenderer';
import { CandleRenderer } from './modules/rendering/CandleRenderer';
import { DrawingRenderer } from './modules/rendering/DrawingRenderer';
import { HitTestEngine, HitResult } from './modules/interaction/HitTestEngine';
import { DragManager } from './modules/interaction/DragManager';
import { TimeScaleConverter } from './modules/state/TimeScaleConverter';

import { TradeRenderer } from './modules/rendering/TradeRenderer';
import { ViewportManager } from './modules/state/ViewportManager';
import { IndicatorRenderer } from './modules/rendering/IndicatorRenderer';

// Chart component for rendering trading data
export const Chart: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const candleCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const crosshairCanvasRef = useRef<HTMLCanvasElement>(null);
  
  const { candles: m1Candles, currentIndex, tradeAmount, isPlaying } = useReplayStore();
  const { 
    showEMA, activeTool, setActiveTool, drawings, addDrawing, updateDrawing,
    selectedDrawingId, setSelectedDrawingId, timeframe, setTradeModal 
  } = useChartStore();
  const { isDarkMode } = useThemeStore();

  const theme = useMemo(() => ({
    bullColor: '#089981',
    bearColor: '#f23645',
    backgroundColor: isDarkMode ? '#131722' : '#ffffff',
    gridColor: isDarkMode ? '#1e222d' : '#f0f3fa',
    textColor: isDarkMode ? '#d1d4dc' : '#131722',
    accentColor: '#2962ff',
  }), [isDarkMode]);

  // Update DataManager with M1 candles
  useEffect(() => {
    dataManager.setM1Candles(m1Candles);
  }, [m1Candles]);

  // Aggregate candles - Using DataManager cache
  const candles = useMemo(() => {
    dataManager.setM1Candles(m1Candles);
    return dataManager.getCandles(timeframe);
  }, [m1Candles, timeframe]);
  
  const adjustedIndex = useMemo(() => {
    const ratio = candles.length > 0 ? m1Candles.length / candles.length : 1;
    return Math.floor(currentIndex / ratio);
  }, [currentIndex, m1Candles.length, candles.length]);

  const visibleCandles = useMemo(() => candles.slice(0, adjustedIndex + 1), [candles, adjustedIndex]);

  // Memoize EMA data
  const emaData = useMemo(() => {
    if (candles.length === 0) return [];
    const period = 20;
    const k = 2 / (period + 1);
    const result: number[] = new Array(candles.length);
    let ema = candles[0].close;
    for (let i = 0; i < candles.length; i++) {
      ema = candles[i].close * k + ema * (1 - k);
      result[i] = ema;
    }
    return result;
  }, [candles]);

  // Viewport state
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  // Viewport state - Move high-frequency values to Ref for performance
  const [viewState, setViewState] = useState({
    autoScale: true,
    autoScroll: true,
    rightIndex: 0,
  });

  const viewStateRef = useRef({
    scaleX: 10, // pixels per candle
    scaleY: 1,  // vertical scale multiplier
    offsetX: 0, // scroll offset in pixels
    offsetY: 0, // vertical scroll offset in pixels
  });

  // Track previous timeframe and candles to handle transitions
  const prevTimeframeRef = useRef(timeframe);
  const prevCandlesRef = useRef(candles);

  // Dirty flags for each layer
  const dirtyFlags = useRef({
    bg: true,
    candles: true,
    drawing: true,
    overlay: true,
    crosshair: true
  });

  const markDirty = useCallback((layer: 'bg' | 'candles' | 'drawing' | 'overlay' | 'crosshair' | 'all' = 'all') => {
    if (layer === 'all') {
      dirtyFlags.current.bg = true;
      dirtyFlags.current.candles = true;
      dirtyFlags.current.drawing = true;
      dirtyFlags.current.overlay = true;
      dirtyFlags.current.crosshair = true;
    } else {
      dirtyFlags.current[layer] = true;
    }
  }, []);

  useEffect(() => {
    markDirty('all');
  }, [viewState, dimensions, visibleCandles, drawings, selectedDrawingId, theme, showEMA, markDirty, emaData]);

  useEffect(() => {
    const chartWidth = dimensions.width - 50;
    if (chartWidth <= 0) return;

    // Handle timeframe change or data replacement
    if (prevTimeframeRef.current !== timeframe || prevCandlesRef.current !== candles) {
      if (viewState.autoScroll) {
        // In auto-scroll mode, just jump to the new adjustedIndex
        const newOffsetX = Math.max(0, adjustedIndex * viewStateRef.current.scaleX - chartWidth + 100);
        viewStateRef.current.offsetX = newOffsetX;
        setViewState(prev => ({ ...prev, rightIndex: adjustedIndex }));
      } else {
        // In manual mode, try to keep the same time at the same screen position
        const oldRightIndex = (chartWidth + viewStateRef.current.offsetX) / viewStateRef.current.scaleX;
        const oldRightTime = prevCandlesRef.current[Math.floor(oldRightIndex)]?.time || 
                             prevCandlesRef.current[prevCandlesRef.current.length - 1]?.time;
        
        if (oldRightTime) {
          const newRightIndex = candles.findIndex(c => c.time >= oldRightTime);
          const targetIndex = newRightIndex === -1 ? candles.length - 1 : newRightIndex;
          const newOffsetX = targetIndex * viewStateRef.current.scaleX - chartWidth + 100;
          viewStateRef.current.offsetX = Math.max(0, newOffsetX);
          setViewState(prev => ({ ...prev, rightIndex: adjustedIndex }));
        }
      }
      prevTimeframeRef.current = timeframe;
      prevCandlesRef.current = candles;
      markDirty('all');
    }
  }, [timeframe, candles, adjustedIndex, dimensions.width, viewState.autoScroll, markDirty]);

  useEffect(() => {
    if (viewState.autoScroll) {
      const chartWidth = dimensions.width - 50;
      const newOffsetX = Math.max(0, adjustedIndex * viewStateRef.current.scaleX - chartWidth + 100);
      if (Math.abs(viewStateRef.current.offsetX - newOffsetX) > 0.1 || viewState.rightIndex !== adjustedIndex) {
        viewStateRef.current.offsetX = newOffsetX;
        setViewState(prev => ({ ...prev, rightIndex: adjustedIndex }));
        markDirty('all');
      }
    }
  }, [adjustedIndex, dimensions.width, viewState.autoScroll, viewState.rightIndex, markDirty]);

  const [isDragging, setIsDragging] = useState(false);
  const [isScalingY, setIsScalingY] = useState(false);
  const [isScalingX, setIsScalingX] = useState(false);
  const [draggingHandle, setDraggingHandle] = useState<{ drawingId: string; handleType: string } | null>(null);

  const { updatePnL, positions, openPosition, updatePosition, closePosition } = useTradeStore();

  const currentCandle = m1Candles[currentIndex];

  const anchorIdx = viewState.rightIndex;

  // Scale Manager - Maintain a single instance and update it
  const scaleManagerRef = useRef<ScaleManager>(new ScaleManager({
    width: 0, height: 0, paddingTop: 20, paddingBottom: 40,
    priceRange: { min: 0, max: 100 }, candleWidth: 10, offsetX: 0, offsetY: 0,
    rightIndex: 0, chartWidth: 0, chartHeight: 0
  }));

  const updateScaleManager = useCallback(() => {
    const chartWidth = dimensions.width - 50;
    const chartHeight = dimensions.height - 60;
    if (chartWidth <= 0 || chartHeight <= 0) return;

    let min = Infinity;
    let max = -Infinity;
    
    const { scaleX, scaleY, offsetX, offsetY } = viewStateRef.current;
    const calcStartIndex = Math.max(0, Math.floor(offsetX / scaleX));
    const calcEndIndex = Math.min(visibleCandles.length - 1, Math.ceil((chartWidth + offsetX) / scaleX));

    for (let i = calcStartIndex; i <= calcEndIndex; i++) {
      const c = visibleCandles[i];
      if (c && !isNaN(c.low) && !isNaN(c.high)) {
        if (c.low < min) min = c.low;
        if (c.high > max) max = c.high;
      }
    }
    
    if (min === Infinity || isNaN(min) || isNaN(max)) { min = 0; max = 100; }
    const center = (max + min) / 2;
    const range = Math.max(0.00001, (max - min) / scaleY);
    const padding = range * 0.15;
    
    scaleManagerRef.current.updateConfig({
      width: dimensions.width,
      height: dimensions.height,
      priceRange: { 
        min: center - range / 2 - padding, 
        max: center + range / 2 + padding 
      },
      candleWidth: scaleX,
      offsetX: offsetX,
      offsetY: viewState.autoScale ? 0 : offsetY,
      rightIndex: viewState.rightIndex,
      chartWidth: chartWidth,
      chartHeight: chartHeight
    });
  }, [dimensions, visibleCandles, viewState.autoScale, viewState.rightIndex]);

  const scaleManager = scaleManagerRef.current;

  const timeToIndex = useMemo(() => {
    const map = new Map<number, number>();
    visibleCandles.forEach((c, i) => {
      map.set(c.time, i);
    });
    return map;
  }, [visibleCandles]);

  const priceRange = useMemo(() => {
    const min = scaleManager.getPrice(dimensions.height - 20);
    const max = scaleManager.getPrice(0);
    return { min, max };
  }, [scaleManager, dimensions.height]);

  const getX = (idx: number) => scaleManager.getX(idx);
  const getY = (p: number) => scaleManager.getY(p);
  const getPrice = (y: number) => scaleManager.getPrice(y);
  const getIndex = (x: number) => scaleManager.getIndex(x);

  useEffect(() => {
    if (currentCandle) {
      updatePnL(currentCandle);
    }
  }, [currentCandle, updatePnL]);

  useEffect(() => {
    const handleReset = () => {
      viewStateRef.current.scaleX = 10;
      viewStateRef.current.scaleY = 1;
      viewStateRef.current.offsetX = 0;
      viewStateRef.current.offsetY = 0;
      setViewState({ 
        autoScale: true, 
        autoScroll: true, 
        rightIndex: candles.length - 1 
      });
      markDirty('all');
    };
    const handleScreenshot = () => {
      if (!crosshairCanvasRef.current) return;
      const dataUrl = crosshairCanvasRef.current.toDataURL('image/png');
      const tradeInfo = {
        positions: useTradeStore.getState().positions,
        history: useTradeStore.getState().history,
        balance: useTradeStore.getState().balance,
        equity: useTradeStore.getState().equity,
        timestamp: Date.now()
      };
      
      const screenshotData = {
        image: dataUrl,
        info: tradeInfo
      };
      
      const existing = JSON.parse(localStorage.getItem('trade_screenshots') || '[]');
      existing.push(screenshotData);
      localStorage.setItem('trade_screenshots', JSON.stringify(existing));
      
      const blob = new Blob([JSON.stringify(screenshotData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trade_screenshot_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      alert('Screenshot and trade data saved to LocalStorage and downloaded as JSON!');
    };
    window.addEventListener('reset-chart-view', handleReset);
    window.addEventListener('trigger-screenshot', handleScreenshot);
    return () => {
      window.removeEventListener('reset-chart-view', handleReset);
      window.removeEventListener('trigger-screenshot', handleScreenshot);
    };
  }, [adjustedIndex]);

  const [currentDrawing, setCurrentDrawing] = useState<Drawing | null>(null);
  const [draggingPoint, setDraggingPoint] = useState<{ drawingId: string, pointIndex: number } | null>(null);
  const [draggingPosition, setDraggingPosition] = useState<{ id: string; type: 'entry' | 'sl' | 'tp' } | null>(null);
  const [draggingDrawing, setDraggingDrawing] = useState<{ 
    drawingId: string; 
    startPoints: { x: number; y: number; time?: number; price?: number; index?: number }[]; 
    moveWhole?: boolean 
  } | null>(null);
  
  // Use refs for mouse positions to avoid unnecessary re-renders
  const mousePosRef = useRef({ x: 0, y: 0 });
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  
  const [quickTradeDrawing, setQuickTradeDrawing] = useState<Drawing | null>(null);
  const [showTradeConfirm, setShowTradeConfirm] = useState(false);
  const [tradeParams, setTradeParams] = useState<{ type: OrderType, entry: number, sl: number, tp: number } | null>(null);
  
  const [textInput, setTextInput] = useState<{ x: number, y: number, time: number, price: number, drawingId?: string } | null>(null);
  const [textInputValue, setTextInputValue] = useState('');
  
  const [measurement, setMeasurement] = useState<{
    start: { x: number; y: number; time: number; price: number; index: number };
    end: { x: number; y: number; time: number; price: number; index: number };
  } | null>(null);

  useEffect(() => {
    if (activeTool !== 'measure') {
      setMeasurement(null);
    }
  }, [activeTool]);

  // Render Loop
  const render = useCallback(() => {
    const { width, height } = dimensions;
    if (width <= 0 || height <= 0) return;
    const chartWidth = width - 50;
    const chartHeight = height - 30;

    // Update scale manager before rendering
    updateScaleManager();

    // Calculate indices for current frame
    const { offsetX, scaleX } = viewStateRef.current;
    const startIndex = ViewportManager.getStartIndex(offsetX, scaleX);
    const endIndex = ViewportManager.getEndIndex(width, offsetX, scaleX, visibleCandles.length);

    // 1. Background & Grid Layer
    if (dirtyFlags.current.bg) {
      const ctx = bgCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = theme.backgroundColor;
        ctx.fillRect(0, 0, width, height);
        if (visibleCandles.length > 0) {
          GridRenderer.draw(ctx, dimensions, theme, scaleManager, visibleCandles, {
            scaleX: viewStateRef.current.scaleX,
            scaleY: viewStateRef.current.scaleY,
            offsetX: viewStateRef.current.offsetX,
            offsetY: viewStateRef.current.offsetY
          });
        }
        dirtyFlags.current.bg = false;
      }
    }

    // 2. Candles Layer (Candles & Indicators)
    if (dirtyFlags.current.candles || isPlaying) {
      const ctx = candleCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        
        // Draw Watermark
        ctx.save();
        ctx.font = 'bold 48px sans-serif';
        ctx.fillStyle = theme.textColor;
        ctx.globalAlpha = 0.03;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.translate(chartWidth / 2, chartHeight / 2);
        ctx.rotate(-Math.PI / 4);
        ctx.fillText('TUANTRADER', 0, 0);
        ctx.restore();

        if (visibleCandles.length > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, chartWidth, chartHeight);
          ctx.clip();
          
          // Draw historical candles
          CandleRenderer.draw(ctx, visibleCandles, startIndex, endIndex, theme, scaleManager, viewStateRef.current.scaleX);
          
          // Draw "forming" candle if in replay mode and not at the very end
          if (isPlaying && currentIndex < m1Candles.length - 1) {
            const formingCandle = m1Candles[currentIndex];
            const fIdx = adjustedIndex; // The index where the forming candle is
            if (fIdx >= startIndex && fIdx <= endIndex) {
              // We already drew the candle at adjustedIndex in visibleCandles.
              // But visibleCandles[adjustedIndex] is aggregated.
              // To make it "smooth", we could potentially animate the last candle's close.
            }
          }

          if (showEMA) {
            IndicatorRenderer.drawEMA(ctx, emaData, startIndex, endIndex, theme, scaleManager);
          }
          ctx.restore();
        } else {
          ctx.fillStyle = theme.textColor;
          ctx.globalAlpha = 0.5;
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('No data loaded. Click the database icon or upload a CSV to start.', width / 2, height / 2);
          ctx.globalAlpha = 1.0;
        }
        dirtyFlags.current.candles = false;
      }
    }

    // 3. Drawing Layer
    if (dirtyFlags.current.drawing) {
      const ctx = drawingCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, chartWidth, chartHeight);
        ctx.clip();
        const allDrawings = currentDrawing ? [...drawings, currentDrawing] : drawings;
        DrawingRenderer.draw(ctx, allDrawings, scaleManager, candles, timeframe, selectedDrawingId, theme);
        ctx.restore();
        dirtyFlags.current.drawing = false;
      }
    }

        // 4. Overlay Layer (Labels, Active Positions, Price Line)
    if (dirtyFlags.current.overlay || isPlaying) {
      const ctx = overlayCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        
        // Draw Current Price Line
        if (visibleCandles.length > 0) {
          const lastCandle = visibleCandles[visibleCandles.length - 1];
          const price = lastCandle.close;
          const py = getY(price);
          
          if (py >= 0 && py <= chartHeight) {
            ctx.save();
            ctx.setLineDash([2, 2]);
            ctx.strokeStyle = lastCandle.close >= lastCandle.open ? theme.bullColor : theme.bearColor;
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.moveTo(0, py);
            ctx.lineTo(chartWidth, py);
            ctx.stroke();
            
            // Price Tag
            ctx.globalAlpha = 1.0;
            ctx.fillStyle = lastCandle.close >= lastCandle.open ? theme.bullColor : theme.bearColor;
            ctx.fillRect(chartWidth, py - 10, 50, 20);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(price.toFixed(5), chartWidth + 4, py + 4);
            ctx.restore();
          }
        }

        TradeRenderer.draw(ctx, positions, scaleManager, theme, chartWidth, chartHeight);
        dirtyFlags.current.overlay = false;
      }
    }

    // 5. Crosshair Layer
    if (dirtyFlags.current.crosshair) {
      const ctx = crosshairCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        const mPos = mousePosRef.current;
        if (mPos.x > 0 && mPos.x < chartWidth && mPos.y > 0 && mPos.y < chartHeight) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = theme.backgroundColor === '#ffffff' ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(mPos.x, 0); ctx.lineTo(mPos.x, chartHeight);
          ctx.moveTo(0, mPos.y); ctx.lineTo(chartWidth, mPos.y);
          ctx.stroke();
          ctx.setLineDash([]);

          const price = getPrice(mPos.y);
          ctx.fillStyle = theme.textColor;
          ctx.fillRect(width - 50, mPos.y - 10, 50, 20);
          ctx.fillStyle = theme.backgroundColor;
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(price.toFixed(5), width - 48, mPos.y + 4);
        }

        // Draw Measurement
        if (measurement) {
          const { start, end } = measurement;
          const startX = getX(start.index);
          const startY = getY(start.price);
          const endX = getX(end.index);
          const endY = getY(end.price);

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, chartWidth, chartHeight);
          ctx.clip();

          // Draw box
          ctx.fillStyle = 'rgba(41, 98, 255, 0.1)';
          ctx.strokeStyle = '#2962ff';
          ctx.lineWidth = 1;
          ctx.fillRect(Math.min(startX, endX), Math.min(startY, endY), Math.abs(endX - startX), Math.abs(endY - startY));
          ctx.strokeRect(Math.min(startX, endX), Math.min(startY, endY), Math.abs(endX - startX), Math.abs(endY - startY));

          // Draw line
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // Calculate stats
          const bars = Math.abs(end.index - start.index);
          const diffTime = Math.abs(end.time - start.time);
          const days = Math.floor(diffTime / (24 * 60 * 60 * 1000));
          const hours = Math.floor((diffTime % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
          const mins = Math.floor((diffTime % (60 * 60 * 1000)) / (60 * 1000));
          
          let timeStr = '';
          if (days > 0) timeStr += `${days}d `;
          if (hours > 0 || days > 0) timeStr += `${hours}h `;
          timeStr += `${mins}m`;

          const priceDiff = end.price - start.price;
          const percentDiff = (priceDiff / start.price) * 100;

          // Draw label
          const labelX = (startX + endX) / 2;
          const labelY = Math.min(startY, endY) - 10;
          
          ctx.fillStyle = '#2962ff';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          const infoText = `${bars} bars, ${timeStr} (${percentDiff.toFixed(2)}%)`;
          const textWidth = ctx.measureText(infoText).width;
          
          ctx.fillRect(labelX - textWidth / 2 - 5, labelY - 15, textWidth + 10, 20);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(infoText, labelX, labelY);
          
          ctx.restore();
        }

        dirtyFlags.current.crosshair = false;
      }
    }
  }, [dimensions, theme, visibleCandles, viewState.autoScale, viewState.rightIndex, showEMA, drawings, currentDrawing, selectedDrawingId, positions, getPrice, emaData, isPlaying, timeToIndex, getY, updateScaleManager]);

  // Optimized render loop
  const renderRef = useRef(render);
  useEffect(() => {
    renderRef.current = render;
  }, [render]);

  useEffect(() => {
    let frameId: number;
    const loop = () => {
      renderRef.current();
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, []);

  // Resize handler
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Mouse Events
  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = crosshairCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    lastMousePosRef.current = { x, y };

    // Check if clicking on price axis
    if (x > dimensions.width - 50) {
      setIsScalingY(true);
      return;
    }

    // Check if clicking on time axis
    if (y > dimensions.height - 30) {
      setIsScalingX(true);
      return;
    }

    setIsDragging(true);

    const price = getPrice(y);
    const index = getIndex(x);
    const candle = visibleCandles[index];

    // Check for position line dragging or X button click
    for (const pos of positions) {
      const entryY = getY(pos.entryPrice);
      const slY = pos.sl ? getY(pos.sl) : -100;
      const tpY = pos.tp ? getY(pos.tp) : -100;

      // Check X button for Entry
      const labelH = 18;
      const labelY = entryY - labelH / 2;
      const chartWidth = dimensions.width - 50;
      
      // Approximate label dimensions (same as in TradeRenderer)
      const labelText = `Entry: ${pos.entryPrice.toFixed(5)}`;
      const pnlText = pos.pnl !== undefined ? `${pos.pnl >= 0 ? '+' : ''}$${pos.pnl.toFixed(2)}` : '';
      const ctx = crosshairCanvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.font = '11px sans-serif';
        const nameWidth = ctx.measureText(labelText).width;
        const pnlWidth = pnlText ? ctx.measureText(pnlText).width + 10 : 0;
        const xButtonWidth = 20;
        const labelW = nameWidth + pnlWidth + xButtonWidth + 15;
        const labelX = chartWidth - labelW - 5;
        const xButtonX = labelX + nameWidth + 10 + pnlWidth + 5;

        if (x >= xButtonX && x <= xButtonX + xButtonWidth && y >= labelY && y <= labelY + labelH) {
          const { closePosition } = useTradeStore.getState();
          closePosition(pos.id, currentCandle.close, currentCandle.time);
          markDirty('overlay');
          return;
        }
      }

      if (Math.abs(y - entryY) < 12) {
        setDraggingPosition({ id: pos.id, type: 'entry' });
        return;
      }
      if (Math.abs(y - slY) < 12) {
        setDraggingPosition({ id: pos.id, type: 'sl' });
        return;
      }
      if (Math.abs(y - tpY) < 12) {
        setDraggingPosition({ id: pos.id, type: 'tp' });
        return;
      }
    }

    if (activeTool === 'measure') {
      if (candle) {
        setMeasurement({
          start: { x, y, time: candle.time, price, index },
          end: { x, y, time: candle.time, price, index }
        });
      }
      return;
    }

    if (activeTool === 'cursor') {
      const ctx = crosshairCanvasRef.current?.getContext('2d');
      if (!ctx) return;

      const hit = HitTestEngine.test(x, y, drawings, scaleManager, candles, timeframe, ctx, selectedDrawingId);
      
      if (hit) {
        setSelectedDrawingId(hit.drawingId);
        markDirty('drawing');
        const drawing = drawings.find(d => d.id === hit.drawingId);
        if (!drawing) return;

        if (hit.type === 'handle') {
          setDraggingHandle({ drawingId: hit.drawingId, handleType: hit.handleType! });
        } else if (hit.type === 'point') {
          setDraggingPoint({ drawingId: hit.drawingId, pointIndex: hit.pointIndex! });
        } else {
          setDraggingDrawing({ 
            drawingId: hit.drawingId, 
            moveWhole: drawing.type !== 'callout',
            startPoints: drawing.points.map(p => {
              const fIdx = TimeScaleConverter.getFractionalIndex(p.time!, candles, timeframe);
              return { 
                ...p, 
                x: fIdx !== undefined ? getX(fIdx) : 0, 
                y: getY(p.price!) 
              };
            }) 
          });
        }
        return;
      }
      setSelectedDrawingId(null);
      markDirty('drawing');
    } else if (candle) {
      if (activeTool === 'hline') {
        const newDrawing: Drawing = {
          id: Date.now().toString(),
          type: 'hline',
          points: [{ x, y, time: candle.time, price, index: getIndex(x) }],
          color: '#2962ff',
          lineWidth: 2
        };
        addDrawing(newDrawing);
        setActiveTool('cursor');
        setSelectedDrawingId(newDrawing.id);
        markDirty('drawing');
      } else if (activeTool === 'text') {
        setTextInput({ x, y, time: candle.time, price });
        setActiveTool('cursor');
      } else if (activeTool === 'callout') {
        if (!currentDrawing) {
          setCurrentDrawing({
            id: Date.now().toString(),
            type: 'callout',
            points: [{ x, y, time: candle.time, price }],
            color: '#2962ff',
            backgroundColor: 'rgba(41, 98, 255, 0.2)',
            fontSize: 14,
            text: 'Callout',
            settings: { padding: 10, borderWidth: 1 }
          });
        } else {
          const newDrawing = {
            ...currentDrawing,
            points: [currentDrawing.points[0], { x, y, time: candle.time, price }]
          };
          addDrawing(newDrawing);
          setCurrentDrawing(null);
          setActiveTool('cursor');
          setTextInput({ x, y, time: candle.time, price, drawingId: newDrawing.id });
          setTextInputValue(newDrawing.text || '');
        }
      } else {
        // Start new drawing
        const index = getIndex(x);
        const newDrawing: Drawing = {
          id: Date.now().toString(),
          type: activeTool,
          points: [{ x, y, time: candle.time, price, index }],
          color: activeTool === 'long' ? '#089981' : activeTool === 'short' ? '#f23645' : '#2962ff',
          opacity: 0.2
        };

        if (activeTool === 'long' || activeTool === 'short') {
          const isLong = activeTool === 'long';
          const visiblePriceRange = priceRange.max - priceRange.min;
          const defaultRisk = visiblePriceRange * 0.1;
          const defaultReward = visiblePriceRange * 0.2;
          
          const entryPrice = price;
          const tpPrice = isLong ? entryPrice + defaultReward : entryPrice - defaultReward;
          const slPrice = isLong ? entryPrice - defaultRisk : entryPrice + defaultRisk;

          // Use a fixed number of candles for default width (e.g., 6 candles)
          const endIdx = Math.min(candles.length - 1, adjustedIndex + 6);
          const endTime = candles[endIdx].time;

          newDrawing.points = [
            { x, y, time: candle.time, price: entryPrice }, // entry
            { x: getX(endIdx), y, time: endTime, price: entryPrice }, // end
            { x, y: getY(tpPrice), time: candle.time, price: tpPrice }, // tp
            { x, y: getY(slPrice), time: candle.time, price: slPrice } // sl
          ];
          newDrawing.status = 'PENDING';
          newDrawing.pnl = 0;
          addDrawing(newDrawing);
          setActiveTool('cursor');
          setSelectedDrawingId(newDrawing.id);
          markDirty('drawing');
        } else {
          setCurrentDrawing(newDrawing);
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = crosshairCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    mousePosRef.current = { x, y };

    // Always mark dirty on mouse move for crosshair
    markDirty('crosshair');

    if (isScalingY) {
      const dy = y - lastMousePosRef.current.y;
      const scaleFactor = Math.exp(-dy * 0.01);
      
      const prevScaleY = viewStateRef.current.scaleY;
      const newScaleY = Math.max(0.01, Math.min(1000, prevScaleY * scaleFactor));
      
      if (newScaleY !== prevScaleY) {
        // Anchored scaling logic: We want the price at the mouse position 'y' to stay at 'y'
        const C = dimensions.height - 40; // paddingBottom
        const newOffsetY = y - C + (C - y + viewStateRef.current.offsetY) * (newScaleY / prevScaleY);
        
        viewStateRef.current.scaleY = newScaleY;
        viewStateRef.current.offsetY = newOffsetY;
        setViewState(prev => ({
          ...prev,
          autoScale: false
        }));
        markDirty('all');
      }
      lastMousePosRef.current = { x, y };
      return;
    }

    if (isScalingX) {
      const dx = x - lastMousePosRef.current.x;
      const ratio = Math.exp(dx * 0.005);
      
      const prevScaleX = viewStateRef.current.scaleX;
      const newScaleX = Math.max(0.5, Math.min(500, prevScaleX * ratio));
      
      if (newScaleX !== prevScaleX) {
        // Anchored scaling for X: We want the index at the mouse position to stay fixed
        const newOffsetX = (x + viewStateRef.current.offsetX) * (newScaleX / prevScaleX) - x;
        
        viewStateRef.current.scaleX = newScaleX;
        viewStateRef.current.offsetX = newOffsetX;
        setViewState(prev => ({
          ...prev,
          autoScroll: false,
        }));
        markDirty('all');
      }
      lastMousePosRef.current = { x, y };
      return;
    }

    if (activeTool === 'measure' && measurement) {
      const index = getIndex(x);
      const candle = visibleCandles[index];
      if (candle) {
        setMeasurement({
          ...measurement,
          end: { x, y, time: candle.time, price: getPrice(y), index }
        });
      }
      return;
    }

    // Cursor feedback for price axis
    if (crosshairCanvasRef.current) {
      if (x > dimensions.width - 50) {
        crosshairCanvasRef.current.style.cursor = 'ns-resize';
      } else if (y > dimensions.height - 30) {
        crosshairCanvasRef.current.style.cursor = 'ew-resize';
      } else {
        crosshairCanvasRef.current.style.cursor = 'crosshair';
      }
    }

    if (draggingPosition) {
      const price = getPrice(y);
      if (draggingPosition.type === 'entry') {
        updatePosition(draggingPosition.id, { entryPrice: price });
      } else if (draggingPosition.type === 'sl') {
        updatePosition(draggingPosition.id, { sl: price });
      } else if (draggingPosition.type === 'tp') {
        updatePosition(draggingPosition.id, { tp: price });
      }
      
      // Update linked drawing points
      const drawing = drawings.find(d => d.positionId === draggingPosition.id);
      if (drawing) {
        const newPoints = [...drawing.points];
        if (draggingPosition.type === 'entry') {
          newPoints[0] = { ...newPoints[0], price, y: getY(price) };
          newPoints[1] = { ...newPoints[1], price, y: getY(price) };
        } else if (draggingPosition.type === 'sl') {
          newPoints[3] = { ...newPoints[3], price, y: getY(price) };
        } else if (draggingPosition.type === 'tp') {
          newPoints[2] = { ...newPoints[2], price, y: getY(price) };
        }
        updateDrawing(drawing.id, { points: newPoints });
      }
      return;
    }

    if (draggingHandle) {
      const drawing = drawings.find(d => d.id === draggingHandle.drawingId);
      if (drawing) {
        const ctx = crosshairCanvasRef.current?.getContext('2d');
        if (ctx) {
          const updates = DragManager.handleResize(drawing, draggingHandle.handleType, x, y, scaleManager, candles, timeframe, ctx);
          updateDrawing(drawing.id, updates);
          markDirty('drawing');
        }
      }
      return;
    }

    if (draggingPoint) {
      const drawing = drawings.find(d => d.id === draggingPoint.drawingId);
      if (drawing) {
        const updates = DragManager.handlePointDrag(drawing, draggingPoint.pointIndex, x, y, scaleManager, candles, timeframe);
        updateDrawing(drawing.id, updates);
      }
      return;
    }

    if (draggingDrawing) {
      const dx = x - lastMousePosRef.current.x;
      const dy = y - lastMousePosRef.current.y;
      const drawing = drawings.find(d => d.id === draggingDrawing.drawingId);
      if (drawing) {
        const updates = DragManager.handleDrag(drawing, dx, dy, draggingDrawing.startPoints, scaleManager, candles, timeframe, draggingDrawing.moveWhole);
        updateDrawing(drawing.id, updates);
      }
      return;
    }

    if (currentDrawing) {
      const price = getPrice(y);
      const index = getIndex(x);
      const time = TimeScaleConverter.getTimeFromIndex(index, candles, timeframe);

      if (currentDrawing.type === 'long' || currentDrawing.type === 'short') {
        const newPoints = [...currentDrawing.points];
        newPoints[1] = { ...newPoints[1], time, index };
        newPoints[2] = { ...newPoints[2], time, index };
        newPoints[3] = { ...newPoints[3], time, index };
        setCurrentDrawing({ ...currentDrawing, points: newPoints });
      } else {
        setCurrentDrawing({
          ...currentDrawing,
          points: [currentDrawing.points[0], { x, y, time, price, index }]
        });
      }
      markDirty('drawing');
      return;
    }

    if (isDragging && activeTool === 'cursor') {
      const dx = x - lastMousePosRef.current.x;
      const dy = y - lastMousePosRef.current.y;
      
      viewStateRef.current.offsetX -= dx;
      viewStateRef.current.offsetY += dy;
      setViewState(prev => ({ ...prev, autoScroll: false, autoScale: false }));
      markDirty('all');
      lastMousePosRef.current = { x, y };
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsScalingY(false);
    setIsScalingX(false);
    if (currentDrawing && currentDrawing.type !== 'long' && currentDrawing.type !== 'short' && currentDrawing.type !== 'callout') {
      addDrawing(currentDrawing);
      setCurrentDrawing(null);
      setActiveTool('cursor');
      markDirty('drawing');
    }
    setDraggingPoint(null);
    setDraggingPosition(null);
    setDraggingDrawing(null);
    setDraggingHandle(null);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    const rect = crosshairCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Right click on price axis resets scale
    if (x > dimensions.width - 50) {
      e.preventDefault();
      viewStateRef.current.scaleY = 1;
      viewStateRef.current.offsetY = 0;
      setViewState(prev => ({ ...prev, autoScale: true }));
      markDirty('all');
      return;
    }

    // Right click on time axis resets scroll
    if (y > dimensions.height - 30) {
      e.preventDefault();
      viewStateRef.current.scaleX = 10;
      setViewState(prev => ({ ...prev, autoScroll: true }));
      markDirty('all');
      return;
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    const rect = crosshairCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Double click on price axis resets scale
    if (x > dimensions.width - 50) {
      viewStateRef.current.scaleY = 1;
      viewStateRef.current.offsetY = 0;
      setViewState(prev => ({ ...prev, autoScale: true }));
      markDirty('all');
      return;
    }

    // Double click on time axis resets scroll
    if (y > dimensions.height - 30) {
      viewStateRef.current.scaleX = 10;
      setViewState(prev => ({ ...prev, autoScroll: true }));
      markDirty('all');
      return;
    }

    const ctx = crosshairCanvasRef.current?.getContext('2d');
    if (!ctx) return;

    const hit = HitTestEngine.test(x, y, drawings, scaleManager, candles, timeframe, ctx, selectedDrawingId);
    if (hit && (hit.type === 'body' || hit.type === 'handle')) {
      const drawing = drawings.find(d => d.id === hit.drawingId);
      if (drawing && (drawing.type === 'text' || drawing.type === 'callout')) {
        const p = drawing.points[drawing.type === 'callout' ? 1 : 0];
        setTextInput({ x, y, time: p.time!, price: p.price!, drawingId: drawing.id });
        setTextInputValue(drawing.text || '');
      }
    }
  };

  useEffect(() => {
    const canvas = crosshairCanvasRef.current;
    if (!canvas) return;

    const handleWheelRaw = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      const delta = -e.deltaY;
      const zoomFactor = 1.1;
      const ratio = delta > 0 ? zoomFactor : 1 / zoomFactor;
      
      if (e.altKey) {
        // Vertical scaling (Price)
        const ratio = delta > 0 ? 1.1 : 1 / 1.1;
        const oldScaleY = viewStateRef.current.scaleY;
        const newScaleY = Math.max(0.01, Math.min(1000, oldScaleY * ratio));
        
        if (newScaleY !== oldScaleY) {
          const C = dimensions.height - 40;
          viewStateRef.current.offsetY = mouseY - C + (C - mouseY + viewStateRef.current.offsetY) * (newScaleY / oldScaleY);
          viewStateRef.current.scaleY = newScaleY;
          setViewState(prev => ({ ...prev, autoScale: false }));
          markDirty('all');
        }
      } else if (e.shiftKey) {
        // Horizontal scrolling (Pan)
        viewStateRef.current.offsetX -= delta;
        setViewState(prev => ({ ...prev, autoScroll: false }));
        markDirty('all');
      } else {
        // Horizontal scaling (Time)
        const ratio = delta > 0 ? 1.1 : 1 / 1.1;
        const oldScaleX = viewStateRef.current.scaleX;
        const newScaleX = Math.max(0.5, Math.min(500, oldScaleX * ratio));
        
        if (newScaleX !== oldScaleX) {
          viewStateRef.current.offsetX = (mouseX + viewStateRef.current.offsetX) * (newScaleX / oldScaleX) - mouseX;
          viewStateRef.current.scaleX = newScaleX;
          setViewState(prev => ({ ...prev, autoScroll: false }));
          markDirty('all');
        }
      }
    };

    canvas.addEventListener('wheel', handleWheelRaw, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheelRaw);
  }, [dimensions.width, dimensions.height]);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-bg-primary overflow-hidden">
      <canvas
        ref={bgCanvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="absolute inset-0"
      />
      <canvas
        ref={candleCanvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="absolute inset-0"
      />
      <canvas
        ref={drawingCanvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="absolute inset-0"
      />
      <canvas
        ref={overlayCanvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="absolute inset-0"
      />
        <canvas
          ref={crosshairCanvasRef}
          width={dimensions.width}
          height={dimensions.height}
          className="absolute inset-0 cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onDoubleClick={handleDoubleClick}
          onContextMenu={handleContextMenu}
        />
      {/* QuickTrade Overlay */}
      {selectedDrawingId && !currentDrawing && (
        (() => {
          const drawing = drawings.find(d => d.id === selectedDrawingId);
          if (drawing && (drawing.type === 'long' || drawing.type === 'short')) {
            const p1 = drawing.points[0];
            const x = p1.index !== undefined ? scaleManager.getX(p1.index) : scaleManager.getX(timeToIndex.get(p1.time!) || 0);
            const y = scaleManager.getY(p1.price!);
            
            if (x > 0 && x < dimensions.width - 50 && y > 0 && y < dimensions.height - 30) {
              return (
                <div 
                  className="absolute z-20 flex gap-1"
                  style={{ left: x + 10, top: y - 40 }}
                >
                  <button
                    onClick={() => {
                      const isLong = drawing.type === 'long';
                      setTradeParams({
                        type: isLong ? 'BUY' : 'SELL',
                        entry: drawing.points[0].price!,
                        sl: drawing.points[3].price!,
                        tp: drawing.points[2].price!,
                      });
                      setShowTradeConfirm(true);
                    }}
                    className="px-2 py-1 bg-accent text-white text-[10px] rounded shadow-lg hover:bg-accent/80 transition-colors"
                  >
                    QuickTrade
                  </button>
                  <button
                    onClick={() => {
                      const { deleteDrawing } = useChartStore.getState();
                      deleteDrawing(drawing.id);
                      setSelectedDrawingId(null);
                      markDirty('drawing');
                    }}
                    className="px-2 py-1 bg-bg-secondary text-text-primary text-[10px] rounded shadow-lg hover:bg-red-500/20 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              );
            }
          }
          return null;
        })()
      )}

      {/* Trade Confirmation Dialog */}
      {showTradeConfirm && tradeParams && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-bg-secondary border border-border rounded-lg shadow-2xl p-6 w-[320px] animate-in fade-in zoom-in duration-200">
            <h3 className="text-lg font-semibold mb-4 text-text-primary">Confirm {tradeParams.type} LIMIT</h3>
            
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Entry Price</span>
                <span className="font-mono text-text-primary">{tradeParams.entry.toFixed(5)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Stop Loss</span>
                <span className="font-mono text-red-400">{tradeParams.sl.toFixed(5)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Take Profit</span>
                <span className="font-mono text-green-400">{tradeParams.tp.toFixed(5)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Risk Amount</span>
                <span className="font-mono text-text-primary">${tradeAmount}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowTradeConfirm(false)}
                className="flex-1 px-4 py-2 bg-bg-primary text-text-primary rounded hover:bg-bg-primary/80 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  openPosition({
                    type: tradeParams.type,
                    entryPrice: tradeParams.entry,
                    entryTime: currentCandle.time,
                    size: tradeAmount,
                    sl: tradeParams.sl,
                    tp: tradeParams.tp,
                  });
                  setShowTradeConfirm(false);
                  markDirty('overlay');
                }}
                className="flex-1 px-4 py-2 bg-accent text-white rounded hover:bg-accent/80 transition-colors font-semibold"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      <DrawingSettings />
      
      {/* Text Input Overlay */}
      {/* Auto-scale/Auto-scroll indicators */}
      <div className="absolute bottom-[35px] right-[55px] flex flex-col gap-1 pointer-events-none items-end">
        {!viewState.autoScroll && (
          <button
            onClick={() => setViewState(prev => ({ ...prev, autoScroll: true, scaleX: 10 }))}
            className="pointer-events-auto bg-accent/90 hover:bg-accent text-white text-[9px] font-bold px-2 py-0.5 rounded-sm shadow-lg transition-all transform hover:scale-105 flex items-center gap-1"
            title="Go to Real-time"
          >
            <div className="w-1 h-1 bg-white rounded-full animate-pulse" />
            LIVE
          </button>
        )}
        {!viewState.autoScale && (
          <button
            onClick={() => setViewState(prev => ({ ...prev, autoScale: true, scaleY: 1, offsetY: 0 }))}
            className="pointer-events-auto bg-bg-secondary/90 hover:bg-bg-tertiary text-accent text-[9px] font-bold px-2 py-0.5 rounded-sm border border-accent/50 shadow-lg transition-all"
            title="Reset Price Scale (Auto)"
          >
            AUTO
          </button>
        )}
      </div>

      {textInput && (
        <div 
          className="absolute z-[200] bg-bg-secondary border border-border rounded shadow-2xl p-2 flex flex-col gap-2"
          style={{ left: textInput.x, top: textInput.y }}
        >
          <textarea
            autoFocus
            value={textInputValue}
            onChange={(e) => setTextInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.ctrlKey) {
                // Ctrl+Enter to save
                if (textInputValue.trim()) {
                  if (textInput.drawingId) {
                    updateDrawing(textInput.drawingId, { text: textInputValue });
                  } else {
                    addDrawing({
                      id: Date.now().toString(),
                      type: 'text',
                      points: [{ x: textInput.x, y: textInput.y, time: textInput.time, price: textInput.price }, { x: textInput.x, y: textInput.y, time: textInput.time, price: textInput.price }],
                      text: textInputValue,
                      color: '#ffffff',
                      backgroundColor: '#2a2e39',
                      fontSize: 14
                    });
                  }
                }
                setTextInput(null);
                setActiveTool('cursor');
              } else if (e.key === 'Escape') {
                setTextInput(null);
                setActiveTool('cursor');
              }
            }}
            className="bg-bg-primary text-text-primary text-sm p-2 outline-none border border-border rounded min-w-[200px] min-h-[100px] resize-both"
            placeholder="Type text... (Ctrl+Enter to save, Esc to cancel)"
          />
          <div className="flex justify-end gap-2">
            <button 
              onClick={() => {
                setTextInput(null);
                setActiveTool('cursor');
              }}
              className="px-2 py-1 text-[10px] text-text-secondary hover:text-text-primary"
            >
              Cancel
            </button>
            <button 
              onClick={() => {
                if (textInputValue.trim()) {
                  if (textInput.drawingId) {
                    updateDrawing(textInput.drawingId, { text: textInputValue });
                  } else {
                    addDrawing({
                      id: Date.now().toString(),
                      type: 'text',
                      points: [{ x: textInput.x, y: textInput.y, time: textInput.time, price: textInput.price }, { x: textInput.x, y: textInput.y, time: textInput.time, price: textInput.price }],
                      text: textInputValue,
                      color: '#ffffff',
                      backgroundColor: '#2a2e39',
                      fontSize: 14
                    });
                  }
                }
                setTextInput(null);
                setActiveTool('cursor');
              }}
              className="px-2 py-1 text-[10px] bg-accent text-white rounded hover:bg-accent/80"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
