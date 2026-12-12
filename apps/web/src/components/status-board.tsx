'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, apiBase } from '@/lib/api';
import { tr, type Locale } from '@/i18n';
import { Btn, Card, Dot } from './ui';

interface Status {
  ok: boolean;
  version: string;
  uptimeSec: number;
  components: { name: string; ok: boolean; latencyMs?: number; detail?: string }[];
  checkedAt: string;
}

export function StatusBoard({ locale }: { locale: Locale }) {
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const [s, setS] = useState<Status | null>(null);
  const [err, setErr] = useState(false);
  const [rtt, setRtt] = useState<number | null>(null);
  const load = useCallback(async () => {
    const t0 = performance.now();
    try {
      const r = await api<Status>('/status');
      setRtt(Math.round(performance.now() - t0));
      setS(r);
      setErr(false);
    } catch {
      setErr(true);
      setS(null);
    }
  }, []);
  useEffect(() => {
    load();
    const iv = setInterval(load, 15000);
    return () => clearInterval(iv);
  }, [load]);
  const names: Record<string, string> = { api: t('خادم المنصة (API)', 'Platform API'), database: t('قاعدة البيانات', 'Database'), events: t('خدمة الأحداث (WebSocket)', 'Event service (WebSocket)'), payments: t('بوابة الدفع', 'Payment gateway'), cache: t('الذاكرة المؤقتة (Redis)', 'Cache (Redis)') };
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-4">
        <Dot ok={err ? false : s ? s.ok : null} />
        <div className="font-display text-xl font-extrabold">
          {err ? t('تعذر الوصول للخادم', 'Server unreachable') : !s ? t('جارٍ الفحص…', 'Checking…') : s.ok ? t('كل الأنظمة تعمل', 'All systems operational') : t('بعض الخدمات متأثرة', 'Partial degradation')}
        </div>
        <span className="font-tech text-sm text-muted" dir="ltr">{apiBase()}</span>
        {rtt !== null && !err && <span className="font-tech text-sm text-neon">RTT {rtt}ms</span>}
        <Btn size="sm" variant="soft" className="ms-auto" onClick={load}>{t('إعادة الفحص', 'Re-check')}</Btn>
      </Card>
      {s && (
        <div className="grid gap-3 sm:grid-cols-2">
          {s.components.map((c) => (
            <Card key={c.name} className="flex items-center gap-3">
              <Dot ok={c.ok} />
              <span className="font-bold">{names[c.name] ?? c.name}</span>
              <span className="ms-auto font-tech text-sm text-muted">{c.latencyMs !== undefined ? `${c.latencyMs}ms` : ''} {c.detail ?? ''}</span>
            </Card>
          ))}
        </div>
      )}
      {s && (
        <p className="font-tech text-xs text-muted">
          v{s.version} • uptime {Math.floor(s.uptimeSec / 3600)}h {Math.floor((s.uptimeSec % 3600) / 60)}m • {new Date(s.checkedAt).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-GB')}
        </p>
      )}
    </div>
  );
}
