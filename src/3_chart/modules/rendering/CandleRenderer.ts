import { Candle } from '../../../2_data/timeframeUtils';
import { ChartTheme } from '../../../7_system/store/chartStore';
import { ScaleManager } from '../state/ScaleManager';

export class CandleRenderer {
  public static draw(
    ctx: CanvasRenderingContext2D,
    candles: Candle[],
    startIndex: number,
    endIndex: number,
    theme: ChartTheme,
    scale: ScaleManager,
    candleWidth: number
  ) {
    const start = Math.max(0, startIndex);
    const end = Math.min(candles.length - 1, endIndex);

    for (let i = start; i <= end; i++) {
      const candle = candles[i];
      const x = scale.getX(i);
      const openY = scale.getY(candle.open);
      const closeY = scale.getY(candle.close);
      const highY = scale.getY(candle.high);
      const lowY = scale.getY(candle.low);

      const isBull = candle.close >= candle.open;
      const color = isBull ? theme.bullColor : theme.bearColor;
      
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1;

      // Wick
      ctx.beginPath();
      ctx.moveTo(x, highY);
      ctx.lineTo(x, lowY);
      ctx.stroke();

      // Body
      const bodyHeight = Math.max(Math.abs(openY - closeY), 1);
      const bodyX = x - candleWidth * 0.4;
      const bodyY = Math.min(openY, closeY);
      const bodyW = candleWidth * 0.8;

      ctx.fillRect(bodyX, bodyY, bodyW, bodyHeight);
      
      // Subtle border
      ctx.lineWidth = 0.5;
      ctx.strokeRect(bodyX, bodyY, bodyW, bodyHeight);
    }
  }
}
