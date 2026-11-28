// ====== B6O6 Fantastic Avatar Motion V1 — 50 إطاراً متحركاً حول صور المستخدمين ======
// كل إطار = طبقة خلفية (خلف الصورة) + طبقة أمامية (على الحافة فقط — لا تغطي الوجه) + حركة خاصة.
// الحالة التفاعلية تُمرَّر بسمات: data-hot (0..3 طاقة التكبيس) · .af-hit (وصول دعم) · .af-lead (تتويج) · data-lv (مرحلة التطور)
// مدير مركزي واحد: يوقف الحركات غير الظاهرة (IntersectionObserver) ومستويات الجودة basic/premium/cinematic.

export const AF_GROUPS={royal:"الملكية والفاخرة",gaming:"القيمنق والطاقة",soft:"الأنيقة والناعمة",cinema:"السينمائية",minimal:"الشفافة والبسيطة"};
const afN=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
const afSvg=(inner,cls="",vb="-60 -60 120 120")=>`<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
const afRing=(r,attrs)=>`<circle r="${r}" fill="none" ${attrs}/>`;
const AF_BFLY='<path d="M0 0C-4-7-11-7-10-1-9 3-3 3 0 0zM0 0c4-7 11-7 10-1-1 4-7 4-10 1zM0 0c-3 4-7 7-8 4 0-3 5-4 8-4zM0 0c3 4 7 7 8 4 0-3-5-4-8-4z"/>';
const AF_PETAL='<path d="M0-6C4-3 4 3 0 6-4 3-4-3 0-6z"/>';
const AF_FEATHER='<path d="M0-12C5-6 5 6 0 12-5 6-5-6 0-12zM0-12V12" stroke-width=".6"/>';
const afGear=n=>{ let d=""; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, b=(i+.5)/n*Math.PI*2, p=(r,t)=>`${(Math.cos(t)*r).toFixed(1)} ${(Math.sin(t)*r).toFixed(1)}`; d+=(i?"L":"M")+p(9,a-.18)+"L"+p(12,a-.1)+"L"+p(12,a+.12)+"L"+p(9,b-.05) } return `<path d="${d}Z"/><circle r="4" fill="#111"/>` };
const AF_WING='<path d="M0 0C-12-2-26-12-34-28-30-18-30-12-26-6-31-8-35-12-38-18-34-6-28 0-20 4-26 4-30 2-34 0-28 8-18 12-8 10z"/>';

/** الإطارات: [id, الاسم, المجموعة, الخلفية, الأمامية] — الحركة في AF_CSS */
const AF_L=[];
const afF=(id,name,grp,back,front,tags)=>AF_L.push({id,name,grp,back:back||"",front:front||"",tags:tags||""});
// ---------- الملكية ----------
afF("liquidGold","ذهب سائل","royal",`<i class="af-blob"></i><i class="af-blob b2"></i>`);
afF("diamondOrbits","مدارات ألماس","royal","",afN(3,i=>`<i class="af-orb o${i}">${afN(3,j=>`<b style="--j:${j}"></b>`)}</i>`));
afF("goldWings","أجنحة ذهبية","royal",`<i class="af-wl">${afSvg(AF_WING,"","-40 -30 42 44")}</i><i class="af-wr">${afSvg(AF_WING,"","-40 -30 42 44")}</i>`,`<i class="af-thin"></i>`);
afF("crown3d","تاج ثلاثي الأبعاد","royal","",`<i class="af-thin"></i><i class="af-crown">${afSvg('<path d="M-22 10-26-10-12 0 0-16 12 0 26-10 22 10Z" fill="url(#afcg)"/><rect x="-22" y="10" width="44" height="6" rx="2" fill="#b7791f"/><circle cy="-4" r="3" fill="#ef4444"/><defs><linearGradient id="afcg" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset="1" stop-color="#d4a017"/></linearGradient></defs>',"","-30 -20 60 40")}</i>`);
afF("crystalReflect","كريستال عاكس","royal","",`<i class="af-facets"></i><i class="af-glint"></i>`);
afF("royalFiligree","زخارف ملكية","royal","",afSvg(afN(8,i=>`<path transform="rotate(${i*45})" pathLength="100" d="M0-55C10-50 12-42 6-38C0-34-6-40-2-44" fill="none" stroke="currentColor" stroke-width="2"/>`)+afRing(50,'stroke="currentColor" stroke-width="1.5" pathLength="100" class="af-draw"'),"af-fil"));
afF("platinum","بلاتيني معدني","royal","",`<i class="af-metal"></i>`);
afF("goldGather","جزيئات ذهبية تتجمع","royal",afN(16,i=>`<b class="af-gp" style="--a:${i*22.5}deg;--d:${(i%4)*.25}s"></b>`),`<i class="af-thin"></i>`);
afF("interlock","حلقات متداخلة","royal","",`<i class="af-il a"></i><i class="af-il b"></i><i class="af-il c"></i>`);
afF("emerald","زمرد نابض","royal",`<i class="af-eglow"></i>`,`<i class="af-gem">${afN(6,i=>`<b style="--a:${i*60}deg"></b>`)}</i>`);
// ---------- القيمنق ----------
afF("lightning","برق كهربائي","gaming","",afSvg(`<polyline class="af-bolt" points="${Array.from({length:37},(_,i)=>{ const a=i/36*Math.PI*2, r=i%2?50:56; return (Math.cos(a)*r).toFixed(1)+","+(Math.sin(a)*r).toFixed(1) }).join(" ")}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`,"af-bsvg"));
afF("flame","لهب سينمائي","gaming",afN(10,i=>`<b class="af-fl" style="--a:${(i-4.5)*17}deg;--d:${(i%3)*.17}s"></b>`),"");
afF("iceShards","شظايا جليدية","gaming","",`<i class="af-ice">${afN(12,i=>`<b style="--a:${i*30}deg;--l:${8+(i%3)*5}px"></b>`)}</i><i class="af-frost"></i>`);
afF("magnetic","حلقات مغناطيسية","gaming",`<i class="af-mag"></i><i class="af-mag m2"></i><i class="af-mag m3"></i>`,`<i class="af-thin"></i>`);
afF("gears","تروس ميكانيكية","gaming","",`<i class="af-g1">${afSvg(afGear(10),"","-13 -13 26 26")}</i><i class="af-g2">${afSvg(afGear(8),"","-13 -13 26 26")}</i><i class="af-thin"></i>`);
afF("radar","مسح راداري","gaming",`<i class="af-rad"></i><i class="af-radg"></i>`,"");
afF("hologram","هولوغرام","gaming",`<i class="af-holo"></i>`,`<i class="af-scan"></i>`);
afF("circuit","خطوط إلكترونية","gaming","",afSvg(afN(8,i=>`<path transform="rotate(${i*45})" d="M0-50V-58H8V-64" fill="none" stroke="currentColor" stroke-width="1.6" class="af-tr" pathLength="100"/><circle transform="rotate(${i*45})" cx="8" cy="-64" r="2" fill="currentColor"/>`)+afRing(50,'stroke="currentColor" stroke-width="1.4"'),"af-cir"));
afF("formula","فورمولا","gaming","",`<i class="af-chk"></i><i class="af-speed">${afN(6,i=>`<b style="--d:${i*.12}s;--y:${-30+i*12}%"></b>`)}</i>`);
afF("shield","درع طاقة","gaming",`<i class="af-hex"></i>`,`<i class="af-sring"></i>`);
// ---------- الناعمة ----------
afF("butterflies","فراشات","soft","",afN(3,i=>`<i class="af-bf f${i}"><svg viewBox="-12 -10 24 20">${AF_BFLY}</svg></i>`));
afF("petals","بتلات متساقطة","soft","",afN(9,i=>`<b class="af-pt" style="--x:${(i*37)%100}%;--d:${(i*.41)%3}s">${afSvg(AF_PETAL,"","-5 -7 10 14")}</b>`)+`<i class="af-thin soft"></i>`);
afF("pearls","لآلئ","soft","",`<i class="af-pearlr">${afN(18,i=>`<b style="--a:${i*20}deg"></b>`)}</i>`);
afF("silk","حرير متحرك","soft",`<i class="af-silkr"></i><i class="af-silkr s2"></i>`,"");
afF("starsCrystal","نجوم كريستالية","soft","",afN(7,i=>`<b class="af-st" style="--a:${i*51}deg;--d:${(i*.37)%2}s"></b>`)+`<i class="af-thin soft"></i>`);
afF("glassRefract","زجاج منكسر","soft","",`<i class="af-glass"></i>`);
afF("lightWaves","موجات ضوئية","soft",afN(3,i=>`<i class="af-wave" style="--d:${i*.9}s"></i>`),"");
afF("roseBloom","زخارف وردية","soft","",afN(6,i=>`<b class="af-rose" style="--a:${i*60}deg;--d:${i*.25}s">${afSvg('<circle r="5" fill="#f9a8d4"/><circle r="3" fill="#ec4899"/><circle r="1.3" fill="#fde68a"/>',"","-6 -6 12 12")}</b>`));
afF("feathers","ريش ناعم","soft","",`<i class="af-fth">${afN(5,i=>`<b style="--a:${i*72}deg">${afSvg(AF_FEATHER,"","-6 -13 12 26")}</b>`)}</i>`);
afF("droplets","قطرات كريستالية","soft","",afN(8,i=>`<b class="af-drop" style="--a:${i*45}deg;--d:${(i%4)*.4}s"></b>`));
// ---------- السينمائية ----------
afF("eclipse","كسوف","cinema",`<i class="af-corona"></i>`,`<i class="af-moon"></i>`);
afF("galaxy","مجرة","cinema",`<i class="af-gal"></i>`,afN(10,i=>`<b class="af-gs" style="--a:${i*36}deg;--r:${46+(i%3)*5}%"></b>`));
afF("aurora","شفق قطبي","cinema",`<i class="af-aur"></i>`,"");
afF("portal","بوابة طاقة","cinema",`<i class="af-por p1"></i><i class="af-por p2"></i>`,`<i class="af-por p3"></i>`);
afF("planet","حلقات كوكبية","cinema",`<i class="af-pr back"></i>`,`<i class="af-pr front"></i>`);
afF("gravity","جزيئات الجاذبية","cinema","",afN(12,i=>`<b class="af-gr" style="--x:${8+i*7.5}%;--d:${(i*.29)%1.6}s"></b>`));
afF("prism","منشور ضوئي","cinema",`<i class="af-prismr"></i>`,"");
afF("ambient","إضاءة محيطية","cinema",`<i class="af-amb"></i>`,`<i class="af-rim"></i>`);
afF("ripple","موجات ماء","cinema","",afN(3,i=>`<i class="af-rip" style="--d:${i*.8}s"></i>`));
afF("smoke","دخان ضوئي","cinema",`<i class="af-smk"></i><i class="af-smk k2"></i><i class="af-smk k3"></i>`,"");
// ---------- البسيطة ----------
afF("goldDraw","خط ذهبي يرسم نفسه","minimal","",afSvg(afRing(54,'stroke="#f6c94a" stroke-width="3" pathLength="100" class="af-self" stroke-linecap="round"'),"af-sv"));
afF("twinDots","نقطتان متعاكستان","minimal","",`<i class="af-td a"><b></b></i><i class="af-td b"><b></b></i><i class="af-thin hair"></i>`);
afF("lightArc","قوس ضوئي","minimal","",`<i class="af-arc"></i>`);
afF("corners","أطراف هندسية","minimal","",afN(4,i=>`<b class="af-cn" style="--r:${i*90}deg"></b>`));
afF("dashAssemble","إطار متقطع يتجمع","minimal","",afSvg(afRing(54,'stroke="currentColor" stroke-width="3" class="af-dash"'),"af-sv"));
afF("edgeSheen","انعكاس على الحافة","minimal","",`<i class="af-edge"></i>`);
afF("pulseLine","خط نبض","minimal","",afSvg(afRing(54,'stroke="currentColor" stroke-width="1.5" opacity=".35"')+afRing(54,'stroke="currentColor" stroke-width="3" pathLength="100" class="af-pulse" stroke-linecap="round"'),"af-sv"));
afF("dualMotion","إطار مزدوج","minimal","",`<i class="af-dm a"></i><i class="af-dm b"></i>`);
afF("evolving","إطار يتطور بالتفاعل","minimal",`<i class="af-ev0"></i>`,`<i class="af-ev1"></i><i class="af-ev2"></i><i class="af-ev3"></i>`);
afF("signature","Fantastic Signature","minimal",`<i class="af-sig"></i>`,afSvg('<path d="M0-58 50-29V29L0 58-50 29V-29Z" fill="none" stroke="url(#afsg)" stroke-width="3" pathLength="100" class="af-sigp"/><defs><linearGradient id="afsg"><stop offset="0" stop-color="#4d8dff"/><stop offset="1" stop-color="#f6c94a"/></linearGradient></defs>',"af-sigs"));
export const AF_FRAMES=AF_L;
export const AF_BY_ID=Object.fromEntries(AF_L.map(f=>[f.id,f]));
/** مراحل التطور: كل مرحلة إطار مختلف فعلياً (تكوين وخامة وحركة) */
export const AF_EVO=[["Basic","lightArc"],["Bronze","corners"],["Silver","platinum"],["Gold","liquidGold"],["Platinum","interlock"],["Diamond","diamondOrbits"],["Legendary","goldWings"],["Fantastic","galaxy"],["Ultimate","signature"]];
export const AF_RANK_DEF={1:"goldWings",2:"platinum",3:"crystalReflect",4:"lightArc",5:"twinDots"};
/** صورة + إطار: opts={shape:"circle|square|hex", lv, hot} */
export function afHTML(id,src,o={}){ ensureAfCSS(); const f=AF_BY_ID[id]||null, shape=o.shape||"circle";
 if(!f) return `<span class="af af-none af-s-${shape}"><img class="af-img" src="${src}" alt="" referrerpolicy="no-referrer"></span>`;
 return `<span class="af af-${f.id} af-g-${f.grp} af-s-${shape}"${o.lv!=null?` data-lv="${o.lv}"`:""}${o.hot?` data-hot="${o.hot}"`:""}><i class="af-b">${f.back}</i><img class="af-img" src="${src}" alt="" referrerpolicy="no-referrer"><i class="af-f">${f.front}</i></span>` }
/** مؤثرات التفاعل */
export function afHit(el,power){ if(!el) return; el.classList.remove("af-hit"); void el.offsetWidth; el.style.setProperty("--hp",String(Math.max(.4,Math.min(2,power||1)))); el.classList.add("af-hit"); clearTimeout(el.__afh); el.__afh=setTimeout(()=>el.classList.remove("af-hit"),1400) }
export function afLead(el){ if(!el) return; el.classList.remove("af-lead"); void el.offsetWidth; el.classList.add("af-lead"); clearTimeout(el.__afl); el.__afl=setTimeout(()=>el.classList.remove("af-lead"),2600) }
export function afHot(el,lvl){ if(!el) return; el.dataset.hot=String(Math.max(0,Math.min(3,lvl|0))); clearTimeout(el.__afc); if(lvl>0) el.__afc=setTimeout(()=>{ el.dataset.hot="0" },4000) }
/** مدير مركزي: إيقاف الحركة خارج الشاشة */
let AF_IO=null;
export function afWatch(root){ if(typeof IntersectionObserver==="undefined"||!root) return; if(!AF_IO) AF_IO=new IntersectionObserver(es=>{ for(const e of es) e.target.classList.toggle("af-off",!e.isIntersecting) },{rootMargin:"60px"}); AF_IO.observe(root) }

let afCss=false;
export function ensureAfCSS(){ if(afCss||typeof document==="undefined") return; afCss=true; const s=document.createElement("style"); s.id="b6o6-af"; s.textContent=AF_CSS; document.head.appendChild(s) }
const afD=(sec)=>`calc(${sec}s * var(--as,1))`;
const AF_CSS=`
.af{position:relative;display:inline-block;width:var(--afz,64px);aspect-ratio:1;flex:none;--ac:var(--rc,#f6c94a);--as:1;--ag:1;color:var(--ac);isolation:isolate}
.af>.af-b,.af>.af-f{position:absolute;inset:calc(-1 * var(--afd,14%));pointer-events:none}.af>.af-b{z-index:0}.af>.af-f{z-index:2}
.af>.af-b>*,.af>.af-f>*{position:absolute}
.af-img{position:absolute;inset:6%;width:88%;height:88%;object-fit:cover;z-index:1;background:#1f2937;border-radius:50%}
.af-s-square .af-img{border-radius:14%}.af-s-hex .af-img{border-radius:0;clip-path:polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)}
.af svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.af-dash,.af-self,.af-pulse{transform-box:fill-box;transform-origin:center}
.af[data-hot="1"]{--as:.75;--ag:1.4}.af[data-hot="2"]{--as:.5;--ag:1.8}.af[data-hot="3"]{--as:.32;--ag:2.3}
.af[data-hot]:not([data-hot="0"]) .af-img{box-shadow:0 0 calc(10px*var(--ag)) var(--ac)}
.af.af-hit::after{content:"";position:absolute;inset:-25%;border-radius:50%;z-index:3;border:3px solid var(--ac);animation:af-hit 1.2s ease-out;pointer-events:none}
.af.af-hit .af-img{animation:af-hitimg .6s ease-out}@keyframes af-hit{from{transform:scale(.6);opacity:1}to{transform:scale(calc(1.2 + .3*var(--hp,1)));opacity:0}}@keyframes af-hitimg{40%{transform:scale(1.08)}}
.af.af-lead::before{content:"";position:absolute;inset:-40%;z-index:-1;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--ac) 70%,transparent) 0 8deg,transparent 8deg 22deg);-webkit-mask:radial-gradient(circle,transparent 30%,#000 32%,transparent 70%);mask:radial-gradient(circle,transparent 30%,#000 32%,transparent 70%);animation:af-rays 2.6s ease-out forwards}
@keyframes af-rays{from{transform:scale(.4) rotate(0);opacity:0}25%{opacity:1}to{transform:scale(1.2) rotate(60deg);opacity:0}}
.af-off,.af-off *{animation-play-state:paused!important}
.q-basic .af-b,.q-basic .af-f>:not(.af-thin):not(.af-arc){display:none}.q-basic .af{--afd:4%}.q-basic .af::before{border:2px solid var(--ac);content:"";position:absolute;inset:2%;border-radius:50%}
.q-cinematic .af{filter:drop-shadow(0 0 6px color-mix(in srgb,var(--ac) 50%,transparent))}
@keyframes af-spin{to{rotate:360deg}}@keyframes af-spinr{to{rotate:-360deg}}
.af-thin{inset:5%!important;border-radius:50%;border:2px solid var(--ac);box-shadow:0 0 calc(6px*var(--ag)) var(--ac)}.af-thin.soft{border-color:#fbcfe8;box-shadow:0 0 6px #f9a8d4}.af-thin.hair{border-width:1px;opacity:.6}
/* 1 ذهب سائل */
.af-liquidGold{--ac:#f6c94a}.af-blob{inset:4%;border-radius:47% 53% 44% 56%/52% 45% 55% 48%;background:conic-gradient(#fff3b0,#d4a017,#7c5512,#f6d36b,#b7791f,#fff3b0);animation:af-liq ${afD(6)} ease-in-out infinite,af-spin ${afD(9)} linear infinite;filter:drop-shadow(0 0 calc(6px*var(--ag)) #f6c94a)}.af-blob.b2{inset:8%;opacity:.6;animation-direction:reverse,reverse;filter:blur(2px)}
@keyframes af-liq{50%{border-radius:56% 44% 58% 42%/42% 58% 44% 56%}}
/* 2 مدارات ألماس */
.af-orb{inset:2%;border-radius:50%;border:1px solid rgba(191,230,255,.35);animation:af-spin ${afD(5)} linear infinite}.af-orb.o1{inset:-6%;transform:rotateX(65deg);animation-duration:${afD(7)}}.af-orb.o2{inset:-2%;transform:rotateY(65deg);animation-duration:${afD(9)};animation-direction:reverse}
.af-orb b{position:absolute;left:50%;top:-5px;width:10px;height:10px;margin-left:-5px;background:linear-gradient(135deg,#fff,#7cc4ff);transform:rotate(45deg);box-shadow:0 0 8px #bfe6ff;rotate:calc(var(--j)*120deg);transform-origin:5px calc(5px + var(--afz,64px)*.47)}
/* 3 أجنحة */
.af-goldWings .af-b{inset:-30% -62%!important}.af-wl,.af-wr{top:12%;width:44%;height:70%;color:#f6c94a;filter:drop-shadow(0 0 5px #f6c94a)}.af-wl svg,.af-wr svg{fill:#f6c94a}
.af-wl{left:0;transform-origin:100% 55%;animation:af-wing ${afD(2.2)} ease-in-out infinite}.af-wr{right:0;transform-origin:0 55%;animation:af-wingr ${afD(2.2)} ease-in-out infinite}.af-wr svg{transform:scaleX(-1)}
@keyframes af-wing{0%,100%{transform:rotate(0)}50%{transform:rotate(-14deg) scaleY(1.05)}}@keyframes af-wingr{0%,100%{transform:rotate(0)}50%{transform:rotate(14deg) scaleY(1.05)}}
/* 4 تاج */
.af-crown{left:20%;top:-34%;width:60%;height:40%;perspective:200px}.af-crown svg{animation:af-c3d ${afD(4)} ease-in-out infinite;transform-style:preserve-3d;filter:drop-shadow(0 3px 3px rgba(0,0,0,.5))}@keyframes af-c3d{0%,100%{transform:rotateY(-25deg) translateY(0)}50%{transform:rotateY(25deg) translateY(-6%)}}
/* 5 كريستال */
.af-facets{inset:2%;border-radius:50%;background:conic-gradient(from 0deg,#e0f2fe,#93c5fd 12%,#fff 20%,#a5b4fc 33%,#f0abfc 45%,#fff 55%,#7dd3fc 70%,#fff 85%,#e0f2fe);-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%);mask:radial-gradient(circle,transparent 62%,#000 64%);animation:af-spin ${afD(14)} linear infinite}.af-glint{inset:0;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 40deg,rgba(255,255,255,.95) 50deg,transparent 60deg);-webkit-mask:radial-gradient(circle,transparent 60%,#000 62%,transparent 74%);mask:radial-gradient(circle,transparent 60%,#000 62%,transparent 74%);animation:af-spin ${afD(2.6)} linear infinite}
/* 6 زخارف ملكية */
.af-fil{color:#e0b23a;filter:drop-shadow(0 0 3px #f6c94a)}.af-fil path,.af-fil .af-draw{stroke-dasharray:100;animation:af-drawp ${afD(4)} ease-in-out infinite alternate}@keyframes af-drawp{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
/* 7 بلاتيني */
.af-metal{inset:3%;border-radius:50%;background:linear-gradient(115deg,#6b7280,#f9fafb 30%,#9ca3af 45%,#fff 50%,#9ca3af 60%,#e5e7eb 80%,#6b7280) 0 0/250% 100%;-webkit-mask:radial-gradient(circle,transparent 63%,#000 65%);mask:radial-gradient(circle,transparent 63%,#000 65%);animation:af-sheen ${afD(3)} linear infinite}@keyframes af-sheen{to{background-position:-250% 0}}
/* 8 جزيئات تتجمع */
.af-gp{left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#f6c94a;box-shadow:0 0 6px #f6c94a;rotate:var(--a);animation:af-gath ${afD(2.4)} ease-in infinite;animation-delay:var(--d)}@keyframes af-gath{from{transform:translateY(calc(var(--afz,64px)*-.95));opacity:0}60%{opacity:1}to{transform:translateY(calc(var(--afz,64px)*-.5));opacity:0}}
/* 9 حلقات متداخلة */
.af-il{inset:0;border-radius:50%;border:2px solid #f6c94a}.af-il.a{transform:rotateX(70deg);animation:af-ilx ${afD(4)} linear infinite}.af-il.b{transform:rotateY(70deg);border-color:#e5e7eb;animation:af-ily ${afD(5)} linear infinite}.af-il.c{inset:4%;border-color:#fde68a;opacity:.7}
@keyframes af-ilx{to{transform:rotateX(70deg) rotateZ(360deg)}}@keyframes af-ily{to{transform:rotateY(70deg) rotateZ(-360deg)}}
/* 10 زمرد */
.af-emerald{--ac:#10b981}.af-eglow{inset:0;border-radius:50%;background:radial-gradient(circle,transparent 55%,rgba(16,185,129,.55) 62%,transparent 72%);animation:af-pz ${afD(2.4)} ease-in-out infinite}@keyframes af-pz{50%{transform:scale(1.07);opacity:.6}}
.af-gem{inset:0}.af-gem b{position:absolute;left:50%;top:50%;width:12%;height:12%;margin:-6%;background:linear-gradient(135deg,#a7f3d0,#047857);transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.52)) rotate(45deg);box-shadow:0 0 6px #34d399}
/* 11 برق */
.af-bsvg{color:#c4b5fd;filter:drop-shadow(0 0 4px #a78bfa) drop-shadow(0 0 10px #7c3aed)}.af-bolt{stroke-dasharray:22 10;animation:af-boltd ${afD(.6)} steps(3) infinite,af-flk ${afD(1.3)} steps(2) infinite}@keyframes af-boltd{to{stroke-dashoffset:-64}}@keyframes af-flk{50%{opacity:.35}}
/* 12 لهب */
.af-fl{left:50%;top:50%;width:22%;height:38%;margin:-19% -11%;border-radius:50% 50% 40% 40%/70% 70% 30% 30%;background:radial-gradient(60% 70% at 50% 75%,#fff7d6,#facc15 30%,#f97316 60%,transparent 75%);transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.46));transform-origin:50% 100%;filter:blur(1px);animation:af-flame ${afD(.9)} ease-in-out infinite alternate;animation-delay:var(--d)}
@keyframes af-flame{to{height:46%;filter:blur(1.5px) brightness(1.2)}}
/* 13 جليد */
.af-ice{inset:0;animation:af-spin ${afD(18)} linear infinite}.af-ice b{position:absolute;left:50%;top:50%;width:4px;height:var(--l);margin-left:-2px;background:linear-gradient(#fff,#67e8f9);clip-path:polygon(50% 0,100% 100%,0 100%);transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.6))}.af-frost{inset:4%;border-radius:50%;border:2px solid rgba(165,243,252,.8);box-shadow:0 0 10px #67e8f9,inset 0 0 8px #a5f3fc}
/* 14 مغناطيسي */
.af-mag{inset:0;border-radius:50%;border:2px solid #22d3ee;animation:af-magp ${afD(1.8)} ease-out infinite}.af-mag.m2{animation-delay:-.6s}.af-mag.m3{animation-delay:-1.2s;border-color:#a855f7}@keyframes af-magp{from{transform:scale(.95);opacity:1}to{transform:scale(1.45);opacity:0}}
/* 15 تروس */
.af-g1,.af-g2{width:42%;height:42%;color:#94a3b8}.af-g1{left:-14%;bottom:-8%;animation:af-spin ${afD(4)} linear infinite}.af-g2{right:-10%;top:-10%;width:32%;height:32%;animation:af-spinr ${afD(3)} linear infinite}
/* 16 رادار */
.af-rad{inset:-4%;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 290deg,rgba(34,197,94,.7) 360deg);animation:af-spin ${afD(2.2)} linear infinite}.af-radg{inset:-4%;border-radius:50%;background:repeating-radial-gradient(circle,transparent 0 30%,rgba(34,197,94,.45) 30% 31%)}
/* 17 هولوغرام */
.af-holo{inset:0;border-radius:50%;border:2px solid #22d3ee;box-shadow:0 0 12px #22d3ee;animation:af-flk ${afD(2.2)} steps(3) infinite}.af-scan{inset:6%;border-radius:50%;background:linear-gradient(transparent 45%,rgba(103,232,249,.55) 50%,transparent 55%) 0 0/100% 200%,repeating-linear-gradient(transparent 0 3px,rgba(103,232,249,.12) 3px 4px);animation:af-scn ${afD(2)} linear infinite}@keyframes af-scn{from{background-position:0 -100%,0 0}to{background-position:0 100%,0 0}}
/* 18 دوائر إلكترونية */
.af-cir{color:#38bdf8;filter:drop-shadow(0 0 3px #38bdf8)}.af-tr{stroke-dasharray:30 70;animation:af-trd ${afD(1.6)} linear infinite}@keyframes af-trd{to{stroke-dashoffset:-100}}
/* 19 فورمولا */
.af-chk{inset:0;border-radius:50%;background:repeating-conic-gradient(#fff 0 10deg,#111 10deg 20deg);-webkit-mask:radial-gradient(circle,transparent 63%,#000 65%,#000 72%,transparent 74%);mask:radial-gradient(circle,transparent 63%,#000 65%,#000 72%,transparent 74%);animation:af-spin ${afD(3)} linear infinite}
.af-speed{inset:0}.af-speed b{position:absolute;right:92%;top:var(--y);width:40%;height:2px;background:linear-gradient(90deg,transparent,#ef4444);animation:af-spd ${afD(.8)} linear infinite;animation-delay:var(--d)}@keyframes af-spd{from{transform:translateX(40%);opacity:0}50%{opacity:1}to{transform:translateX(-60%);opacity:0}}
/* 20 درع */
.af-hex{inset:-6%;border-radius:50%;background:radial-gradient(circle,transparent 58%,rgba(56,189,248,.25) 60%),conic-gradient(from 30deg,rgba(56,189,248,.5) 0 20deg,transparent 20deg 60deg) ;background-size:auto,auto;-webkit-mask:radial-gradient(circle,transparent 56%,#000 58%);mask:radial-gradient(circle,transparent 56%,#000 58%);animation:af-shf ${afD(3)} ease-in-out infinite}.af-sring{inset:-2%;border-radius:50%;border:2px solid #38bdf8;clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)}@keyframes af-shf{0%,100%{opacity:.4;transform:rotate(0)}50%{opacity:1;transform:rotate(30deg)}}
/* 21 فراشات */
.af-butterflies .af-f{inset:-22%!important}.af-bf{inset:0;animation:af-spin ${afD(7)} linear infinite}.af-bf.f1{inset:6%;animation:af-spinr ${afD(9)} linear infinite}.af-bf.f2{inset:-6%;animation-duration:${afD(12)}}
.af-bf svg{position:absolute;left:41%;top:-4%;width:18%;height:16%;inset:auto;fill:#f5d0fe;filter:drop-shadow(0 0 4px #e879f9);animation:af-flap .28s ease-in-out infinite alternate}.af-bf.f1 svg{fill:#bae6fd;top:auto;bottom:-4%}.af-bf.f2 svg{fill:#fde68a;left:auto;right:-2%;top:44%}
@keyframes af-flap{to{transform:scaleX(.35)}}
/* 22 بتلات */
.af-pt{left:var(--x);top:-20%;width:12%;height:16%;color:#f9a8d4;animation:af-fall ${afD(3.2)} linear infinite;animation-delay:var(--d)}@keyframes af-fall{from{transform:translateY(0) rotate(0);opacity:0}15%{opacity:1}to{transform:translateY(calc(var(--afz,64px)*1.4)) rotate(260deg) translateX(10px);opacity:0}}
/* 23 لآلئ */
.af-pearlr{inset:0;animation:af-spin ${afD(16)} linear infinite}.af-pearlr b{position:absolute;left:50%;top:50%;width:9%;height:9%;margin:-4.5%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#f1e9f5 45%,#c9b8d6);transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.5));box-shadow:0 1px 2px rgba(0,0,0,.3)}
/* 24 حرير */
.af-silkr{inset:-6%;border-radius:50%;background:conic-gradient(from 0deg,transparent,rgba(244,114,182,.8),rgba(253,230,138,.6),transparent 50%,rgba(196,181,253,.7),transparent);filter:blur(4px);-webkit-mask:radial-gradient(circle,transparent 55%,#000 62%,transparent 76%);mask:radial-gradient(circle,transparent 55%,#000 62%,transparent 76%);animation:af-spin ${afD(5)} ease-in-out infinite}.af-silkr.s2{animation-direction:reverse;animation-duration:${afD(7)};opacity:.7}
/* 25 نجوم */
.af-st{left:50%;top:50%;width:14%;height:14%;margin:-7%;background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.56));animation:af-tw ${afD(1.6)} ease-in-out infinite;animation-delay:var(--d);filter:drop-shadow(0 0 4px #bfdbfe)}@keyframes af-tw{50%{scale:.3;opacity:.3}}
/* 26 زجاج */
.af-glass{inset:1%;border-radius:50%;background:conic-gradient(from var(--gr,0deg),rgba(255,59,59,.5),rgba(255,225,77,.5),rgba(61,220,132,.5),rgba(58,160,255,.5),rgba(168,85,247,.5),rgba(255,59,59,.5));-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%);mask:radial-gradient(circle,transparent 62%,#000 64%);backdrop-filter:blur(2px);animation:af-gl ${afD(4)} linear infinite;border:1px solid rgba(255,255,255,.6)}@property --gr{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes af-gl{to{--gr:360deg}}
/* 27 موجات ضوئية */
.af-wave{inset:4%;border-radius:50%;border:2px solid rgba(255,255,255,.6);animation:af-wv ${afD(2.7)} ease-out infinite;animation-delay:var(--d)}@keyframes af-wv{from{transform:scale(1);opacity:.9}to{transform:scale(1.5);opacity:0;border-color:#c4b5fd}}
/* 28 ورود */
.af-rose{left:50%;top:50%;width:18%;height:18%;margin:-9%;transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.54));animation:af-bloom ${afD(3)} ease-in-out infinite;animation-delay:var(--d)}@keyframes af-bloom{0%,100%{scale:.6}50%{scale:1.1}}
/* 29 ريش */
.af-fth{inset:0;animation:af-spin ${afD(20)} linear infinite}.af-fth b{position:absolute;left:50%;top:50%;width:14%;height:30%;margin:-15% -7%;color:#fef3c7;transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.6)) rotate(20deg);animation:af-sway ${afD(2.4)} ease-in-out infinite alternate}.af-fth svg{fill:currentColor;stroke:#d6b98c}@keyframes af-sway{to{rotate:18deg}}
/* 30 قطرات */
.af-drop{left:50%;top:50%;width:8%;height:11%;margin:-5.5% -4%;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:radial-gradient(circle at 35% 35%,#fff,rgba(186,230,253,.6));transform:rotate(var(--a)) translateY(calc(var(--afz,64px)*-.6));animation:af-flt ${afD(2.4)} ease-in-out infinite;animation-delay:var(--d)}@keyframes af-flt{50%{translate:0 -6px}}
/* 31 كسوف */
.af-corona{inset:-12%;border-radius:50%;background:radial-gradient(circle,transparent 46%,#fde68a 50%,rgba(249,115,22,.6) 56%,transparent 70%);animation:af-spin ${afD(10)} linear infinite,af-pz ${afD(3)} ease-in-out infinite;filter:blur(1px)}.af-moon{width:30%;height:30%;right:-6%;top:-6%;border-radius:50%;background:#0b0b10;box-shadow:0 0 8px #fde68a;animation:af-moonm ${afD(6)} ease-in-out infinite}@keyframes af-moonm{50%{translate:-20% 20%}}
/* 32 مجرة */
.af-gal{inset:-18%;border-radius:50%;background:conic-gradient(from 0deg,transparent,rgba(124,58,237,.7),transparent 30%,rgba(34,211,238,.6),transparent 60%,rgba(236,72,153,.6),transparent 90%);-webkit-mask:radial-gradient(circle,transparent 42%,#000 50%,transparent 72%);mask:radial-gradient(circle,transparent 42%,#000 50%,transparent 72%);animation:af-spin ${afD(8)} linear infinite;filter:blur(2px)}
.af-gs{left:50%;top:50%;width:4%;height:4%;margin:-2%;border-radius:50%;background:#fff;box-shadow:0 0 4px #fff;transform:rotate(var(--a)) translateY(calc(-1*var(--r)));animation:af-tw ${afD(2)} ease-in-out infinite}
.af-galaxy .af-f{animation:af-spinr ${afD(30)} linear infinite}
/* 33 شفق */
.af-aur{inset:-16%;border-radius:50%;background:radial-gradient(40% 60% at 30% 40%,rgba(34,225,255,.7),transparent),radial-gradient(40% 60% at 70% 60%,rgba(34,197,94,.6),transparent),radial-gradient(40% 50% at 50% 20%,rgba(168,85,247,.6),transparent);filter:blur(6px);animation:af-aurm ${afD(6)} ease-in-out infinite alternate}@keyframes af-aurm{to{transform:rotate(60deg) scale(1.1);filter:blur(8px) hue-rotate(40deg)}}
/* 34 بوابة */
.af-por{inset:-4%;border-radius:50%;border:3px solid transparent}.af-por.p1{border-top-color:#a855f7;border-bottom-color:#22d3ee;transform:rotateX(60deg);animation:af-por1 ${afD(2.6)} linear infinite}.af-por.p2{inset:-10%;border-left-color:#f472b6;border-right-color:#60a5fa;transform:rotateY(60deg);animation:af-por2 ${afD(3.4)} linear infinite}.af-por.p3{inset:2%;border-top-color:#fff;animation:af-spin ${afD(1.6)} linear infinite;opacity:.7}
@keyframes af-por1{to{transform:rotateX(60deg) rotateZ(360deg)}}@keyframes af-por2{to{transform:rotateY(60deg) rotateZ(-360deg)}}
/* 35 حلقات كوكبية */
.af-pr{left:-30%;right:-30%;top:38%;height:24%;border-radius:50%;border:3px solid #fde68a;transform:rotate(-18deg)}.af-pr.back{clip-path:inset(0 0 50% 0)}.af-pr.front{clip-path:inset(50% 0 0 0);box-shadow:0 2px 6px rgba(0,0,0,.4)}.af-planet .af-f,.af-planet .af-b{animation:af-tilt ${afD(5)} ease-in-out infinite}@keyframes af-tilt{50%{transform:rotate(10deg)}}
/* 36 جاذبية */
.af-gr{left:var(--x);top:-10%;width:5%;height:5%;border-radius:50%;background:#e5e7eb;box-shadow:0 0 4px #fff;animation:af-grf ${afD(1.6)} cubic-bezier(.5,0,1,.5) infinite;animation-delay:var(--d)}@keyframes af-grf{0%{transform:translateY(0)}70%{transform:translateY(calc(var(--afz,64px)*1.1))}85%{transform:translateY(calc(var(--afz,64px)*.95))}100%{transform:translateY(calc(var(--afz,64px)*1.1));opacity:0}}
/* 37 منشور */
.af-prismr{inset:-20%;background:conic-gradient(from 0deg,transparent 0 20deg,rgba(255,59,59,.6) 25deg,rgba(255,225,77,.6) 30deg,rgba(61,220,132,.6) 35deg,rgba(58,160,255,.6) 40deg,transparent 45deg 200deg,rgba(168,85,247,.5) 210deg,transparent 220deg);border-radius:50%;filter:blur(2px);animation:af-spin ${afD(6)} linear infinite;-webkit-mask:radial-gradient(circle,transparent 40%,#000 46%);mask:radial-gradient(circle,transparent 40%,#000 46%)}
/* 38 إضاءة محيطية */
.af-amb{inset:-18%;border-radius:50%;background:radial-gradient(circle,rgba(253,230,138,.45),transparent 65%);animation:af-pz ${afD(4)} ease-in-out infinite}.af-rim{inset:4%;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 250deg,rgba(255,255,255,.9) 300deg,transparent 330deg);-webkit-mask:radial-gradient(circle,transparent 64%,#000 66%);mask:radial-gradient(circle,transparent 64%,#000 66%);animation:af-spin ${afD(5)} ease-in-out infinite}
/* 39 موجات ماء */
.af-rip{inset:0;border-radius:50%;border:2px solid rgba(125,211,252,.8);animation:af-ripm ${afD(2.4)} ease-out infinite;animation-delay:var(--d)}@keyframes af-ripm{from{transform:scale(.9);opacity:1;border-width:3px}to{transform:scale(1.5);opacity:0;border-width:1px}}
/* 40 دخان */
.af-smk{inset:-14%;border-radius:45% 55% 50% 50%;background:radial-gradient(circle at 30% 40%,rgba(200,210,255,.55),transparent 55%);filter:blur(7px);animation:af-spin ${afD(9)} linear infinite}.af-smk.k2{animation-duration:${afD(13)};animation-direction:reverse;background:radial-gradient(circle at 70% 60%,rgba(168,85,247,.5),transparent 55%)}.af-smk.k3{animation-duration:${afD(17)};background:radial-gradient(circle at 50% 20%,rgba(34,211,238,.45),transparent 55%)}
/* 41 خط ذهبي يرسم */
.af-self{stroke-dasharray:100;animation:af-selfd ${afD(3)} ease-in-out infinite;transform:rotate(-90deg);filter:drop-shadow(0 0 3px #f6c94a)}@keyframes af-selfd{0%{stroke-dashoffset:100}50%{stroke-dashoffset:0}100%{stroke-dashoffset:-100}}
/* 42 نقطتان */
.af-td{inset:0;animation:af-spin ${afD(2.6)} linear infinite}.af-td.b{animation-name:af-spinr}.af-td b{position:absolute;left:50%;top:-3%;width:10%;height:10%;margin-left:-5%;border-radius:50%;background:var(--ac);box-shadow:0 0 10px var(--ac)}.af-td.b b{top:auto;bottom:-3%;background:#fff;box-shadow:0 0 10px #fff}
/* 43 قوس */
.af-arc{inset:2%;border-radius:50%;border:3px solid transparent;border-top-color:var(--ac);filter:drop-shadow(0 0 5px var(--ac));animation:af-spin ${afD(1.4)} cubic-bezier(.6,.1,.4,.9) infinite}
/* 44 أطراف هندسية */
.af-cn{inset:0;rotate:var(--r)}.af-cn::before{content:"";position:absolute;left:-6%;top:-6%;width:28%;height:28%;border-left:3px solid var(--ac);border-top:3px solid var(--ac);animation:af-cnm ${afD(1.8)} ease-in-out infinite alternate}@keyframes af-cnm{to{transform:translate(12%,12%)}}
/* 45 متقطع يتجمع */
.af-dash{stroke-dasharray:12 24;transform-origin:center;animation:af-dsh ${afD(3)} ease-in-out infinite alternate}@keyframes af-dsh{from{stroke-dasharray:4 30;rotate:0deg}to{stroke-dasharray:34 0.1;rotate:180deg}}
/* 46 انعكاس الحافة */
.af-edge{inset:2%;border-radius:50%;border:2px solid rgba(255,255,255,.25);background:conic-gradient(from 0deg,transparent 0 330deg,#fff 350deg,transparent 360deg);-webkit-mask:radial-gradient(circle,transparent 64%,#000 66%);mask:radial-gradient(circle,transparent 64%,#000 66%);animation:af-spin ${afD(2.2)} linear infinite}
/* 47 نبض */
.af-pulse{stroke-dasharray:6 94;transform:rotate(-90deg);animation:af-trd ${afD(1.4)} cubic-bezier(.7,0,.3,1) infinite;filter:drop-shadow(0 0 4px var(--ac))}
/* 48 مزدوج */
.af-dm{inset:0;border-radius:50%;border:2px dashed var(--ac);animation:af-spin ${afD(8)} linear infinite}.af-dm.b{inset:9%;border:2px solid transparent;border-left-color:#fff;border-right-color:#fff;animation:af-spinr ${afD(1.8)} ease-in-out infinite}
/* 49 يتطور */
.af-evolving i{inset:0;border-radius:50%;opacity:0;transition:opacity .5s}.af-ev0{border:2px solid var(--ac);opacity:1!important}.af-ev1{border:3px solid transparent;border-top-color:#fff;animation:af-spin ${afD(2)} linear infinite}.af-ev2{inset:-10%!important;background:conic-gradient(from 0deg,transparent,var(--ac),transparent 40%);-webkit-mask:radial-gradient(circle,transparent 62%,#000 66%,transparent 72%);mask:radial-gradient(circle,transparent 62%,#000 66%,transparent 72%);animation:af-spinr ${afD(3)} linear infinite}.af-ev3{inset:-22%!important;background:repeating-conic-gradient(color-mix(in srgb,var(--ac) 60%,transparent) 0 6deg,transparent 6deg 20deg);-webkit-mask:radial-gradient(circle,transparent 55%,#000 58%,transparent 72%);mask:radial-gradient(circle,transparent 55%,#000 58%,transparent 72%);animation:af-spin ${afD(10)} linear infinite}
.af-evolving[data-lv="1"] .af-ev1,.af-evolving[data-lv="2"] .af-ev1,.af-evolving[data-lv="2"] .af-ev2,.af-evolving[data-lv="3"] .af-ev1,.af-evolving[data-lv="3"] .af-ev2,.af-evolving[data-lv="3"] .af-ev3,.af-evolving[data-hot="1"] .af-ev1,.af-evolving[data-hot="2"] .af-ev2,.af-evolving[data-hot="3"] .af-ev3{opacity:1}
/* 50 Signature */
.af-sig{inset:-10%;border-radius:50%;background:conic-gradient(from 0deg,#4d8dff,#f6c94a,#4d8dff);filter:blur(10px);opacity:.45;animation:af-spin ${afD(6)} linear infinite}.af-sigs{animation:af-spin ${afD(12)} linear infinite}.af-sigp{stroke-dasharray:70 30;animation:af-trd ${afD(3)} linear infinite;filter:drop-shadow(0 0 4px #4d8dff)}
`;
