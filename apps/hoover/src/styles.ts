/** هوية BATOOT GAMING: خلفية سوداء بنقاط مضيئة خفيفة، بطاقات رمادية داكنة، أزرار فيروزية، لمسات ذهبية */
export const CSS_BASE = `
:root{color-scheme:dark;--bg:#07080a;--card:#15171c;--card2:#1c1f26;--line:rgba(255,255,255,.08);--ink:#eef1f5;--muted:#8e96a3;--tq:#2ee6a8;--tq2:#19c994;--gold:#f5c542;--red:#ff5c6c;--f:"Alexandria Variable","IBM Plex Sans Arabic",Tahoma,sans-serif}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 var(--f)}
body{background-image:radial-gradient(rgba(46,230,168,.10) 1px,transparent 1.4px),radial-gradient(rgba(245,197,66,.06) 1px,transparent 1.4px);background-size:28px 28px,46px 46px;background-position:0 0,13px 17px;min-height:100vh}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer}
:focus-visible{outline:2px solid var(--tq);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
body.screen{background:#000;overflow:hidden}
.screen-host{position:fixed;inset:0}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 18px;border-bottom:1px solid var(--line);background:rgba(7,8,10,.85);backdrop-filter:blur(8px);position:sticky;top:0;z-index:5}
.brand{display:flex;align-items:center;gap:10px}.brand b{display:block;letter-spacing:.14em;font-size:15px}.brand span{display:block;font-size:12px;color:var(--muted)}
.topacts{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ver{font-size:12px;color:var(--gold);border:1px solid rgba(245,197,66,.35);border-radius:999px;padding:4px 10px}
.ghost{color:var(--ink);text-decoration:none;border:1px solid var(--line);border-radius:10px;padding:7px 12px;font-size:13px;background:var(--card)}
.layout{display:grid;gap:18px;padding:18px;max-width:1700px;margin:0 auto}
@media(min-width:1180px){.layout{grid-template-columns:minmax(0,1.55fr) minmax(380px,1fr);align-items:start}.paneldock{position:sticky;top:76px;max-height:calc(100vh - 92px);overflow:auto}}
.hero h1{margin:0 0 4px;font-size:clamp(22px,2.6vw,34px);line-height:1.15}.hero p{margin:0 0 12px;color:var(--muted)}
.stage{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:18px;overflow:hidden;border:1px solid var(--line);box-shadow:0 30px 90px -40px rgba(46,230,168,.45)}
.stage:fullscreen{border-radius:0}
@media(max-width:700px){.stage{aspect-ratio:9/14}}
.startbtn{position:absolute;inset:0;z-index:4;border:0;display:grid;place-content:center;gap:12px;text-align:center;background:radial-gradient(circle at 50% 40%,#123327,#07080a 70%);color:var(--ink)}
.startbtn i{width:92px;height:92px;margin:0 auto;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:36px;color:#04140d;background:linear-gradient(135deg,var(--tq),#b9ffe6);box-shadow:0 0 50px rgba(46,230,168,.6)}
.startbtn b{font-size:clamp(24px,3vw,36px)}.startbtn small{color:var(--muted)}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.btn{border:1px solid var(--line);background:var(--card2);border-radius:12px;padding:9px 14px;min-height:42px;font-weight:700;transition:transform .1s,border-color .15s}
.btn:hover{border-color:rgba(255,255,255,.2)}.btn:active{transform:scale(.97)}
.btn.primary{background:var(--tq);color:#04140d;border-color:var(--tq)}
.btn.danger{border-color:rgba(255,92,108,.5);color:#ffb3bb}
.btn.sm{min-height:32px;padding:4px 10px;font-size:13px}
.hint{color:var(--muted);font-size:13px;margin:10px 0}
.pad{display:flex;gap:8px;flex-wrap:wrap}.pad button{width:64px;height:56px;border-radius:14px;border:1px solid var(--line);background:var(--card);font-size:22px;touch-action:none;user-select:none}.pad button.on{background:var(--tq);color:#04140d}.pad .boost{width:auto;padding:0 16px;font-size:16px;font-weight:800;color:var(--gold)}
.panel{display:grid;gap:12px}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{font-size:12px;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:5px 10px}.chip.big{font-weight:900;color:#a8ff78}.chip.ok{border-color:var(--tq);color:var(--tq)}.chip.bad{border-color:var(--red);color:var(--red)}.chip.gold{border-color:rgba(245,197,66,.5);color:var(--gold)}
.quick{display:flex;flex-wrap:wrap;gap:6px}.q{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:7px 10px;font-size:13px;font-weight:700}.q.accent{border-color:var(--tq);color:var(--tq)}
.tabs{display:flex;gap:4px;overflow-x:auto;padding-bottom:2px}.tabs button{flex:none;border:1px solid var(--line);background:transparent;border-radius:10px;padding:7px 11px;font-size:13px;color:var(--muted)}.tabs button.on{background:var(--card2);color:var(--ink);border-color:rgba(46,230,168,.5)}
.tabbody{display:grid;gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;display:grid;gap:10px}.card h3{margin:0;font-size:15px}.card h4{margin:6px 0 0;font-size:14px;color:var(--tq)}.grid{display:grid;gap:8px}
.muted{color:var(--muted);font-size:13px;margin:0}.warn{background:rgba(245,197,66,.08);border:1px solid rgba(245,197,66,.3);color:#ffe7a3;border-radius:12px;padding:10px;font-size:13px;margin:0}
.note{background:rgba(46,230,168,.06);border:1px solid rgba(46,230,168,.25);border-radius:12px;padding:10px;font-size:13px}
.row{display:flex;gap:8px;align-items:center}.wrap{flex-wrap:wrap}
.grid4{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.fld{display:grid;gap:4px;font-size:12px;color:var(--muted)}.fld small{font-size:11px}
input[type=text],input[type=number],input[type=search],input[type=password],select,textarea{width:100%;background:#0e1014;border:1px solid var(--line);border-radius:10px;padding:8px 10px;color:var(--ink);font-size:14px;min-height:38px}
textarea{font-family:ui-monospace,monospace;font-size:12px}
input[type=color]{width:100%;height:38px;border:1px solid var(--line);border-radius:10px;background:#0e1014;padding:3px}
.rng{display:flex;gap:8px;align-items:center}.rng input{flex:1;accent-color:var(--tq)}.rng output{min-width:40px;text-align:center;color:var(--ink);font-weight:700}
.tgl{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);background:#0e1014;border-radius:999px;padding:6px 12px;font-size:13px;min-height:36px}.tgl i{width:30px;height:18px;border-radius:999px;background:#2a2e36;position:relative;flex:none}.tgl i::after{content:"";position:absolute;top:2px;right:2px;width:14px;height:14px;border-radius:50%;background:#8e96a3;transition:right .15s}.tgl.on{border-color:var(--tq)}.tgl.on i{background:rgba(46,230,168,.35)}.tgl.on i::after{right:14px;background:var(--tq)}
.giftlist{display:grid;gap:8px}
.gift{display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px;background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:10px}.gift.off{opacity:.55}
.gicon{width:48px;height:48px;object-fit:contain;border-radius:10px;background:#0e1014;padding:4px}.gicon.sm{width:30px;height:30px}
.gmain{display:grid;gap:8px}.gname{font-weight:800}
.params{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}
.tag{font-size:11px;border-radius:999px;padding:2px 8px;border:1px solid var(--line);color:var(--muted)}.tag.ok{border-color:var(--tq);color:var(--tq)}
.inline{display:inline-flex;gap:6px;align-items:center;font-size:12px;color:var(--muted)}.iconsel{width:auto;min-height:32px}
.thumb{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#0e1014;border:1px solid var(--line)}
.imgpick{display:flex;gap:8px;align-items:center}.imgpick input{font-size:12px}
.mini{font-size:12px;border:1px solid var(--line);background:transparent;border-radius:8px;padding:3px 8px}
.helpers,.log{display:grid;gap:4px;max-height:260px;overflow:auto}.hrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0e1014;border-radius:10px;padding:6px 10px;font-size:13px}.hrow .muted{margin-inline-start:auto}
.conn{display:flex;gap:10px;align-items:center;background:#0e1014;border-radius:12px;padding:10px;border:1px solid var(--line)}.conn.connected{border-color:var(--tq)}.conn.error{border-color:var(--red)}
.levels{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}.lvl{display:grid;gap:2px;text-align:start;border:1px solid var(--line);background:var(--card2);border-radius:12px;padding:10px}.lvl b{color:var(--tq);font-size:12px}.lvl small{color:var(--muted);font-size:11px}.lvl.on{border-color:var(--gold)}
.linkrow{display:grid;gap:6px;background:#0e1014;border-radius:12px;padding:10px}.linkrow code{overflow-wrap:anywhere;font-size:12px;color:#c9f7e6;direction:ltr;text-align:left;white-space:pre-wrap;unicode-bidi:plaintext}
.tier{background:#0e1014;border-radius:12px;padding:8px}
.control-wrap{max-width:1100px;margin:0 auto;padding-bottom:30px}.control-wrap .panel{padding:16px}
.library{max-width:1700px;margin:0 auto;padding:6px 18px 40px}.library h2{font-size:20px;margin:8px 0 12px}
.cards{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
.gcard{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;display:grid}.gcard.live{border-color:rgba(46,230,168,.6)}
.cover{aspect-ratio:16/10;position:relative;display:grid;place-items:center;font-weight:900;font-size:20px;letter-spacing:.02em;text-shadow:0 3px 0 rgba(0,0,0,.35)}
.cover.c0{background:linear-gradient(135deg,#0f5132,#2ee6a8)}.cover.c1{background:linear-gradient(135deg,#0c3a5e,#6ec6ff)}.cover.c2{background:linear-gradient(135deg,#5a1717,#ff8a65)}.cover.c3{background:linear-gradient(135deg,#3b2a5e,#b388ff)}.cover.c4{background:linear-gradient(135deg,#5e4b0c,#f5c542)}.cover.c5{background:linear-gradient(135deg,#1e3a1e,#9ccc65)}
.pro{position:absolute;top:10px;left:10px;font-size:12px;background:rgba(12,14,16,.85);color:var(--gold);border-radius:999px;padding:4px 10px;text-shadow:none}
.gcard h3{margin:10px 12px 0;font-size:16px}.gcard p{margin:0 12px;color:var(--muted);font-size:13px}.gcard .status{margin:8px 12px 12px;font-size:12px;color:var(--tq)}.gcard:not(.live) .status{color:var(--muted)}
`;
export const CSS_PROD = `
.mgrid{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.mcell{background:#0e1014;border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:grid;gap:2px}.mcell small{color:var(--muted);font-size:11px}.mcell b{font-size:13px;overflow-wrap:anywhere}.mcell.ok b{color:var(--tq)}.mcell.bad b{color:var(--red)}
.screen-note{position:fixed;inset:auto 0 0 0;display:none;z-index:9;background:rgba(0,0,0,.75);color:#fff;text-align:center;padding:14px;font:600 18px var(--f)}
.livechip{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;border-radius:999px;padding:5px 11px;border:1px solid var(--line);background:var(--card)}
.livechip::before{content:"";width:8px;height:8px;border-radius:50%;background:#59606b}
.livechip.on{border-color:var(--tq);color:var(--tq)}.livechip.on::before{background:var(--tq);box-shadow:0 0 10px var(--tq)}
.livechip.warn{border-color:rgba(245,197,66,.5);color:var(--gold)}.livechip.warn::before{background:var(--gold)}
.livechip.bad{border-color:var(--red);color:var(--red)}.livechip.bad::before{background:var(--red)}
.remote{position:absolute;inset:0;display:grid;place-content:center;gap:14px;text-align:center;background:radial-gradient(circle at 50% 30%,#0f2b22,#07080a 72%);padding:20px}
.remote h2{margin:0;font-size:clamp(18px,2.2vw,26px)}.remote .big{font-size:clamp(40px,7vw,86px);font-weight:900;color:#a8ff78;letter-spacing:.02em;line-height:1}
.remote .sub{color:var(--muted);font-size:14px}.remote .kv{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.remote .kv span{background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:13px}
.remote .keys{display:inline-grid;grid-template-columns:repeat(3,44px);gap:6px;justify-content:center;margin:0 auto}.remote .keys i{height:40px;border-radius:10px;border:1px solid var(--line);display:grid;place-items:center;font-style:normal;font-weight:800;color:var(--muted)}.remote .keys i.on{background:var(--tq);color:#04140d}
.clean-mode .top,.clean-mode .bar,.clean-mode .hint,.clean-mode .pad,.clean-mode .paneldock,.clean-mode .hero{display:none!important}
.clean-mode .layout{padding:0;max-width:none;display:block}.clean-mode .stage{border-radius:0;border:0;height:100vh;aspect-ratio:auto}
.exitclean{position:fixed;top:10px;left:10px;z-index:20;display:none}.clean-mode .exitclean{display:block;opacity:.25}.clean-mode .exitclean:hover{opacity:1}
`;

export const GIFT_CSS = `
.gift.sab{border-inline-start:3px solid var(--red)}.gift.hlp{border-inline-start:3px solid var(--tq)}
.gimgw.sm{width:52px;height:52px;position:relative}.gicon.zoom{transition:transform .2s;position:relative}.gift:hover .gicon.zoom{transform:scale(1.7);z-index:3;filter:drop-shadow(0 6px 12px rgba(0,0,0,.6))}
.gtoast{position:fixed;bottom:18px;left:18px;z-index:60;max-width:360px;background:#101317;border:1px solid var(--tq);border-radius:14px;padding:12px;display:flex;gap:10px;align-items:center;box-shadow:0 20px 50px rgba(0,0,0,.5)}.gtoast img{width:44px;height:44px;object-fit:contain}
.gmodal{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.66);display:grid;place-items:center;padding:16px;backdrop-filter:blur(3px)}
.gdialog{width:min(1100px,100%);max-height:92vh;overflow:auto;background:#101317;border:1px solid rgba(46,230,168,.35);border-radius:20px;padding:16px;display:grid;gap:12px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.ghead{display:flex;justify-content:space-between;align-items:center}.ghead h3{margin:0;font-size:18px;color:var(--tq)}
.gbar{display:flex;gap:8px;flex-wrap:wrap}.gbar input{flex:1 1 260px}.gbar select{width:auto}
.gstatus{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--muted)}
.ggrid{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.gcardx{position:relative;display:grid;gap:3px;justify-items:center;text-align:center;background:var(--card2);border:1px solid var(--line);border-radius:16px;padding:12px 8px;cursor:pointer;transition:border-color .15s,transform .15s}
.gcardx:hover,.gcardx:focus-visible{border-color:var(--tq);transform:translateY(-2px)}.gcardx.added{border-color:rgba(46,230,168,.45)}
.gimgw{position:relative;width:76px;height:76px}.gimg{width:76px;height:76px;object-fit:contain;transition:transform .2s;position:relative;z-index:1}
.gcardx:hover .gimg{transform:scale(1.55);z-index:3;filter:drop-shadow(0 8px 16px rgba(0,0,0,.6))}
.ganim{position:absolute;inset:0;width:76px;height:76px;object-fit:contain;opacity:0;z-index:2}.gcardx:hover .ganim{opacity:1}
.gimg.big{width:96px;height:96px}
.gn{font-size:14px;line-height:1.25}.gen{font-size:11px;color:var(--muted);direction:ltr}.gid{font-size:10px;color:var(--muted);direction:ltr}
.gcoins{display:inline-flex;align-items:center;gap:4px;font-weight:800;color:var(--gold);font-size:13px}.gcoins img{width:16px;height:16px}.gcoins small{color:var(--muted);font-weight:400}
.gtags{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;min-height:18px}.tag.gold{border-color:rgba(245,197,66,.5);color:var(--gold)}
.gfav{position:absolute;top:6px;left:6px;border:0;background:transparent;color:#4a505b;font-size:18px;line-height:1}.gfav.on{color:var(--gold)}
.gadd{margin-top:4px}
.gedhead{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.hrow.sab{border-inline-start:3px solid var(--red)}.hrow.hlp{border-inline-start:3px solid var(--tq)}
.vgifts{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}
.vgift{display:grid;justify-items:center;gap:2px;background:#0e1014;border:1px solid var(--line);border-radius:14px;padding:8px;cursor:pointer;font-size:12px;text-align:center}
.vgift.on{border-color:var(--tq);box-shadow:0 0 0 2px rgba(46,230,168,.25)}.vgift img{width:48px;height:48px;object-fit:contain}
`;

const FIX_CSS = `
a.btn,a.ghost{text-decoration:none;color:var(--ink);display:inline-flex;align-items:center;justify-content:center;gap:6px}
a.btn.primary{color:#04140d}
.wst>.btn,.wst>button,.wst>a,.wst>.row,.wst>code{justify-self:start}
.remote .keys{direction:ltr}
.conn small{display:block;color:var(--muted)}
`;
export const CSS = CSS_BASE + GIFT_CSS + FIX_CSS;
