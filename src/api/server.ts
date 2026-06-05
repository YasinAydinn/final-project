import express from 'express';
import cors from 'cors';
import { getLatestSignals } from '../db';

export function startApiServer(port: number = 3000) {
  const app = express();

  // Middlewares
  app.use(cors());
  app.use(express.json());

  // Routes
  app.get('/api/signals', async (_req, res) => {
    try {
      const signals = await getLatestSignals();
      res.json({
        success: true,
        count: signals.length,
        data: signals,
      });
    } catch (error) {
      console.error('[API] Veritabanı sorgusu başarısız:', error);
      res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
  });

  // Start listener
  app.listen(port, () => {
    console.log(`\x1b[35m[API]\x1b[0m   Signals REST API erişime açıldı: http://localhost:${port}/api/signals`);
  });

  return app;
}
