/**
 * OHLCV mum verisi için temel veri modeli.
 * Binance ve diğer borsa kaynaklarından alınan ham mum verisini temsil eder.
 */
export interface Candle {
  /** Unix timestamp (milisaniye) */
  timestamp: number;
  /** Açılış fiyatı */
  open: number;
  /** En yüksek fiyat */
  high: number;
  /** En düşük fiyat */
  low: number;
  /** Kapanış fiyatı */
  close: number;
  /** İşlem hacmi */
  volume: number;
}
