import { Candle } from './timeSeries';

export function parseMT5CSV(csvContent: string): Candle[] {
  const lines = csvContent.trim().split(/\r?\n/);
  if (lines.length === 0) return [];

  // Skip header if exists
  const firstLine = lines[0].toLowerCase();
  const startIdx = (firstLine.includes('time') || firstLine.includes('date') || firstLine.includes('<')) ? 1 : 0;
  
  return lines.slice(startIdx).map(line => {
    // Handle multiple separators: tab, comma, semicolon
    const parts = line.split(/[\t,;]/).map(p => p.trim().replace(/^["']|["']$/g, ''));
    
    if (parts.length < 6) return null;

    let date, time, open, high, low, close, vol;

    // Try to detect format
    // MT5 Standard: Date, Time, Open, High, Low, Close, TickVol, Vol, Spread
    if (parts.length >= 6) {
      date = parts[0];
      time = parts[1];
      open = parts[2];
      high = parts[3];
      low = parts[4];
      close = parts[5];
      vol = parts[7] || parts[6] || '0';
    }

    if (!date || !time) return null;

    // Handle MT5 date format 2023.01.02
    const formattedDate = date.replace(/\./g, '-');
    const timestamp = new Date(`${formattedDate} ${time}`).getTime();
    
    if (isNaN(timestamp)) return null;

    const candle = {
      time: timestamp,
      open: parseFloat(open),
      high: parseFloat(high),
      low: parseFloat(low),
      close: parseFloat(close),
      volume: parseFloat(vol)
    };

    // Final check for NaN prices
    if (isNaN(candle.open) || isNaN(candle.high) || isNaN(candle.low) || isNaN(candle.close)) {
      return null;
    }

    return candle;
  }).filter((c): c is Candle => c !== null);
}
