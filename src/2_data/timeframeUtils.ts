import { Candle } from '../2_data/timeSeries';
export type { Candle };

export const aggregateCandles = (m1Candles: Candle[], timeframe: string): Candle[] => {
  if (timeframe === '1m' || m1Candles.length === 0) return m1Candles;

  const timeframeMs = getTimeframeMs(timeframe);
  if (timeframeMs <= 60000) return m1Candles;

  const aggregated: Candle[] = [];
  let currentBucket: number | null = null;
  let currentCandle: Candle | null = null;

  for (let i = 0; i < m1Candles.length; i++) {
    const m1 = m1Candles[i];
    const bucket = Math.floor(m1.time / timeframeMs) * timeframeMs;

    if (bucket !== currentBucket) {
      if (currentCandle) {
        aggregated.push(currentCandle);
      }
      currentBucket = bucket;
      currentCandle = {
        time: bucket,
        open: m1.open,
        high: m1.high,
        low: m1.low,
        close: m1.close,
        volume: m1.volume,
      };
    } else if (currentCandle) {
      currentCandle.high = Math.max(currentCandle.high, m1.high);
      currentCandle.low = Math.min(currentCandle.low, m1.low);
      currentCandle.close = m1.close;
      currentCandle.volume += m1.volume;
    }
  }

  if (currentCandle) {
    aggregated.push(currentCandle);
  }

  return aggregated;
};

export const getTimeframeMs = (timeframe: string): number => {
  const unit = timeframe.slice(-1);
  const value = parseInt(timeframe.slice(0, -1)) || 1;

  switch (unit) {
    case 'm': return value * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'D': return 24 * 60 * 60 * 1000;
    case 'W': return 7 * 24 * 60 * 60 * 1000;
    case 'M': return 30 * 24 * 60 * 60 * 1000; // Rough estimate
    default: return 60 * 1000;
  }
};
