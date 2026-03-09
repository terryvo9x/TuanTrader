import { Drawing } from '../../../7_system/store/chartStore';
import { ScaleManager } from '../state/ScaleManager';
import { Candle } from '../../../2_data/timeframeUtils';
import { TimeScaleConverter } from '../state/TimeScaleConverter';

export class DragManager {
  public static handleDrag(
    drawing: Drawing,
    dx: number,
    dy: number,
    startPoints: { x: number; y: number; time?: number; price?: number; index?: number }[],
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    moveWhole: boolean = true
  ): Partial<Drawing> {
    if (drawing.type === 'callout' && !moveWhole) {
      // Only move the box (point 1)
      const startP = startPoints[1];
      const newX = startP.x + dx;
      const newY = startP.y + dy;
      const newPrice = scale.getPrice(newY);
      const newIndex = scale.getIndex(newX);
      const newTime = TimeScaleConverter.getTimeFromIndex(newIndex, candles, timeframe);
      return { 
        points: [
          drawing.points[0], 
          { 
            x: newX, 
            y: newY, 
            time: newTime, 
            price: newPrice,
            index: newIndex
          }
        ] 
      };
    }

    const newPoints = drawing.points.map((p, i) => {
      const startP = startPoints[i];
      let newX = startP.x + dx;
      let newY = startP.y + dy;

      // Boundaries
      newX = Math.max(0, Math.min(scale.chartWidth, newX));
      newY = Math.max(0, Math.min(scale.chartHeight, newY));

      const newPrice = scale.getPrice(newY);
      const newIndex = scale.getIndex(newX);
      const newTime = TimeScaleConverter.getTimeFromIndex(newIndex, candles, timeframe);
      return { 
        x: newX, 
        y: newY, 
        time: newTime, 
        price: newPrice,
        index: newIndex
      };
    });

    return { points: newPoints };
  }

  public static handlePointDrag(
    drawing: Drawing,
    pointIndex: number,
    x: number,
    y: number,
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string
  ): Partial<Drawing> {
    let boundedX = Math.max(0, Math.min(scale.chartWidth, x));
    let boundedY = Math.max(0, Math.min(scale.chartHeight, y));

    const price = scale.getPrice(boundedY);
    const index = scale.getIndex(boundedX);
    const time = TimeScaleConverter.getTimeFromIndex(index, candles, timeframe);

    const newPoints = [...drawing.points];
    newPoints[pointIndex] = { 
      x: boundedX, 
      y: boundedY, 
      time, 
      price,
      index
    };

    // Special logic for hline (only y changes)
    if (drawing.type === 'hline') {
      newPoints[0] = { ...newPoints[0], y, price };
    }

    // Special logic for Long/Short sync
    if (drawing.type === 'long' || drawing.type === 'short') {
      if (pointIndex === 0) {
        // Moving entry moves everything
        const dy = y - scale.getY(drawing.points[0].price!);
        const dx = x - scale.getX(drawing.points[0].index!);
        
        for (let i = 1; i < newPoints.length; i++) {
          const p = newPoints[i];
          const oldX = scale.getX(p.index!);
          const oldY = scale.getY(p.price!);
          const nextX = oldX + dx;
          const nextY = oldY + dy;
          const nextIdx = scale.getIndex(nextX);
          const nextTime = TimeScaleConverter.getTimeFromIndex(nextIdx, candles, timeframe);
          
          newPoints[i] = {
            ...p,
            price: scale.getPrice(nextY),
            index: nextIdx,
            time: nextTime
          };
        }
      }
    }

    return { points: newPoints };
  }

  public static handleResize(
    drawing: Drawing,
    handleType: string,
    x: number,
    y: number,
    scale: ScaleManager,
    candles: Candle[],
    timeframe: string,
    ctx: CanvasRenderingContext2D
  ): Partial<Drawing> {
    let boundedX = Math.max(0, Math.min(scale.chartWidth, x));
    let boundedY = Math.max(0, Math.min(scale.chartHeight, y));

    if (drawing.type === 'text' || drawing.type === 'callout') {
      const price = scale.getPrice(boundedY);
      const index = scale.getIndex(boundedX);
      const time = TimeScaleConverter.getTimeFromIndex(index, candles, timeframe);
      
      const newPoints = [...drawing.points];
      if (handleType === 'target' && drawing.type === 'callout') {
        newPoints[0] = { x: boundedX, y: boundedY, time, price, index };
      } else {
        newPoints[1] = { x: boundedX, y: boundedY, time, price, index };
      }
      return { points: newPoints };
    }

    if (drawing.type === 'rectangle') {
      const price = scale.getPrice(boundedY);
      const index = scale.getIndex(boundedX);
      const time = TimeScaleConverter.getTimeFromIndex(index, candles, timeframe);
      const newPoints = [...drawing.points];

      if (handleType === 'tl') {
        newPoints[0] = { ...newPoints[0], x: boundedX, y: boundedY, price, index, time };
      } else if (handleType === 'br') {
        newPoints[1] = { ...newPoints[1], x: boundedX, y: boundedY, price, index, time };
      } else if (handleType === 'tr') {
        newPoints[0] = { ...newPoints[0], y: boundedY, price };
        newPoints[1] = { ...newPoints[1], x: boundedX, index, time };
      } else if (handleType === 'bl') {
        newPoints[0] = { ...newPoints[0], x: boundedX, index, time };
        newPoints[1] = { ...newPoints[1], y: boundedY, price };
      }
      return { points: newPoints };
    }

    if (drawing.type === 'long' || drawing.type === 'short') {
      const price = scale.getPrice(boundedY);
      const index = scale.getIndex(boundedX);
      const time = TimeScaleConverter.getTimeFromIndex(index, candles, timeframe);
      const newPoints = [...drawing.points];
      
      if (handleType === 'tp') {
        newPoints[2] = { ...newPoints[2], price, index, time };
      }
      if (handleType === 'sl') {
        newPoints[3] = { ...newPoints[3], price, index, time };
      }
      if (handleType === 'end') {
        newPoints[1] = { ...newPoints[1], index, time };
      }
      if (handleType === 'entry') {
        let entryX = boundedX;
        let entryY = boundedY;

        const dy = entryY - scale.getY(drawing.points[0].price!);
        const dx = entryX - scale.getX(drawing.points[0].index!);
        
        newPoints[0] = { ...newPoints[0], price, index, time };
        
        for (let i = 1; i < newPoints.length; i++) {
          const p = newPoints[i];
          const oldX = scale.getX(p.index!);
          const oldY = scale.getY(p.price!);
          let nextX = oldX + dx;
          let nextY = oldY + dy;
          
          // Boundaries for sub-points
          nextX = Math.max(0, Math.min(scale.chartWidth, nextX));
          nextY = Math.max(0, Math.min(scale.chartHeight, nextY));

          const nextIdx = scale.getIndex(nextX);
          const nextTime = TimeScaleConverter.getTimeFromIndex(nextIdx, candles, timeframe);
          
          newPoints[i] = {
            ...p,
            price: scale.getPrice(nextY),
            index: nextIdx,
            time: nextTime
          };
        }
      }
      return { points: newPoints };
    }

    return {};
  }
}
