/**
 * Belirtilen süre kadar (ms) bekleyen asenkron yardımcı fonksiyon.
 * API rate limit yönetimi için kullanılır.
 */
export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));
