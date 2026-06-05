import ccxt, { type OHLCV } from 'ccxt';
import { Candle } from '../models/candle';
import { COINS } from '../config/coins';
import { sleep } from '../utils/sleep';

// ─── Sabitler ────────────────────────────────────────────────────────────────

const TIMEFRAME = '4h';
const CANDLE_LIMIT = 100;
/** İstekler arasındaki bekleme süresi (ms). ccxt'nin kendi rate limiti üstüne ek güvenlik tamponu. */
const REQUEST_DELAY_MS = 200;

// ─── Borsa Örneği ─────────────────────────────────────────────────────────────

/**
 * Public API üzerinden çalışan Binance bağlantısı.
 * API key gerekmez; enableRateLimit ccxt'nin dahili limiter'ını aktive eder.
 */
const exchange = new ccxt.binance({
  enableRateLimit: true,
});

// ─── Yardımcı: Ham Veriyi Candle'a Dönüştür ──────────────────────────────────

/**
 * ccxt'nin döndürdüğü ham OHLCV dizisini Candle interface'ine map'ler.
 * ccxt formatı: [timestamp, open, high, low, close, volume]
 */
function mapToCandle(raw: OHLCV): Candle {
  const [timestamp, open, high, low, close, volume] = raw;

  if (
    timestamp === null || timestamp === undefined ||
    open      === null || open      === undefined ||
    high      === null || high      === undefined ||
    low       === null || low       === undefined ||
    close     === null || close     === undefined ||
    volume    === null || volume    === undefined
  ) {
    throw new Error(`Eksik OHLCV verisi: ${JSON.stringify(raw)}`);
  }

  return { timestamp, open, high, low, close, volume };
}

// ─── Tek Coin İçin Veri Çekme ─────────────────────────────────────────────────

/**
 * Belirtilen sembol için Binance'den son `CANDLE_LIMIT` adet 4h mumu çeker.
 * @param symbol  Örn. 'BTC/USDT'
 * @returns       Candle dizisi (en eskiden en yeniye sıralı)
 */
export async function fetchCandles(symbol: string): Promise<Candle[]> {
  const raw = await exchange.fetchOHLCV(symbol, TIMEFRAME, undefined, CANDLE_LIMIT);
  return raw.map(mapToCandle);
}

// ─── Tüm Coinler İçin Toplu Veri Çekme ───────────────────────────────────────

export interface FetchAllResult {
  symbol:  string;
  candles: Candle[];
}

export interface FetchAllReport {
  data:   FetchAllResult[];
  errors: { symbol: string; message: string }[];
}

/**
 * COINS listesindeki tüm sembolleri döngüye sokarak mum verilerini çeker.
 * Hata izolasyonu: bir sembol başarısız olursa diğerleri etkilenmez.
 * Her istek arasında REQUEST_DELAY_MS kadar ek bekleme uygulanır.
 *
 * @param onProgress  Her sembol tamamlandığında çağrılan opsiyonel callback.
 */
export async function fetchAllCandles(
  onProgress?: (symbol: string, index: number, total: number) => void,
): Promise<FetchAllReport> {
  const data:   FetchAllResult[]                       = [];
  const errors: { symbol: string; message: string }[] = [];

  for (let i = 0; i < COINS.length; i++) {
    const symbol = COINS[i];

    if (symbol === undefined) continue;

    try {
      const candles = await fetchCandles(symbol);
      data.push({ symbol, candles });
      onProgress?.(symbol, i + 1, COINS.length);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push({ symbol, message });
      console.warn(`[Fetcher] ⚠️  ${symbol} verisi alınamadı: ${message}`);
    }

    // Son istekten sonra beklemeye gerek yok
    if (i < COINS.length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  return { data, errors };
}
