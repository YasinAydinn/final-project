import 'dotenv/config';
import { fetchAllCandles } from './fetcher/binanceFetcher';
import { scanMarkets } from './analyzer/scanner';
import { saveSignals } from './db';
import { startApiServer } from './api/server';

// ─── Renk Kodları (ANSI) ──────────────────────────────────────────────────────
const CLR = {
  reset:  '\x1b[0m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
};

// ─── Logger Yardımcıları ──────────────────────────────────────────────────────
const log = {
  info:    (msg: string) => console.log(`${CLR.cyan}[INFO]${CLR.reset}  ${msg}`),
  success: (msg: string) => console.log(`${CLR.green}[OK]${CLR.reset}    ${msg}`),
  warn:    (msg: string) => console.warn(`${CLR.yellow}[WARN]${CLR.reset}  ${msg}`),
  error:   (msg: string) => console.error(`${CLR.red}[ERROR]${CLR.reset} ${msg}`),
  divider: ()            => console.log(`${CLR.dim}${'─'.repeat(55)}${CLR.reset}`),
};

// ─── Ana Tarama Döngüsü ───────────────────────────────────────────────────────

async function runCycle(): Promise<void> {
  log.divider();
  console.log(`${CLR.bold}  🔍 Pattern Scanner — Tarama Döngüsü Başladı${CLR.reset}`);
  log.divider();

  const startTime = Date.now();

  try {
    const { data, errors } = await fetchAllCandles(
      (symbol, index, total) => {
        const bar   = buildProgressBar(index, total);
        const pct   = Math.round((index / total) * 100);
        process.stdout.write(
          `\r${CLR.cyan}[${String(index).padStart(2, '0')}/${total}]${CLR.reset} ${bar} ${pct}% — ${symbol.padEnd(12)}`,
        );
      },
    );

    process.stdout.write('\n');
    log.divider();

    // ── Formasyon Tarama ──
    const scanResults = scanMarkets(data);

    if (scanResults.length > 0) {
      console.log(`\n${CLR.green}${CLR.bold}🎯 Formasyonlar Bulundu (${scanResults.length}):${CLR.reset}`);
      
      const tableData = scanResults.map(r => ({
        Sembol: r.symbol,
        Periyot: r.timeframe,
        Formasyon: r.pattern,
        Tarih: new Date(r.timestamp).toLocaleString('tr-TR')
      }));

      console.table(tableData);

      // Veritabanına kaydet (Duplicate/Eski kayıtlar db seviyesinde upsert ile önlenir)
      await saveSignals(scanResults);
      log.success('Sinyaller veritabanına başarıyla kaydedildi.');
    } else {
      console.log(`\n${CLR.yellow}Hiç formasyon tespit edilemedi.${CLR.reset}`);
    }

    if (errors.length > 0) {
      log.divider();
      for (const { symbol, message } of errors) {
        log.warn(`${CLR.bold}${symbol}${CLR.reset}${CLR.yellow} atlandı → ${message}`);
      }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    log.divider();
    console.log(
      `${CLR.bold}  ✅ Tamamlandı:${CLR.reset} ` +
      `${CLR.green}${data.length} başarılı${CLR.reset} · ` +
      `${errors.length > 0 ? CLR.yellow : CLR.dim}${errors.length} hatalı${CLR.reset} · ` +
      `${CLR.dim}${elapsed}s${CLR.reset}`,
    );
    log.divider();

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log.divider();
    log.error(`Kritik hata — döngü atlandı: ${message}`);
    log.divider();
  }
}

// ─── Progress Bar Oluşturucu ──────────────────────────────────────────────────

function buildProgressBar(current: number, total: number, width = 20): string {
  const filled = Math.round((current / total) * width);
  const empty  = width - filled;
  return `${CLR.green}${'█'.repeat(filled)}${CLR.dim}${'░'.repeat(empty)}${CLR.reset}`;
}

// ─── Giriş Noktası (Daemonization) ────────────────────────────────────────────

async function main() {
  // 1. API Sunucusunu Başlat
  startApiServer(3000);

  // 2. İlk Taramayı Anında Yap
  await runCycle();

  // 3. Otomatik Tarama Döngüsünü Kur (Test için 1 Dakika)
  const CYCLE_INTERVAL_MS = 60 * 1000;
  log.info(`Sistem beklemede. Bir sonraki tarama ${CYCLE_INTERVAL_MS / 1000} saniye sonra...`);
  
  setInterval(async () => {
    await runCycle();
    log.info(`Sistem beklemede. Bir sonraki tarama ${CYCLE_INTERVAL_MS / 1000} saniye sonra...`);
  }, CYCLE_INTERVAL_MS);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`${CLR.red}[FATAL]${CLR.reset} ${message}`);
  process.exit(1);
});
