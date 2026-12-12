// نقطة تشغيل خادم الإنتاج: node server/server.mjs
// المتغيرات: PORT · HOST · DATABASE_URL (اختياري: Postgres مُدار) · HOOVER_DATA (قرص دائم) · HOOVER_SECRET (مفتاح التشفير) · PUBLIC_URL · TRUST_PROXY=1
import { createApp } from './app.mjs';

const app = await createApp();
const port = await app.listen(Number(process.env.PORT || 4600), process.env.HOST || '0.0.0.0');
console.log(`BATOOT GAMING — Super Hoover server on :${port} (db: ${app.db.kind})`);
const stop = async () => {
  try {
    await app.close();
  } finally {
    process.exit(0);
  }
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
