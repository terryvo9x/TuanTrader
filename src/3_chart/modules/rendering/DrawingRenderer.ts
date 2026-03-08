import { Drawing, ChartTheme } from '../../../7_system/store/chartStore';
import { ScaleManager } from '../state/ScaleManager';
import { Candle } from '../../../2_data/timeframeUtils';
import { HitTestEngine } from '../interaction/HitTestEngine';
import { TimeScaleConverter } from '../state/TimeScaleConverter';

export class DrawingRenderer {
  public static draw(
    ctx: CanvasRenderingContext2D,
    drawings: Drawing[],
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    selectedId: string | null,
    theme: ChartTheme
  ) {
    drawings.forEach(drawing => {
      this.drawDrawing(ctx, drawing, scale, candles, timeframe, theme);
      if (drawing.id === selectedId) {
        this.drawHandles(ctx, drawing, scale, candles, timeframe, theme);
      }
    });
  }

  private static getXFromPoint(p: any, scale: ScaleManager, candles: Candle[], timeframe: string): number | undefined {
    if (p.time !== undefined) {
      const fIdx = TimeScaleConverter.getFractionalIndex(p.time, candles, timeframe);
      if (fIdx !== undefined) return scale.getX(fIdx);
    }
    if (p.index !== undefined) {
      return scale.getX(p.index);
    }
    return undefined;
  }

  private static drawDrawing(
    ctx: CanvasRenderingContext2D,
    drawing: Drawing,
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    theme: ChartTheme
  ) {
    const p1 = drawing.points[0];
    const p2 = drawing.points[1];
    if (!p1) return;

    const x1 = this.getXFromPoint(p1, scale, candles, timeframe);
    if (x1 === undefined) return;
    const y1 = scale.getY(p1.price!);

    if (drawing.type === 'hline') {
      ctx.strokeStyle = drawing.color || '#2962ff';
      ctx.lineWidth = drawing.lineWidth || 2;
      ctx.beginPath();
      ctx.moveTo(0, y1);
      ctx.lineTo(scale.chartWidth, y1);
      ctx.stroke();
      return;
    }

    if (drawing.type === 'trendline' && p2) {
      const x2 = this.getXFromPoint(p2, scale, candles, timeframe);
      if (x2 === undefined) return;
      const y2 = scale.getY(p2.price!);
      ctx.strokeStyle = drawing.color || '#2962ff';
      ctx.lineWidth = drawing.lineWidth || 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    if (drawing.type === 'rectangle' && p2) {
      const x2 = this.getXFromPoint(p2, scale, candles, timeframe);
      if (x2 === undefined) return;
      const y2 = scale.getY(p2.price!);
      ctx.strokeStyle = drawing.color || '#000000';
      ctx.fillStyle = drawing.backgroundColor || 'rgba(0, 0, 0, 0.05)';
      ctx.lineWidth = drawing.lineWidth || 1;
      ctx.beginPath();
      ctx.rect(x1, y1, x2 - x1, y2 - y1);
      ctx.fill();
      ctx.stroke();

      if (drawing.text) {
        ctx.fillStyle = drawing.color || '#000000';
        ctx.font = `${drawing.fontSize || 14}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(drawing.text, x1 + (x2 - x1) / 2, y1 + (y2 - y1) / 2);
      }
    }

    if (drawing.type === 'text' || drawing.type === 'callout') {
      this.drawTextOrCallout(ctx, drawing, scale, candles, timeframe, theme);
    }

    if (drawing.type === 'long' || drawing.type === 'short') {
      this.drawLongShort(ctx, drawing, scale, candles, timeframe, theme);
    }
  }

  private static drawBubbleLabel(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    targetX: number,
    targetY: number,
    fontSize: number = 10
  ) {
    ctx.font = `bold ${fontSize}px sans-serif`;
    const padding = 5;
    const lines = text.split('\n');
    const lineHeight = fontSize * 1.2;
    
    let maxLineWidth = 0;
    lines.forEach(line => {
      const width = ctx.measureText(line).width;
      if (width > maxLineWidth) maxLineWidth = width;
    });

    const w = maxLineWidth + padding * 2;
    const h = lines.length * lineHeight + padding;
    const bx = x - w / 2;
    const by = y - h / 2;

    ctx.globalAlpha = 0.8;

    // Draw tail - Wider triangle for better visibility
    ctx.fillStyle = '#cccccc';
    ctx.beginPath();
    // Calculate a wider base for the tail
    const angle = Math.atan2(targetY - y, targetX - x);
    const baseSize = 10; // Slightly smaller base for cleaner UI
    ctx.moveTo(targetX, targetY);
    ctx.lineTo(x + Math.cos(angle + Math.PI/2) * baseSize, y + Math.sin(angle + Math.PI/2) * baseSize);
    ctx.lineTo(x + Math.cos(angle - Math.PI/2) * baseSize, y + Math.sin(angle - Math.PI/2) * baseSize);
    ctx.closePath();
    ctx.fill();

    // Draw bubble
    ctx.beginPath();
    ctx.roundRect(bx, by, w, h, 4);
    ctx.fill();

    // Draw text
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    lines.forEach((line, i) => {
      ctx.fillText(line, x, by + padding / 2 + i * lineHeight);
    });

    ctx.globalAlpha = 1.0;
  }

  private static drawTextOrCallout(
    ctx: CanvasRenderingContext2D,
    drawing: Drawing,
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    theme: ChartTheme
  ) {
    const p1 = drawing.points[0];
    const p2 = drawing.points[1];
    if (!p1 || !p2) return;

    const x1 = this.getXFromPoint(p1, scale, candles, timeframe);
    const x2 = this.getXFromPoint(p2, scale, candles, timeframe);
    if (x1 === undefined || x2 === undefined) return;

    const y1 = scale.getY(p1.price!);
    const y2 = scale.getY(p2.price!);

    if (drawing.type === 'callout') {
      this.drawBubbleLabel(ctx, drawing.text || 'callout', x2, y2, x1, y1, drawing.fontSize);
    } else {
      // Standard text
      ctx.fillStyle = drawing.color || theme.textColor;
      const fontSize = drawing.fontSize || 14;
      ctx.font = `${fontSize}px sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      
      const lines = (drawing.text || 'Text').split('\n');
      const lineHeight = fontSize * 1.4;
      lines.forEach((line, i) => {
        ctx.fillText(line, x2, y2 + i * lineHeight);
      });
    }
  }

  private static drawLongShort(
    ctx: CanvasRenderingContext2D,
    drawing: Drawing,
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    theme: ChartTheme
  ) {
    const isLong = drawing.type === 'long';
    const pEntry = drawing.points[0];
    const pEnd = drawing.points[1];
    const pTP = drawing.points[2];
    const pSL = drawing.points[3];
    
    const x1 = this.getXFromPoint(pEntry, scale, candles, timeframe);
    const x2 = this.getXFromPoint(pEnd, scale, candles, timeframe);
    if (x1 === undefined || x2 === undefined) return;

    const y1 = scale.getY(pEntry.price!);
    const yTP = scale.getY(pTP.price!);
    const ySL = scale.getY(pSL.price!);
    
    // Colors from theme with opacity
    const greenColor = theme.bullColor + '33'; // 20% opacity
    const redColor = theme.bearColor + '33'; // 20% opacity

    // Target area (TP) - Green
    ctx.fillStyle = greenColor;
    ctx.fillRect(x1, Math.min(y1, yTP), x2 - x1, Math.abs(y1 - yTP));
    
    // Stop area (SL) - Red
    ctx.fillStyle = redColor;
    ctx.fillRect(x1, Math.min(y1, ySL), x2 - x1, Math.abs(y1 - ySL));
    
    // Entry line
    ctx.strokeStyle = theme.textColor;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y1);
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // RR Ratio Label
    const risk = Math.abs(pEntry.price! - pSL.price!);
    const reward = Math.abs(pTP.price! - pEntry.price!);
    const ratio = risk === 0 ? '0.00' : (reward / risk).toFixed(2);

    const labelX = x1 + (x2 - x1) * 0.2;
    const labelY = y1 + (isLong ? -30 : 30);
    
    const labelText = `RR: ${ratio}`;

    this.drawBubbleLabel(ctx, labelText, labelX, labelY, x1 + (x2 - x1) * 0.4, y1, 10);
  }

  private static drawHandles(
    ctx: CanvasRenderingContext2D,
    drawing: Drawing,
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    theme: ChartTheme
  ) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 1;

    if (drawing.type === 'rectangle') {
      const p1 = drawing.points[0];
      const p2 = drawing.points[1];
      if (!p1 || !p2) return;

      const x1 = this.getXFromPoint(p1, scale, candles, timeframe) || 0;
      const x2 = this.getXFromPoint(p2, scale, candles, timeframe) || 0;
      const y1 = scale.getY(p1.price!);
      const y2 = scale.getY(p2.price!);

      const handles = [
        { x: x1, y: y1 },
        { x: x2, y: y1 },
        { x: x1, y: y2 },
        { x: x2, y: y2 },
      ];

      handles.forEach(h => {
        ctx.beginPath();
        ctx.rect(h.x - 5, h.y - 5, 10, 10);
        ctx.fill();
        ctx.stroke();
      });
      return;
    }

    if (drawing.type === 'text' || drawing.type === 'callout') {
      const box = HitTestEngine.getBoxDimensions(drawing, scale, candles, timeframe, ctx);
      if (!box) return;

      const handles = [
        { x: box.x, y: box.y },
        { x: box.x + box.w / 2, y: box.y },
        { x: box.x + box.w, y: box.y },
        { x: box.x, y: box.y + box.h / 2 },
        { x: box.x + box.w, y: box.y + box.h / 2 },
        { x: box.x, y: box.y + box.h },
        { x: box.x + box.w / 2, y: box.y + box.h },
        { x: box.x + box.w, y: box.y + box.h },
      ];

      // For callout, also add handle at the target point
      if (drawing.type === 'callout') {
        const p1 = drawing.points[0];
        const x1 = this.getXFromPoint(p1, scale, candles, timeframe) || 0;
        const y1 = scale.getY(p1.price!);
        handles.push({ x: x1, y: y1 });
      }

      handles.forEach((h, i) => {
        ctx.beginPath();
        if (drawing.type === 'callout' && i === handles.length - 1) {
          ctx.arc(h.x, h.y, 6, 0, Math.PI * 2);
        } else {
          ctx.rect(h.x - 4, h.y - 4, 8, 8);
        }
        ctx.fill();
        ctx.stroke();
      });
    }

    if (drawing.type === 'long' || drawing.type === 'short') {
      const pEntry = drawing.points[0];
      const pEnd = drawing.points[1];
      const pTP = drawing.points[2];
      const pSL = drawing.points[3];
      
      const x1 = this.getXFromPoint(pEntry, scale, candles, timeframe) || 0;
      const x2 = this.getXFromPoint(pEnd, scale, candles, timeframe) || 0;

      const yEntry = scale.getY(pEntry.price!);
      const yTP = scale.getY(pTP.price!);
      const ySL = scale.getY(pSL.price!);

      const handles = [
        { x: x1, y: yTP, type: 'tp' },
        { x: x1, y: yEntry, type: 'entry' },
        { x: x1, y: ySL, type: 'sl' },
        { x: x2, y: yEntry, type: 'end' }, // Horizontal resize handle
      ];

      handles.forEach(h => {
        ctx.beginPath();
        ctx.arc(h.x, h.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // Default points for other tools
    if (drawing.type !== 'text' && drawing.type !== 'callout' && drawing.type !== 'long' && drawing.type !== 'short') {
      drawing.points.forEach(p => {
        const x = this.getXFromPoint(p, scale, candles, timeframe);
        if (x === undefined) return;
        const y = scale.getY(p.price!);
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }
}
