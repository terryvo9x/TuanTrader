import { Candle } from './timeSeries';
import { aggregateCandles } from './timeframeUtils';

export class DataManager {
  private m1Candles: Candle[] = [];
  private cache: Map<string, Candle[]> = new Map();

  constructor(m1Candles: Candle[] = []) {
    this.m1Candles = m1Candles;
  }

  public setM1Candles(m1Candles: Candle[]) {
    this.m1Candles = m1Candles;
    this.cache.clear();
  }

  public getCandles(timeframe: string): Candle[] {
    if (timeframe === '1m') return this.m1Candles;

    if (this.cache.has(timeframe)) {
      return this.cache.get(timeframe)!;
    }

    const aggregated = aggregateCandles(this.m1Candles, timeframe);
    this.cache.set(timeframe, aggregated);
    return aggregated;
  }

  public clearCache() {
    this.cache.clear();
  }
}

export const dataManager = new DataManager();
