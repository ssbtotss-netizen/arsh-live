import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve, sep } from 'node:path';

export interface ModFile {
  /** المسار داخل مجلد الهدف (نسبي) */
  to: string;
  /** محتوى الملف (نص أو Buffer) */
  content: string | Buffer;
}

export interface ModPackage {
  id: string;
  version: string;
  gameId: string;
  files: ModFile[];
  conflicts?: string[];
}

interface InstalledFile {
  path: string;
  sha256: string;
  /** هل كان هناك ملف أصلي تم نسخه احتياطياً قبل الاستبدال */
  backedUp: boolean;
}

interface Installed {
  id: string;
  version: string;
  gameId: string;
  root: string;
  files: InstalledFile[];
  installedAt: string;
  conflicts: string[];
  /** محتوى الملفات للإصلاح دون الحاجة لإعادة التحميل */
  payloadDir: string;
}

export class ModError extends Error {
  constructor(
    public code: 'CONFLICT' | 'NOT_INSTALLED' | 'UNSAFE_PATH' | 'ALREADY_INSTALLED',
    message: string,
  ) {
    super(message);
  }
}

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

/** يضمن أن المسار يبقى داخل مجلد الهدف (منع ../../ للخروج) */
function safeJoin(root: string, rel: string): string {
  const full = resolve(root, normalize(rel));
  const r = relative(resolve(root), full);
  if (!r || r.startsWith('..') || r.includes(`..${sep}`) || /^[a-zA-Z]:/.test(rel) || rel.startsWith('/') || rel.startsWith('\\')) throw new ModError('UNSAFE_PATH', `مسار غير آمن: ${rel}`);
  return full;
}

/**
 * مدير المودات: تثبيت بضغطة، نسخ احتياطي لكل ملف يُستبدل، إزالة تعيد الأصل، تحديث، فحص وإصلاح، كشف تعارضات.
 * يحفظ سجل المودات المثبتة في ملف JSON داخل مجلد بيانات البرنامج.
 */
export class ModInstaller {
  private registryPath: string;
  private reg: Record<string, Installed>;

  constructor(private dataDir: string) {
    mkdirSync(dataDir, { recursive: true });
    this.registryPath = join(dataDir, 'installed-mods.json');
    this.reg = existsSync(this.registryPath) ? JSON.parse(readFileSync(this.registryPath, 'utf8')) : {};
  }

  private save() {
    // كتابة ذرّية: ملف مؤقت ثم إعادة تسمية لتجنب فساد السجل عند انقطاع الكهرباء
    const tmp = `${this.registryPath}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.reg, null, 2));
    renameSync(tmp, this.registryPath);
  }

  list() {
    return Object.values(this.reg).map((m) => ({ id: m.id, version: m.version, gameId: m.gameId, root: m.root, files: m.files.length, installedAt: m.installedAt }));
  }

  isInstalled(id: string) {
    return !!this.reg[id];
  }

  /** التعارضات: ملفات مشتركة مع مود آخر أو تعارض معلن */
  conflicts(pkg: ModPackage, root: string): string[] {
    const out: string[] = [];
    const mine = new Set(pkg.files.map((f) => safeJoin(root, f.to)));
    for (const m of Object.values(this.reg)) {
      if (m.id === pkg.id) continue;
      if (pkg.conflicts?.includes(m.id) || m.conflicts.includes(pkg.id)) out.push(`${m.id}: تعارض معلن`);
      for (const f of m.files) if (mine.has(f.path)) out.push(`${m.id}: ${relative(root, f.path)}`);
    }
    return out;
  }

  install(pkg: ModPackage, root: string): Installed {
    if (this.reg[pkg.id]) throw new ModError('ALREADY_INSTALLED', `${pkg.id} مثبت بالفعل — استخدم التحديث`);
    const c = this.conflicts(pkg, root);
    if (c.length) throw new ModError('CONFLICT', `تعارض مع مودات أخرى: ${c.join('، ')}`);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = join(this.dataDir, 'backups', pkg.id, stamp);
    const payloadDir = join(this.dataDir, 'payloads', pkg.id, pkg.version);
    const files: InstalledFile[] = [];
    try {
      for (const f of pkg.files) {
        const dest = safeJoin(root, f.to);
        const buf = Buffer.isBuffer(f.content) ? f.content : Buffer.from(f.content);
        let backedUp = false;
        if (existsSync(dest)) {
          const b = join(backupDir, f.to);
          mkdirSync(dirname(b), { recursive: true });
          copyFileSync(dest, b);
          backedUp = true;
        }
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, buf);
        const p = join(payloadDir, f.to);
        mkdirSync(dirname(p), { recursive: true });
        writeFileSync(p, buf);
        files.push({ path: dest, sha256: sha(buf), backedUp });
      }
    } catch (err) {
      // تراجع: نعيد كل ما غيّرناه قبل الفشل
      this.rollback(files, root, backupDir);
      throw err;
    }
    const rec: Installed = { id: pkg.id, version: pkg.version, gameId: pkg.gameId, root, files, installedAt: new Date().toISOString(), conflicts: pkg.conflicts ?? [], payloadDir };
    (rec as Installed & { backupDir: string }).backupDir = backupDir;
    this.reg[pkg.id] = rec;
    this.save();
    return rec;
  }

  private rollback(files: InstalledFile[], root: string, backupDir: string) {
    for (const f of files) {
      const rel = relative(root, f.path);
      const b = join(backupDir, rel);
      if (f.backedUp && existsSync(b)) copyFileSync(b, f.path);
      else rmSync(f.path, { force: true });
    }
  }

  uninstall(id: string) {
    const m = this.reg[id] as (Installed & { backupDir?: string }) | undefined;
    if (!m) throw new ModError('NOT_INSTALLED', `${id} غير مثبت`);
    this.rollback(m.files, m.root, m.backupDir ?? '');
    delete this.reg[id];
    this.save();
  }

  update(pkg: ModPackage, root: string) {
    if (this.reg[pkg.id]) this.uninstall(pkg.id);
    return this.install(pkg, root);
  }

  /** فحص سلامة الملفات المثبتة بالبصمة */
  verify(id: string): { ok: boolean; missing: string[]; modified: string[] } {
    const m = this.reg[id];
    if (!m) throw new ModError('NOT_INSTALLED', `${id} غير مثبت`);
    const missing: string[] = [];
    const modified: string[] = [];
    for (const f of m.files) {
      if (!existsSync(f.path)) missing.push(f.path);
      else if (sha(readFileSync(f.path)) !== f.sha256) modified.push(f.path);
    }
    return { ok: !missing.length && !modified.length, missing, modified };
  }

  /** إصلاح أخطاء التثبيت: إعادة كتابة الملفات المفقودة أو التالفة من النسخة المحفوظة */
  repair(id: string): number {
    const m = this.reg[id];
    const v = this.verify(id);
    let n = 0;
    for (const p of [...v.missing, ...v.modified]) {
      const src = join(m.payloadDir, relative(m.root, p));
      mkdirSync(dirname(p), { recursive: true });
      copyFileSync(src, p);
      n++;
    }
    return n;
  }
}
