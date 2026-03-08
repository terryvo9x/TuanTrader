import { Position, OrderType } from '../../../7_system/store/tradeStore';
import { ChartTheme } from '../../../7_system/store/chartStore';
import { ScaleManager } from '../state/ScaleManager';

export class TradeRenderer {
  public static draw(
    ctx: CanvasRenderingContext2D,
    positions: Position[],
    scale: ScaleManager,
    theme: ChartTheme,
    chartWidth: number,
    chartHeight: number
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, chartWidth, chartHeight);
    ctx.clip();

    for (const pos of positions) {
      const entryY = scale.getY(pos.entryPrice);
      const slY = pos.sl ? scale.getY(pos.sl) : null;
      const tpY = pos.tp ? scale.getY(pos.tp) : null;
      const xEnd = chartWidth;

      const drawPosLine = (y: number, label: string, price: number, color: string, pnl?: number, isEntry?: boolean) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(xEnd, y);
        ctx.stroke();
        ctx.setLineDash([]);

        const pnlText = pnl !== undefined ? `${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}` : '';
        const labelText = `${label}: ${price.toFixed(5)}`;
        
        // UI Cleanup: font-size 11px, padding 2px
        ctx.font = '11px sans-serif';
        const nameWidth = ctx.measureText(labelText).width;
        const pnlWidth = pnlText ? ctx.measureText(pnlText).width + 10 : 0;
        const xButtonWidth = isEntry ? 20 : 0;
        const labelW = nameWidth + pnlWidth + xButtonWidth + 15;
        const labelH = 18; // Reduced height
        const labelX = xEnd - labelW - 5;
        const labelY = y - labelH / 2;

        ctx.globalAlpha = 0.8; // Make label less intrusive

        ctx.fillStyle = theme.textColor;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(labelX, labelY, nameWidth + 10, labelH, [4, 0, 0, 4]);
        else ctx.rect(labelX, labelY, nameWidth + 10, labelH);
        ctx.fill();
        
        if (pnlText) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.rect(labelX + nameWidth + 10, labelY, pnlWidth + 5, labelH);
          ctx.fill();
        }

        if (isEntry) {
          ctx.fillStyle = theme.backgroundColor === '#ffffff' ? '#e0e3eb' : '#363a45';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(labelX + nameWidth + 10 + pnlWidth + 5, labelY, xButtonWidth, labelH, [0, 4, 4, 0]);
          else ctx.rect(labelX + nameWidth + 10 + pnlWidth + 5, labelY, xButtonWidth, labelH);
          ctx.fill();
          
          ctx.strokeStyle = theme.backgroundColor === '#ffffff' ? '#131722' : '#fff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          const cx = labelX + nameWidth + 10 + pnlWidth + 5 + 10;
          const cy = y;
          ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4);
          ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4);
          ctx.stroke();
        }

        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, labelX + 5, y);
        if (pnlText) ctx.fillText(pnlText, labelX + nameWidth + 15, y);
        
        ctx.globalAlpha = 1.0;
      };

      drawPosLine(entryY, 'Entry', pos.entryPrice, '#2962ff', pos.pnl, true);
      if (slY !== null && pos.sl) {
        const slPnl = pos.type === 'BUY' ? (pos.sl - pos.entryPrice) * pos.size : (pos.entryPrice - pos.sl) * pos.size;
        drawPosLine(slY, 'SL', pos.sl, '#f23645', slPnl);
      }
      if (tpY !== null && pos.tp) {
        const tpPnl = pos.type === 'BUY' ? (pos.tp - pos.entryPrice) * pos.size : (pos.entryPrice - pos.tp) * pos.size;
        drawPosLine(tpY, 'TP', pos.tp, '#089981', tpPnl);
      }
    }
    ctx.restore();
  }
}
