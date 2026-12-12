import { createApp } from './app';

const port = Number(process.env.PORT ?? 4000);
const { app, cfg, db } = await createApp();
await app.listen(port, '0.0.0.0');
console.log(`[batoot] API on :${port} • db=${db.kind} • payments=${cfg.moyasarSecret ? 'moyasar' : cfg.bank ? 'bank_transfer' : 'NOT CONFIGURED'} • env=${cfg.env}`);

const shutdown = async () => {
  await app.close();
  await db.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
