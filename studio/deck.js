/* B6O6 STUDIO — خادم Stream Deck المحلي (B6O6 Studio Control)
   WebSocket بسيط على 127.0.0.1 فقط + رمز سري (Token) يولَّد على جهازك ولا يُرسل لأي خادم.
   يرفض أي اتصال من صفحات الإنترنت (Origin http/https) — إضافة Stream Deck فقط. */
"use strict";
const http = require("http"), crypto = require("crypto");
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const ACT_RE = /^(stream|record|muteMic|panic|prevScene|chatTop|chatClick|transition|avatar|sa_add1|sa_add5|sa_sub1|sa_pause|sa_shield|scene:[\w-]{1,40}|src:[\w-]{1,40}|alert:(follow|donation|gift|likes|tts)|micVol:[+-]?\d{1,2})$/;

function frame(str) { const p = Buffer.from(str), n = p.length; let h;
  if (n < 126) h = Buffer.from([0x81, n]); else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, p]); }

/** يفك إطارات العميل (لازم تكون مقنّعة). يرجع { msgs, rest, close } */
function parse(buf) { const msgs = []; let off = 0, close = false;
  while (buf.length - off >= 2) { const b0 = buf[off], b1 = buf[off + 1], op = b0 & 15, masked = b1 & 128; let len = b1 & 127, p = off + 2;
    if (!masked) { close = true; break; }
    if (len === 126) { if (buf.length - p < 2) break; len = buf.readUInt16BE(p); p += 2; } else if (len === 127) { if (buf.length - p < 8) break; const L = buf.readBigUInt64BE(p); if (L > 65536n) { close = true; break; } len = Number(L); p += 8; }
    if (len > 65536) { close = true; break; } if (buf.length - p < 4 + len) break;
    const mask = buf.subarray(p, p + 4); p += 4; const data = Buffer.alloc(len); for (let i = 0; i < len; i++) data[i] = buf[p + i] ^ mask[i & 3]; off = p + len;
    if (op === 8) { close = true; break; } if (op === 9) { msgs.push({ ping: data }); continue; } if (op === 1) msgs.push({ text: data.toString("utf8") }); }
  return { msgs, rest: buf.subarray(off), close }; }

/** createDeckServer({ port, token, onAct(act), getState() }) */
function createDeckServer(o) { const clients = new Set(); let token = o.token, server = null, lastState = null;
  const send = (c, m) => { try { c.sock.write(frame(JSON.stringify(m))); } catch {} };
  function onUpgrade(req, sock) {
    const origin = String(req.headers.origin || ""), key = req.headers["sec-websocket-key"];
    if (/^https?:/i.test(origin) || !key || !/^websocket$/i.test(req.headers.upgrade || "") || !/^127\.0\.0\.1$|^::ffff:127\.0\.0\.1$|^::1$/.test(sock.remoteAddress || "")) { sock.end("HTTP/1.1 403 Forbidden\r\n\r\n"); return; }
    const acc = crypto.createHash("sha1").update(key + GUID).digest("base64");
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
    const c = { sock, auth: false, buf: Buffer.alloc(0), n: 0, t0: Date.now() }; clients.add(c); sock.setNoDelay(true);
    const kill = () => { clients.delete(c); try { sock.destroy(); } catch {} };
    const authT = setTimeout(() => { if (!c.auth) kill(); }, 5000);
    sock.on("data", (d) => { c.buf = Buffer.concat([c.buf, d]); if (c.buf.length > 200000) return kill(); const r = parse(c.buf); c.buf = r.rest;
      for (const m of r.msgs) { if (m.ping) { try { sock.write(Buffer.concat([Buffer.from([0x8a, m.ping.length]), m.ping])); } catch {} continue; }
        let j; try { j = JSON.parse(m.text); } catch { continue; }
        if (!c.auth) { const ok = j && j.t === "auth" && typeof j.token === "string" && token && j.token.length === token.length && crypto.timingSafeEqual(Buffer.from(j.token), Buffer.from(token));
          if (!ok) { send(c, { t: "hello", ok: false, error: "token" }); return setTimeout(kill, 50); } c.auth = true; clearTimeout(authT); send(c, { t: "hello", ok: true, app: "B6O6 Studio", state: lastState || (o.getState && o.getState()) || null }); continue; }
        // حد معدل: 30 أمر/ثانية لكل اتصال
        const now = Date.now(); if (now - c.t0 > 1000) { c.t0 = now; c.n = 0; } if (++c.n > 30) continue;
        if (j.t === "act" && typeof j.act === "string" && ACT_RE.test(j.act)) { try { o.onAct(j.act); } catch {} }
        else if (j.t === "state") send(c, { t: "state", state: lastState }); }
      if (r.close) kill(); });
    sock.on("error", kill); sock.on("close", () => clients.delete(c)); }
  return {
    start() { return new Promise((res, rej) => { if (server) return res(o.port); server = http.createServer((q, s) => { s.writeHead(426); s.end(); }); server.on("upgrade", onUpgrade);
      server.once("error", (e) => { server = null; rej(e); }); server.listen(o.port, "127.0.0.1", () => res(o.port)); }); },
    stop() { for (const c of clients) try { c.sock.destroy(); } catch {} clients.clear(); if (server) { server.close(); server = null; } },
    state(s) { lastState = s; for (const c of clients) if (c.auth) send(c, { t: "state", state: s }); },
    setToken(t) { token = t; for (const c of clients) try { c.sock.destroy(); } catch {} clients.clear(); },
    get clients() { return [...clients].filter((c) => c.auth).length; }, get running() { return !!server; } };
}
module.exports = { createDeckServer, ACT_RE, frame, parse };
