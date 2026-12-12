import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { satisfies, scanSource, validateManifest } from '../src';

const example = JSON.parse(readFileSync(new URL('../examples/storm-pack/batoot-gaming.json', import.meta.url), 'utf8'));

describe('batoot-gaming.json', () => {
  it('يقبل المثال الرسمي', () => {
    const r = validateManifest(example);
    expect(r.ok).toBe(true);
    expect(r.issues.filter((i) => i.severity === 'error')).toHaveLength(0);
  });
  it('يرفض المسارات الخارجة عن مجلد الإضافة والمعرفات غير الصالحة', () => {
    expect(validateManifest({ ...example, entry: '../../evil.js' }).ok).toBe(false);
    expect(validateManifest({ ...example, id: 'Bad Id' }).ok).toBe(false);
    expect(validateManifest({ ...example, version: '1.0' }).ok).toBe(false);
    expect(validateManifest({ ...example, files: [{ from: 'a', to: 'C:/Windows/x.dll' }], permissions: ['game-files'] }).ok).toBe(false);
    expect(validateManifest({ ...example, files: [{ from: 'a', to: 'mods/a.zip' }] }).ok).toBe(false);
  });
  it('يكشف التأثيرات المكررة', () => {
    const dup = { ...example, effects: [example.effects[0], example.effects[0]] };
    expect(validateManifest(dup).ok).toBe(false);
  });
});

describe('الفحص الأمني', () => {
  it('يرفض eval والشبكة غير المعلنة', () => {
    const issues = scanSource('fetch("https://x"); eval("1")', { permissions: [] });
    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(2);
  });
  it('يسمح بالشبكة مع صلاحيتها كتحذير', () => {
    const issues = scanSource('fetch("https://x")', { permissions: ['network'] });
    expect(issues.every((i) => i.severity === 'warning')).toBe(true);
  });
  it('المثال الرسمي نظيف', () => {
    const code = readFileSync(new URL('../examples/storm-pack/dist/index.js', import.meta.url), 'utf8');
    expect(scanSource(code, example)).toHaveLength(0);
  });
});

describe('توافق الإصدارات', () => {
  it('يطابق النطاقات', () => {
    expect(satisfies('0.1.0', '>=0.1.0 <1.0.0')).toBe(true);
    expect(satisfies('1.2.0', '>=0.1.0 <1.0.0')).toBe(false);
    expect(satisfies('1.4.2', '^1.2.0')).toBe(true);
    expect(satisfies('2.0.0', '^1.2.0')).toBe(false);
  });
});
