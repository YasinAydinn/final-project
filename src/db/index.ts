import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { type ScanResult } from '../analyzer/scanner';

// ─── Prisma v7: PrismaClient ve tip dosyaları generated path'ten alınır ──────
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require('../generated/prisma/client') as typeof import('../generated/prisma/client');

// ─── Prisma v7: Driver Adapter zorunlu ───────────────────────────────────────
const dbUrl = process.env['DATABASE_URL'] ?? 'file:./dev.db';
const adapter = new PrismaBetterSqlite3({ url: dbUrl });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const prisma = new PrismaClient({ adapter } as any);

/**
 * Tarama sonuçlarını (formasyonları) veritabanına kaydeder.
 * Çift kayıtları (aynı mumda daha önce kaydedilmiş bir formasyon var ise) atlar.
 * @param signals - Taramadan çıkan formasyon sonuçları
 */
export async function saveSignals(signals: ScanResult[]): Promise<void> {
  for (const signal of signals) {
    try {
      // Benzersiz kompozit anahtara göre duplicate önleme.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (prisma as any).signal.upsert({
        where: {
          symbol_timeframe_pattern_timestamp: {
            symbol:    signal.symbol,
            timeframe: signal.timeframe,
            pattern:   signal.pattern,
            timestamp: signal.timestamp,
          },
        },
        update: {},
        create: {
          symbol:    signal.symbol,
          timeframe: signal.timeframe,
          pattern:   signal.pattern,
          timestamp: signal.timestamp,
        },
      });
    } catch (error) {
      console.error(`[DB] Signal kaydedilemedi (${signal.symbol} - ${signal.pattern}):`, error);
    }
  }
}

/**
 * Veritabanına kaydedilmiş en güncel sinyalleri getirir.
 * @param limit - Maksimum getirilecek kayıt sayısı (varsayılan 50)
 * @returns Signal dizisi
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getLatestSignals(limit: number = 50): Promise<any[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (prisma as any).signal.findMany({
    orderBy: { createdAt: 'desc' },
    take:    limit,
  });
}
