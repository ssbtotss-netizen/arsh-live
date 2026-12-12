'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { AlertPlayer } from '@batoot/games';
import type { AlertCommand } from '@batoot/shared';
import type { Locale } from '@/i18n';

export interface AlertStageHandle {
  play(a: AlertCommand): void;
  skip(): void;
  clear(): void;
  mute(m: boolean): void;
}

/** مسرح التنبيهات بخلفية شفافة — يُستخدم في مصدر المتصفح والمتجر والاستوديو */
export const AlertStage = forwardRef<AlertStageHandle, { locale: Locale; className?: string; muted?: boolean }>(function AlertStage({ locale, className, muted }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<AlertPlayer | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const p = new AlertPlayer(box.current, { lang: locale });
    player.current = p;
    return () => {
      p.destroy();
      player.current = null;
    };
  }, [locale]);
  useEffect(() => {
    if (player.current) player.current.audio.setMuted(!!muted);
  }, [muted]);
  useImperativeHandle(ref, () => ({
    play: (a) => {
      player.current?.audio.resume();
      player.current?.enqueue(a);
    },
    skip: () => player.current?.skip(),
    clear: () => player.current?.clear(),
    mute: (m) => player.current?.setMuted(m),
  }));
  return <div ref={box} className={className ?? 'relative aspect-video w-full'} />;
});

export function sampleAlert(design: string, locale: Locale, name = 'نوره'): AlertCommand {
  return {
    id: `preview-${Math.random().toString(36).slice(2)}`,
    design,
    viewer: { id: 'preview', name },
    title: locale === 'ar' ? `${name} أرسلت أسد ×1` : `${name} sent Lion ×1`,
    durationMs: design.endsWith('-scene') ? (design === 'firestorm-scene' ? 12000 : 10000) : 5000,
    volume: 0.7,
    priority: 5,
    test: true,
  };
}
