import { Candle, getTimeframeMs } from '../../../2_data/timeframeUtils';

export class TimeScaleConverter {
  /**
   * Returns a fractional index for a given time in the candles array.
   * This allows drawings to stay at the exact same relative position across timeframes.
   */
  public static getFractionalIndex(time: number, candles: Candle[], timeframe: string): number | undefined {
    if (candles.length === 0) return undefined;

    // Binary search for the candle that contains this time
    let low = 0;
    let high = candles.length - 1;
    
    // If time is before the first candle
    if (time < candles[0].time) {
       const tfMs = getTimeframeMs(timeframe);
       return (time - candles[0].time) / tfMs;
    }

    // If time is after the last candle
    if (time >= candles[high].time) {
        const tfMs = getTimeframeMs(timeframe);
        return high + (time - candles[high].time) / tfMs;
    }

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const c = candles[mid];
      const nextC = candles[mid + 1];
      
      if (time >= c.time && (!nextC || time < nextC.time)) {
        // Found the bucket. Calculate fractional offset within this bucket.
        // We use the actual distance to the next candle if it exists, otherwise the timeframe duration.
        const bucketDuration = nextC ? (nextC.time - c.time) : getTimeframeMs(timeframe);
        return mid + (time - c.time) / bucketDuration;
      }
      
      if (time < c.time) {
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    }
    
    return undefined;
  }

  /**
   * Returns the time for a given index (can be fractional).
   */
  public static getTimeFromIndex(index: number, candles: Candle[], timeframe: string): number {
    if (candles.length === 0) return Date.now();

    const baseIndex = Math.floor(index);
    const fraction = index - baseIndex;

    if (baseIndex < 0) {
      const tfMs = getTimeframeMs(timeframe);
      return candles[0].time + index * tfMs;
    }

    if (baseIndex >= candles.length - 1) {
      const tfMs = getTimeframeMs(timeframe);
      const lastCandle = candles[candles.length - 1];
      return lastCandle.time + (index - (candles.length - 1)) * tfMs;
    }

    const c = candles[baseIndex];
    const nextC = candles[baseIndex + 1];
    const bucketDuration = nextC.time - c.time;
    return c.time + fraction * bucketDuration;
  }
}
