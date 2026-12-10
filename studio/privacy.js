// B6O6 STUDIO — اكتشاف المعلومات الشخصية في نص الشاشة (يشتغل محلياً على الجهاز فقط)
// المدخل: سطور OCR بكلماتها وإحداثياتها. المخرج: مستطيلات نسبية (0..1) للمناطق اللي لازم تتغبش.
"use strict";

const AR_DIGITS = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9", "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9" };
const normDigits = (t) => String(t || "").replace(/[٠-٩۰-۹]/g, (c) => AR_DIGITS[c]);
const normText = (t) => normDigits(t).toLowerCase().replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ً-ْـ]/g, "");

// الأنماط: جوال (9 أرقام فأكثر مع مسافات/شرطات/+)، بريد، آيبان
const PATTERNS = {
  phone: /(?:\+|00)?\d[\d\s\-().]{7,}\d/g,
  email: /[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/gi,
  iban: /\b[a-z]{2}\d{2}(?:\s?[a-z0-9]{4}){3,7}(?:\s?[a-z0-9]{1,4})?\b/gi,
};
const digitCount = (s) => (s.match(/\d/g) || []).length;

/**
 * @param {{W:number,H:number,lines:{words:{t:string,x:number,y:number,w:number,h:number}[]}[]}} ocr
 * @param {{phone?:boolean,email?:boolean,iban?:boolean,words?:string[]}} cfg
 * @returns {{boxes:{x:number,y:number,w:number,h:number}[], hits:{kind:string,text:string}[]}}
 */
function findPrivate(ocr, cfg) {
  cfg = cfg || {}; const W = +ocr.W || 1, H = +ocr.H || 1, boxes = [], hits = [];
  const words = (cfg.words || []).map((w) => normText(w).trim()).filter((w) => w.length >= 2);
  for (const line of ocr.lines || []) {
    const ws = (line.words || []).filter((w) => w && w.t != null); if (!ws.length) continue;
    let txt = ""; const span = ws.map((w) => { const a = txt.length; txt += normText(w.t); const b = txt.length; txt += " "; return [a, b]; });
    const mark = (a, b, kind, raw) => { const idx = []; span.forEach(([x, y], i) => { if (y > a && x < b) idx.push(i); }); if (!idx.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const i of idx) { const w = ws[i]; x0 = Math.min(x0, w.x); y0 = Math.min(y0, w.y); x1 = Math.max(x1, w.x + w.w); y1 = Math.max(y1, w.y + w.h); }
      const p = Math.max(4, (y1 - y0) * .35); boxes.push({ x: Math.max(0, (x0 - p) / W), y: Math.max(0, (y0 - p) / H), w: Math.min(1, (x1 - x0 + 2 * p) / W), h: Math.min(1, (y1 - y0 + 2 * p) / H) }); hits.push({ kind, text: raw }); };
    if (cfg.phone !== false) for (const m of txt.matchAll(PATTERNS.phone)) { const n = digitCount(m[0]); if (n >= 9 && n <= 15) mark(m.index, m.index + m[0].length, "phone", m[0]); }
    if (cfg.email !== false) for (const m of txt.matchAll(PATTERNS.email)) mark(m.index, m.index + m[0].length, "email", m[0]);
    if (cfg.iban !== false) for (const m of txt.matchAll(PATTERNS.iban)) if (digitCount(m[0]) >= 12) mark(m.index, m.index + m[0].length, "iban", m[0]);
    for (const w of words) { let i = txt.indexOf(w); while (i >= 0) { mark(i, i + w.length, "word", w); i = txt.indexOf(w, i + w.length); } }
  }
  return { boxes: mergeBoxes(boxes), hits };
}
function mergeBoxes(L) { const out = []; for (const b of L) { const o = out.find((c) => !(b.x > c.x + c.w || c.x > b.x + b.w || b.y > c.y + c.h || c.y > b.y + b.h));
    if (o) { const x = Math.min(o.x, b.x), y = Math.min(o.y, b.y); o.w = Math.max(o.x + o.w, b.x + b.w) - x; o.h = Math.max(o.y + o.h, b.y + b.h) - y; o.x = x; o.y = y; } else out.push({ ...b }); } return out; }

/** يحتفظ بالمنطقة فترة قصيرة بعد آخر اكتشاف حتى ما ترمش (القراءة كل ~1.2 ثانية) */
class BoxMemory {
  constructor(holdMs) { this.hold = holdMs || 4000; this.m = {}; }
  update(src, boxes, now) { const L = (this.m[src] || []).filter((b) => now - b.at < this.hold); for (const b of boxes) { const o = L.find((c) => Math.abs(c.x - b.x) < .02 && Math.abs(c.y - b.y) < .02); if (o) Object.assign(o, b, { at: now }); else L.push({ ...b, at: now }); } this.m[src] = L; return this.all(now); }
  all(now) { const r = {}; for (const k in this.m) { const L = this.m[k].filter((b) => now - b.at < this.hold); if (L.length) r[k] = L.map(({ x, y, w, h }) => ({ x, y, w, h })); else delete this.m[k]; } return r; }
}

// سكربت PowerShell يستخدم قارئ النصوص المدمج في ويندوز (Windows.Media.Ocr) — محلي بالكامل
const OCR_PS = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation` + "`" + String.raw`1' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
$engines = @()
$e = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages(); if ($e) { $engines += $e }
foreach ($tag in @('ar-SA', 'en-US')) { try { $l = New-Object Windows.Globalization.Language $tag; if ([Windows.Media.Ocr.OcrEngine]::IsLanguageSupported($l)) { $x = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($l); if ($x -and -not ($engines | Where-Object { $_.RecognizerLanguage.LanguageTag -eq $x.RecognizerLanguage.LanguageTag })) { $engines += $x } } } catch {} }
[Console]::Out.WriteLine((ConvertTo-Json @{ ready = 1; langs = @($engines | ForEach-Object { $_.RecognizerLanguage.LanguageTag }) } -Compress))
while ($null -ne ($line = [Console]::In.ReadLine())) {
  try {
    $f = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($line)) ([Windows.Storage.StorageFile])
    $s = Await ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $d = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $b = Await ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $lines = @()
    foreach ($en in $engines) { $r = Await ($en.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult])
      foreach ($l in $r.Lines) { $ws = @(); foreach ($w in $l.Words) { $q = $w.BoundingRect; $ws += @{ t = $w.Text; x = $q.X; y = $q.Y; w = $q.Width; h = $q.Height } }; $lines += @{ words = $ws } } }
    [Console]::Out.WriteLine((ConvertTo-Json @{ W = $b.PixelWidth; H = $b.PixelHeight; lines = $lines } -Depth 6 -Compress))
    $s.Dispose()
  } catch { [Console]::Out.WriteLine((ConvertTo-Json @{ error = $_.Exception.Message } -Compress)) }
}
`;

module.exports = { findPrivate, mergeBoxes, BoxMemory, normDigits, OCR_PS };
