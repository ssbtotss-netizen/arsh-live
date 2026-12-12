export const SITE_CSS = `
.site .wrapx{max-width:1180px;margin:0 auto;padding:0 18px}
.nav{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.nav a{color:var(--ink);text-decoration:none;font-size:14px;padding:8px 12px;border-radius:10px}.nav a:hover{background:var(--card)}
.nav a.cta{background:var(--tq);color:#04140d;font-weight:800}
.hero2{padding:56px 0 30px;display:grid;gap:26px}@media(min-width:900px){.hero2{grid-template-columns:1.1fr .9fr;align-items:center}}
.hero2 h1{font-size:clamp(30px,4.6vw,56px);line-height:1.12;margin:0}.hero2 h1 em{font-style:normal;color:var(--tq)}
.hero2 p{color:var(--muted);font-size:17px;margin:14px 0 22px}
.heroart{aspect-ratio:4/3;border-radius:22px;border:1px solid var(--line);background:radial-gradient(circle at 30% 30%,rgba(46,230,168,.28),transparent 55%),radial-gradient(circle at 75% 70%,rgba(245,197,66,.22),transparent 55%),#0d1014;display:grid;place-items:center;position:relative;overflow:hidden}
.heroart svg{width:78%}
.sec{padding:34px 0}.sec h2{font-size:clamp(22px,3vw,30px);margin:0 0 6px}.sec>.wrapx>p{color:var(--muted);margin:0 0 18px}
.steps3{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.step3{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px}.step3 b{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(46,230,168,.15);color:var(--tq);margin-bottom:10px}
.badge{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:900;border-radius:999px;padding:5px 12px;letter-spacing:.04em}
.badge.ready{background:var(--tq);color:#04140d}.badge.soon{background:#262a31;color:var(--muted)}.badge.beta{background:rgba(245,197,66,.15);color:var(--gold);border:1px solid rgba(245,197,66,.4)}
.foot2{border-top:1px solid var(--line);padding:22px 0;color:var(--muted);font-size:13px;margin-top:30px}
.authbox{max-width:440px;margin:50px auto;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:24px;display:grid;gap:12px}
.authbox h1{margin:0;font-size:24px}.err{color:#ffb3bb;font-size:13px;min-height:18px}
.dash{display:grid;gap:16px;padding:16px;max-width:1500px;margin:0 auto}@media(min-width:1000px){.dash{grid-template-columns:230px minmax(0,1fr)}}
.side{display:flex;gap:6px;overflow-x:auto}@media(min-width:1000px){.side{flex-direction:column;position:sticky;top:76px;align-self:start}}
.side a{flex:none;color:var(--muted);text-decoration:none;padding:10px 12px;border-radius:12px;border:1px solid transparent;font-size:14px}.side a.on{color:var(--ink);background:var(--card);border-color:rgba(46,230,168,.45)}
.main{display:grid;gap:14px;align-content:start}
.ob{display:grid;gap:8px}.obi{display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:10px 12px}
.obi .n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#262a31;font-weight:800;font-size:13px}.obi.done .n{background:var(--tq);color:#04140d}.obi.done{border-color:rgba(46,230,168,.35)}
.obi small{display:block;color:var(--muted)}
.wiz{display:grid;gap:10px}.wst{background:var(--card2);border:1px solid var(--line);border-radius:16px;padding:14px;display:grid;gap:8px}.wst.ok{border-color:rgba(46,230,168,.5)}.wst.bad{border-color:rgba(255,92,108,.45)}
.wst h4{margin:0;display:flex;gap:8px;align-items:center;font-size:15px;color:var(--ink)}.wst h4 i{font-style:normal;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#262a31;font-size:12px}.wst.ok h4 i{background:var(--tq);color:#04140d}
.st{font-size:12px;font-weight:800}.st.ok{color:var(--tq)}.st.bad{color:var(--red)}.st.wait{color:var(--gold)}
.ovwrap{display:grid;gap:14px}@media(min-width:1100px){.ovwrap{grid-template-columns:minmax(0,1fr) 420px}}
.ovprev{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:linear-gradient(135deg,#1b2a24,#2b2a1b)}.ovprev iframe{position:absolute;inset:0;width:100%;height:100%;border:0;color-scheme:normal;background:transparent}
.choice{display:flex;gap:6px;flex-wrap:wrap}.choice button{border:1px solid var(--line);background:#0e1014;border-radius:10px;padding:8px 12px;font-size:13px}.choice button.on{border-color:var(--tq);color:var(--tq)}
.gdoc{max-width:880px;margin:0 auto;padding:24px 18px 50px;display:grid;gap:14px}.gdoc h1{margin:0;font-size:clamp(24px,3.4vw,36px)}.gdoc ol{margin:0;padding-inline-start:22px;display:grid;gap:8px}.gdoc figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px}.gdoc figcaption{color:var(--muted);font-size:12px;margin-top:6px}
.gdoc video,.gdoc img{width:100%;border-radius:12px;display:block}
.kbd{font-family:ui-monospace,monospace;background:#0e1014;border:1px solid var(--line);border-radius:6px;padding:1px 6px;font-size:13px;direction:ltr;unicode-bidi:plaintext}
`;
