'use client';
import { useEffect, useRef } from 'react';
import { GAME_MODULES, GameHost, type Difficulty } from '@batoot/games';
import type { PerfMode } from '@batoot/shared';
import type { HubClient } from '@/lib/hub';
import type { Locale } from '@/i18n';

export interface GamePlayerProps {
  gameId: string;
  locale: Locale;
  hub?: HubClient | null;
  orientation?: 'auto' | 'portrait' | 'landscape';
  difficulty?: Difficulty;
  perf?: PerfMode;
  /** معاينة حية تلقائية (للمتجر) بتأثيرات تجريبية عشوائية */
  attract?: boolean;
  className?: string;
  onHost?: (h: GameHost | null) => void;
}

export function GamePlayer({ gameId, locale, hub, orientation = 'auto', difficulty = 'normal', perf = 'balanced', attract, className, onHost }: GamePlayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const hostRef = useRef<GameHost | null>(null);

  useEffect(() => {
    const mod = GAME_MODULES[gameId];
    const el = ref.current;
    if (!mod || !el) return;
    let host: GameHost | null = null;
    let alive = true;
    let iv: ReturnType<typeof setInterval> | undefined;
    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(() => {
      if (!alive) return;
      host = new GameHost(el, mod, {
        lang: locale,
        orientation,
        difficulty,
        perf: attract ? 'economy' : perf,
        attract,
        autoRestartMs: attract ? 2500 : 7000,
        onState: (s) => hub?.send({ t: 'gameState', g: s }),
        onAck: (id, ok) => {
          if (!id.startsWith('local-test')) hub?.send({ t: 'ack', id, ok });
        },
      });
      host.audio.setMuted(!!attract);
      hostRef.current = host;
      onHost?.(host);
      if (attract) {
        host.game.actions?.forEach((a) => a.id === 'test-ducks' && a.run());
        setTimeout(() => host?.game.actions?.find((a) => a.id === 'start')?.run(), 1200);
        const effects = mod.meta.effects.filter((e) => !['mega', 'storm', 'airstrike', 'fog', 'darkness'].includes(e.id));
        const names = ['نوره', 'سلطان', 'ريم', 'Majed', 'جود', 'تركي'];
        iv = setInterval(() => {
          const e = effects[Math.floor(Math.random() * effects.length)];
          host?.testEffect(e.id, 1 + Math.floor(Math.random() * 2), names[Math.floor(Math.random() * names.length)]);
        }, 1400);
      }
    });
    const off = hub?.on((m) => {
      if (!host) return;
      if (m.t === 'effect') host.applyEffect(m.c);
      else if (m.t === 'event') host.onEvent(m.e);
      else if (m.t === 'control') host.control(m.a, m.v);
    });
    return () => {
      alive = false;
      clearInterval(iv);
      off?.();
      host?.destroy();
      hostRef.current = null;
      onHost?.(null);
    };
    // إعادة الإنشاء فقط عند تغيير اللعبة أو اللغة أو المحور
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, locale, hub, attract]);

  useEffect(() => hostRef.current?.setOrientation(orientation), [orientation]);
  useEffect(() => hostRef.current?.setDifficulty(difficulty), [difficulty]);
  useEffect(() => {
    if (!attract) hostRef.current?.setPerf(perf);
  }, [perf, attract]);

  return <div ref={ref} className={className ?? 'relative h-full w-full bg-black'} />;
}
