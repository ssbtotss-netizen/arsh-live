import 'reflect-metadata';
import { Module, type DynamicModule, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AuthGuard, AdminGuard, CONFIG, DB, ErrorFilter, loadConfig, setRateLimitScale, type Config } from './common';
import { migrate, openDb, seed, type Db } from './db';
import { AdminController } from './modules/admin';
import { AuthController, AuthService } from './modules/auth';
import { BillingController, BillingService, GATEWAY, MoyasarGateway, PlansController, type PaymentGateway } from './modules/billing';
import { AgencyController, DeveloperController } from './modules/community';
import { IntegrationsController, KickService } from './modules/integrations';
import { CatalogController, StatusController, SupportController } from './modules/misc';
import { OverlaysController } from './modules/overlays';
import { RealtimeService } from './modules/realtime';

@Module({})
class AppModule {
  static register(db: Db, cfg: Config, gateway: PaymentGateway | null): DynamicModule {
    return {
      module: AppModule,
      controllers: [
        AuthController,
        PlansController,
        BillingController,
        OverlaysController,
        IntegrationsController,
        SupportController,
        CatalogController,
        StatusController,
        AgencyController,
        DeveloperController,
        AdminController,
      ],
      providers: [
        { provide: DB, useValue: db },
        { provide: CONFIG, useValue: cfg },
        { provide: GATEWAY, useValue: gateway },
        AuthService,
        BillingService,
        RealtimeService,
        KickService,
        AuthGuard,
        AdminGuard,
      ],
    };
  }
}

export interface AppHandle {
  app: INestApplication;
  db: Db;
  cfg: Config;
  realtime: RealtimeService;
}

export async function createApp(opts: { db?: Db; config?: Partial<Config>; gateway?: PaymentGateway | null; logger?: boolean } = {}): Promise<AppHandle> {
  const cfg = { ...loadConfig(), ...opts.config };
  const db = opts.db ?? (await openDb({ url: process.env.DATABASE_URL, dataDir: process.env.PGLITE_DIR ?? (process.env.DATABASE_URL ? undefined : './data/pglite') }));
  setRateLimitScale(cfg.rateLimitScale);
  await migrate(db);
  await seed(db);
  const gateway = opts.gateway !== undefined ? opts.gateway : cfg.moyasarSecret ? new MoyasarGateway(cfg.moyasarSecret) : null;
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(db, cfg, gateway), { rawBody: true, logger: opts.logger === false ? false : ['error', 'warn', 'log'] });
  app.useGlobalFilters(new ErrorFilter());
  app.disable('x-powered-by');
  // عدد الوسطاء أمام الخادم (Nginx أو موازن Render = 1). اجعله 0 إذا كان الخادم مكشوفاً مباشرة
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
  app.useBodyParser('json', { limit: '2mb' });
  app.enableCors({
    origin: (origin, cb) => cb(null, !origin || cfg.webOrigins.includes(origin)),
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  app.use((_req: unknown, res: { setHeader(k: string, v: string): void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });
  await app.init();
  const realtime = app.get(RealtimeService);
  await realtime.attach(app.getHttpServer());
  return { app, db, cfg, realtime };
}
