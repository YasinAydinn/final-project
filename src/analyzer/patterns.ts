import { Candle } from '../models/candle';

/**
 * Gövde boyutu toplam mum boyutunun %5'inden daha küçük olan mumlar Doji kabul edilir.
 */
export function isDoji(candle: Candle): boolean {
  const bodySize = Math.abs(candle.close - candle.open);
  const fullSize = candle.high - candle.low;
  
  if (fullSize === 0) return true; // Açılış, Kapanış, Yüksek, Düşük aynı ise
  
  // Gerçek Doji: gövde fitil boyunun %2'sinden küçük olmalı.
  // %5 çok gevşekti — 4H kripto mumların büyük çoğunluğu bu eşiği geçiyordu.
  const dojiThreshold = fullSize * 0.02;
  return bodySize <= dojiThreshold;
}

/**
 * Hammer (Çekiç) Formasyonu Mantığı:
 * 1. Alt fitil, gövdenin en az 2 katı olmalı.
 * 2. Üst fitil yok veya çok küçük (gövdenin maksimum %20'si) olmalı.
 * 3. Kapanış ve açılış mumun üst %30'luk veya %25'lik kısmında bulunmalı.
 */
export function isHammer(candle: Candle): boolean {
  const fullSize = candle.high - candle.low;
  if (fullSize === 0) return false;

  const bodySize = Math.abs(candle.close - candle.open);
  const isBullish = candle.close > candle.open;
  
  const upperWick = isBullish ? (candle.high - candle.close) : (candle.high - candle.open);
  const lowerWick = isBullish ? (candle.open - candle.low) : (candle.close - candle.low);

  // 1. Alt fitil gövdenin en az 2 katı
  const isLowerWickLongEnough = lowerWick >= bodySize * 2;
  
  // 2. Üst fitil çok küçük olmalı (gövdenin en fazla %20'si)
  const isUpperWickShortEnough = upperWick <= bodySize * 0.2 || upperWick <= fullSize * 0.05;
  
  // 3. Gövde anlamlı bir boyutta olmalı (Doji olmamalı), tam boyun en az %10'u kadar.
  const isBodySubstantial = bodySize > fullSize * 0.1;

  return isLowerWickLongEnough && isUpperWickShortEnough && isBodySubstantial;
}

/**
 * Bullish Engulfing (Yükselen Yutan) Formasyonu Mantığı:
 * 1. Önceki mum düşüş mumu (Bearish) olmalı.
 * 2. Güncel mum yükseliş mumu (Bullish) olmalı.
 * 3. Güncel mumun gövdesi, önceki mumun gövdesini tamamen içine almalı:
 *    - Güncel açılış <= Önceki kapanış
 *    - Güncel kapanış > Önceki açılış
 */
export function isBullishEngulfing(candles: Candle[]): boolean {
  if (candles.length < 2) return false;
  
  const current = candles[candles.length - 1];
  const previous = candles[candles.length - 2];

  if (!current || !previous) return false;

  const prevIsBearish = previous.close < previous.open;
  const currentIsBullish = current.close > current.open;

  if (!prevIsBearish || !currentIsBullish) return false;

  // Gerçek gövde kapsama (Engulfing)
  const isEngulfingGaps = current.open <= previous.close && current.close > previous.open;
  
  // Esnek Kapsama (Kripto pazarı genellikle 7/24 açık olduğu için açılış=kapanıştır, 
  // bu yüzden kriptoya özel engulfing : güncel mumun gövde boyu, önceki mumun gövdesinden büyük olmalıdır
  // ve kapanışı önceki açılışın üzerinde olmalıdır)
  const prevBodySize = previous.open - previous.close;
  const currentBodySize = current.close - current.open;
  const isEngulfingCrypto = currentBodySize > prevBodySize && current.close > previous.open && current.open <= previous.close;

  return isEngulfingGaps || isEngulfingCrypto;
}
