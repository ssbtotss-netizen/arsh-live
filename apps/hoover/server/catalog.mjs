// مكتبة الهدايا المركزية على الخادم: كتالوج مشترك (من مزود الربط أو أحداث حقيقية) + تفضيلات كل صانع محتوى
// لا أسماء ولا أسعار مخترعة: كل سجل يحمل مصدره، والإدخال اليدوي يبقى «غير مؤكد».
const httpsUrl = (v) => {
  const s = Array.isArray(v) ? v[0] : v && typeof v === 'object' ? (v.url_list?.[0] ?? v.urlList?.[0] ?? v.url?.[0] ?? v.uri ?? v.url) : v;
  return typeof s === 'string' && /^https:\/\//.test(s) ? s.slice(0, 700) : null;
};

export const CATALOG_SQL = `
  create table if not exists gift_catalog (
    id text primary key,
    name text not null,
    coins integer,
    image text,
    animated text,
    tags jsonb not null default '[]'::jsonb,
    source text not null,
    verified boolean not null default false,
    region text,
    first_seen timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  create index if not exists gift_catalog_coins on gift_catalog(coins);
  create table if not exists app_meta (key text primary key, value jsonb not null);
  alter table creators add column if not exists gift_prefs jsonb not null default '{}'::jsonb;
`;

/** تحويل استجابة كتالوج المزود: data.gifts[] = { id, name, diamond_count, icon, image? } */
export function parseProviderGifts(json) {
  const list = json?.data?.gifts ?? json?.gifts ?? json?.data ?? [];
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const g of list) {
    const id = g?.id ?? g?.giftId ?? g?.gift_id;
    const name = typeof g?.name === 'string' ? g.name.trim().slice(0, 80) : '';
    if ((typeof id !== 'number' && typeof id !== 'string') || !name) continue;
    const coins = Number(g.diamond_count ?? g.diamondCount ?? g.coins);
    out.push({
      id: String(id).slice(0, 40),
      name,
      coins: Number.isFinite(coins) && coins >= 0 ? Math.round(coins) : null,
      image: httpsUrl(g.icon) ?? httpsUrl(g.image) ?? httpsUrl(g.icon_url),
      animated: httpsUrl(g.preview_image) ?? httpsUrl(g.animation) ?? null,
      tags: Array.isArray(g.tags) ? g.tags.filter((t) => typeof t === 'string').slice(0, 8) : [],
      source: 'provider',
      verified: true,
    });
  }
  return out;
}

export function catalogApi(db) {
  const known = new Map();
  let chain = Promise.resolve();
  const meta = async (k) => (await db.one('select value from app_meta where key = $1', [k]))?.value ?? null;
  const setMeta = (k, v) => db.query('insert into app_meta (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value', [k, JSON.stringify(v)]);

  async function upsert(gifts, { overwriteProvider = true } = {}) {
    let added = 0,
      updated = 0;
    for (let i = 0; i < gifts.length; i += 200) {
      const chunk = gifts.slice(i, i + 200);
      const ids = chunk.map((g) => g.id);
      const existing = new Map((await db.query('select id, name, coins, image, source from gift_catalog where id = any($1)', [ids])).map((r) => [r.id, r]));
      for (const g of chunk) {
        const ex = existing.get(g.id);
        if (!ex) {
          const ins = await db.query('insert into gift_catalog (id, name, coins, image, animated, tags, source, verified) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (id) do nothing returning id', [g.id, g.name, g.coins, g.image, g.animated ?? null, JSON.stringify(g.tags ?? []), g.source, !!g.verified]);
          if (ins.length) added++;
        } else if (ex.name !== g.name || ex.coins !== g.coins || (g.image && ex.image !== g.image)) {
          // بيانات المزود لها الأولوية؛ الأحداث الحقيقية تكمل الناقص فقط
          if (ex.source === 'provider' && g.source !== 'provider' && !overwriteProvider) continue;
          await db.query(
            `update gift_catalog set name = $2, coins = coalesce($3, coins), image = coalesce($4, image), animated = coalesce($5, animated),
             source = case when source = 'provider' then 'provider' else $6 end, verified = verified or $7, updated_at = now() where id = $1`,
            [g.id, g.name, g.coins, g.image, g.animated ?? null, g.source, !!g.verified],
          );
          updated++;
        }
      }
    }
    return { added, updated };
  }

  return {
    async list(userId) {
      const prefs = (await db.one('select gift_prefs from creators where user_id = $1', [userId]))?.gift_prefs ?? {};
      const rows = await db.query('select id, name, coins, image, animated, tags, source, verified, extract(epoch from first_seen)*1000 as first_seen, extract(epoch from updated_at)*1000 as updated_at from gift_catalog order by coins asc nulls last, name asc limit 6000');
      const seenAt = Number(prefs.seenAt ?? 0);
      const fav = new Set(prefs.fav ?? []);
      const nameAr = prefs.nameAr ?? {};
      const gifts = rows.map((r) => ({
        id: r.id,
        name: r.name,
        nameAr: nameAr[r.id] || undefined,
        coins: r.coins,
        image: r.image ?? undefined,
        animated: r.animated ?? undefined,
        tags: r.tags ?? [],
        source: r.source,
        verified: r.verified,
        firstSeen: Number(r.first_seen),
        updatedAt: Number(r.updated_at),
        isNew: Number(r.first_seen) > seenAt,
        favorite: fav.has(r.id),
      }));
      for (const m of Object.values(prefs.manual ?? {})) gifts.push({ ...m, nameAr: nameAr[m.id] || m.nameAr, favorite: fav.has(m.id), isNew: false });
      const pm = (await meta('provider')) ?? {};
      return {
        gifts,
        meta: { source: pm.source ?? null, updatedAt: pm.updatedAt ?? null, providerTotal: pm.total ?? 0, error: pm.error ?? null, total: gifts.length, newCount: gifts.filter((g) => g.isNew).length, discovered: rows.filter((r) => r.source === 'event').length },
      };
    },
    /** كتالوج المزود: TikTool GET /webcast/gift_info (header x-api-key) — الكتالوج الكامل يحتاج باقة أعلى لديهم */
    async refreshFromProvider(apiKey, base = process.env.TIKTOOL_API_BASE || 'https://api.tik.tools') {
      let res;
      try {
        res = await fetch(`${base}/webcast/gift_info`, { headers: { 'x-api-key': apiKey, accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      } catch (e) {
        await setMeta('provider', { ...((await meta('provider')) ?? {}), error: `تعذر الوصول للمزود: ${e.message}`, triedAt: Date.now() });
        return { ok: false, error: 'تعذر الوصول لمزود الربط' };
      }
      if (res.status === 401 || res.status === 403) {
        const error = 'المزود رفض الطلب: تحقق من المفتاح أو أن باقتك لديهم تشمل كتالوج الهدايا';
        await setMeta('provider', { ...((await meta('provider')) ?? {}), error, triedAt: Date.now() });
        return { ok: false, error };
      }
      if (!res.ok) return { ok: false, error: `رد المزود: ${res.status}` };
      let json;
      try {
        json = await res.json();
      } catch {
        return { ok: false, error: 'رد غير مفهوم من المزود' };
      }
      const gifts = parseProviderGifts(json).slice(0, 6000);
      if (!gifts.length) return { ok: false, error: 'لم يرسل المزود أي هدايا' };
      const r = await upsert(gifts);
      await setMeta('provider', { source: 'TikTool · gift_info', updatedAt: Date.now(), total: gifts.length, error: null });
      return { ok: true, ...r, total: gifts.length };
    },
    /** هدية وصلت في حدث حقيقي: تُضاف لقسم المكتشفة إذا كانت بياناتها كافية (مع ذاكرة مؤقتة حتى لا يُستعلم عن كل هدية) */
    async discover(g) {
      if (!g?.id || !g.name || g.id === 'gift') return false;
      const item = { id: String(g.id).slice(0, 40), name: String(g.name).slice(0, 80), coins: Number.isFinite(g.coins) ? Math.round(g.coins) : null, image: httpsUrl(g.image), source: 'event', verified: true };
      const sig = `${item.name}|${item.coins}|${item.image ?? ''}`;
      if (known.get(item.id) === sig) return false;
      known.set(item.id, sig);
      if (known.size > 20000) known.clear();
      const run = chain.then(() => upsert([item], { overwriteProvider: false }));
      chain = run.catch(() => undefined);
      const r = await run;
      return r.added > 0;
    },
    async prefs(userId, fn) {
      const cur = (await db.one('select gift_prefs from creators where user_id = $1', [userId]))?.gift_prefs ?? {};
      const next = fn(structuredClone(cur)) ?? cur;
      await db.query('update creators set gift_prefs = $2 where user_id = $1', [userId, JSON.stringify(next)]);
      return next;
    },
    upsert,
  };
}
