import { ChartTheme } from '../../../7_system/store/chartStore';
import { ScaleManager } from '../state/ScaleManager';
import { Candle } from '../../../2_data/timeframeUtils';

export class GridRenderer {
  public static draw(
    ctx: CanvasRenderingContext2D,
    dimensions: { width: number; height: number },
    theme: ChartTheme,
    scale: ScaleManager,
    visibleCandles: Candle[],
    viewState: { scaleX: number; scaleY: number; offsetX: number; offsetY: number }
  ) {
    const { width, height } = dimensions;
    const chartWidth = width - 50;
    const chartHeight = height - 30;

    // Grid lines
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = 0.5;
    ctx.setLineDash([2, 2]);
    ctx.globalAlpha = 0.3; // Very subtle grid

    // Horizontal grid lines (Price)
    const priceRange = {
      min: scale.getPrice(chartHeight),
      max: scale.getPrice(0)
    };
    
    // Dynamic price step calculation
    const range = priceRange.max - priceRange.min;
    const targetSteps = 10;
    const rawStep = range / targetSteps;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const res = rawStep / magnitude;
    let priceStep;
    if (res < 1.5) priceStep = 1 * magnitude;
    else if (res < 3) priceStep = 2 * magnitude;
    else if (res < 7) priceStep = 5 * magnitude;
    else priceStep = 10 * magnitude;

    const startPrice = Math.ceil(priceRange.min / priceStep) * priceStep;
    for (let p = startPrice; p <= priceRange.max; p += priceStep) {
      const y = scale.getY(p);
      if (y < 0 || y > chartHeight) continue;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(chartWidth, y);
      ctx.stroke();
    }

    // Vertical grid lines (Time)
    const startIdx = Math.max(0, scale.getIndex(0));
    const endIdx = Math.min(visibleCandles.length - 1, scale.getIndex(chartWidth));
    const gridDensity = viewState.scaleX > 20 ? 5 : (viewState.scaleX > 5 ? 10 : 20);

    for (let i = startIdx; i <= endIdx; i++) {
      if (i % gridDensity === 0) {
        const x = scale.getX(i);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, chartHeight);
        ctx.stroke();
      }
    }

    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;

    // Axes backgrounds
    ctx.fillStyle = theme.backgroundColor;
    ctx.fillRect(chartWidth, 0, 50, height);
    ctx.fillRect(0, chartHeight, width, 30);

    // Axis lines
    ctx.strokeStyle = theme.gridColor;
    ctx.beginPath();
    ctx.moveTo(chartWidth, 0);
    ctx.lineTo(chartWidth, chartHeight);
    ctx.moveTo(0, chartHeight);
    ctx.lineTo(width, chartHeight);
    ctx.stroke();

    // Price labels
    ctx.fillStyle = theme.textColor;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    for (let p = startPrice; p <= priceRange.max; p += priceStep) {
      const y = scale.getY(p);
      if (y < 0 || y > chartHeight) continue;
      ctx.fillText(p.toFixed(5), chartWidth + 5, y + 4);
    }

    // Time labels
    ctx.textAlign = 'center';
    let lastDateStr = '';
    for (let i = startIdx; i <= endIdx; i++) {
      if (i % (gridDensity * 2) === 0) {
        const x = scale.getX(i);
        const candle = visibleCandles[i];
        if (candle) {
          const date = new Date(candle.time);
          const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const dateStr = date.toLocaleDateString([], { day: '2-digit', month: 'short' });
          
          if (dateStr !== lastDateStr) {
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText(dateStr, x, chartHeight + 15);
            ctx.font = '10px sans-serif';
            lastDateStr = dateStr;
          } else {
            ctx.fillText(timeStr, x, chartHeight + 15);
          }
        }
      }
    }
  }
}
