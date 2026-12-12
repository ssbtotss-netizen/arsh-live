'use client';
import { useEffect, useRef, useState } from 'react';
import type { HubState, OverlayStyle } from '@batoot/shared';
import { api, wsUrl } from '@/lib/api';
import { connectHub, detectHub } from '@/lib/hub';
import type { Locale } from '@/i18n';
import { AlertStage, type AlertStageHandle } from './alert-stage';
import { OverlayView } from './overlay-view';

const TRANSPARENT = 'html,body{background:transparent!important;overflow:hidden}';

function fromB64(s: string): unknown {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  } catch {
    return {};
  }
}

/** أوفرلاي بخلفية شفافة — يتحدث تصميمه وبياناته لحظياً بدون إعادة إضافة الرابط */
export function OverlayClient({ locale }: { locale: Locale }) {
  const [type, setType] = useState('');
  const [style, setStyle] = useState<Partial<OverlayStyle>>({});
  const [state, setState] = useState<HubState | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get('id') ?? '';
    const k = q.get('k') ?? '';
    if (q.get('cloud') === '1') {
      api<{ type: string; style: Partial<OverlayStyle> }>(`/overlays/${encodeURIComponent(id)}/public?k=${encodeURIComponent(k)}`)
        .then((o) => {
          setType(o.type);
          setStyle(o.style);
        })
        .catch(() => setErr('رابط غير صالح'));
      const ws = connectHub({ mode: 'ws', url: wsUrl(), role: 'overlay', token: k, client: id });
      const off = ws.on((m) => {
        if (m.t === 'overlayConfig' && m.id === id) {
          setType(m.config.type);
          setStyle(m.config.style);
        } else if (m.t === 'state') setState(m.s);
      });
      return () => {
        off();
        ws.close();
      };
    }
    setType(q.get('type') ?? 'top-supporters');
    if (q.get('s')) setStyle(fromB64(q.get('s')!) as Partial<OverlayStyle>);
    const d = detectHub();
    const h = connectHub({ mode: d.mode, url: d.url, token: d.token, role: 'overlay' });
    const off = h.on((m) => {
      if (m.t === 'state') setState(m.s);
      else if (m.t === 'overlayConfig' && m.id === id) {
        setType(m.config.type);
        setStyle(m.config.style);
      }
    });
    return () => {
      off();
      h.close();
    };
  }, []);

  return (
    <div className="p-4">
      <style>{TRANSPARENT}</style>
      {err ? <div className="text-sm text-danger">{err}</div> : type && <OverlayView type={type} style={style} state={state} locale={locale} />}
    </div>
  );
}

/** صندوق التنبيهات لمصدر المتصفح: طابور بلا تداخل، تخطي وكتم من الاستوديو أو الجوال */
export function AlertBoxClient({ locale }: { locale: Locale }) {
  const stage = useRef<AlertStageHandle>(null);
  useEffect(() => {
    const d = detectHub();
    const h = connectHub({ mode: d.mode, url: d.url, token: d.token, role: 'alerts' });
    const off = h.on((m) => {
      if (m.t === 'alert') stage.current?.play(m.a);
      else if (m.t === 'control') {
        if (m.a === 'alerts.skip') stage.current?.skip();
        if (m.a === 'alerts.mute' || m.a === 'panic') stage.current?.mute(true);
        if (m.a === 'alerts.unmute' || m.a === 'resume') stage.current?.mute(false);
      }
    });
    return () => {
      off();
      h.close();
    };
  }, []);
  return (
    <div className="fixed inset-0">
      <style>{TRANSPARENT}</style>
      <AlertStage ref={stage} locale={locale} className="absolute inset-0" />
    </div>
  );
}
