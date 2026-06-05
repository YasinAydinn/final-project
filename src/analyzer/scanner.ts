import { FetchAllResult } from '../fetcher/binanceFetcher';
import { isDoji, isHammer, isBullishEngulfing } from './patterns';

export interface ScanResult {
  symbol: string;
  timeframe: string;
  pattern: string;
  timestamp: number;
}

/**
 * Piyasadan çekilen verileri alıp tanımlı formasyon kurallarına göre tarar.
 * @param dataList Coinlerin çekilen OHLCV mum verileri
 * @returns Tespit edilen formasyonların listesi
 */
export function scanMarkets(dataList: FetchAllResult[]): ScanResult[] {
  const results: ScanResult[] = [];

  for (const { symbol, candles } of dataList) {
    if (candles.length < 3) continue; // En az 3 mum gerekli

    // candles[-1] = hâlâ oluşmakta olan mum (kapanmadı!) → open ≈ close → yanlış Doji üretir.
    // candles[-2] = son KAPANMIŞ (onaylanmış) mum → doğru tarama hedefi.
    const closedCandle = candles[candles.length - 2];
    const prevCandle   = candles[candles.length - 3];

    if (!closedCandle || !prevCandle) continue;

    const timeframe = '4h';
    const timestamp = closedCandle.timestamp;

    // 1. Doji Kontrolü
    if (isDoji(closedCandle)) {
      results.push({ symbol, timeframe, pattern: 'Doji', timestamp });
    }

    // 2. Hammer Kontrolü
    if (isHammer(closedCandle)) {
      results.push({ symbol, timeframe, pattern: 'Hammer', timestamp });
    }

    // 3. Bullish Engulfing Kontrolü (son 2 kapanmış mum)
    if (isBullishEngulfing([prevCandle, closedCandle])) {
      results.push({ symbol, timeframe, pattern: 'Bullish Engulfing', timestamp });
    }
  }

  return results;
}
