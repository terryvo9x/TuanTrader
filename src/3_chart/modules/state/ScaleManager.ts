import { Candle } from '../../../2_data/timeframeUtils';

export interface ScaleConfig {
  width: number;
  height: number;
  paddingTop: number;
  paddingBottom: number;
  priceRange: { min: number; max: number };
  candleWidth: number;
  offsetX: number;
  offsetY: number;
  rightIndex: number;
  chartWidth: number;
  chartHeight: number;
}

export class ScaleManager {
  private config: ScaleConfig;

  constructor(config: ScaleConfig) {
    this.config = config;
  }

  public get chartWidth(): number {
    return this.config.chartWidth;
  }

  public get chartHeight(): number {
    return this.config.chartHeight;
  }

  public get width(): number {
    return this.config.width;
  }

  public get height(): number {
    return this.config.height;
  }

  public getX(index: number): number {
    return index * this.config.candleWidth - this.config.offsetX;
  }

  public getY(price: number): number {
    const { min, max } = this.config.priceRange;
    const range = max - min;
    const usableHeight = this.config.height - this.config.paddingTop - this.config.paddingBottom;
    const y = this.config.height - this.config.paddingBottom - ((price - min) / range) * usableHeight;
    return y + this.config.offsetY;
  }

  public getPrice(y: number): number {
    const { min, max } = this.config.priceRange;
    const range = max - min;
    const usableHeight = this.config.height - this.config.paddingTop - this.config.paddingBottom;
    const relativeY = this.config.height - this.config.paddingBottom - (y - this.config.offsetY);
    const price = min + (relativeY / usableHeight) * range;
    // Round to 5 decimal places for stability
    return Math.round(price * 100000) / 100000;
  }

  public getIndex(x: number): number {
    const idx = (x + this.config.offsetX) / this.config.candleWidth;
    return Math.floor(idx);
  }

  public updateConfig(config: Partial<ScaleConfig>) {
    this.config = { ...this.config, ...config };
  }
}
