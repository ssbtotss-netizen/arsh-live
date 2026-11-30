// ====== مدة البث (Live Duration): الاحتساب من جلسة البث على الخادم + صياغات العرض ======
// البداية: وقت بدء البث الحقيقي من TikTok (create_time) إن توفر، وإلا بداية الجلسة المسجلة على الخادم، أو بداية يدوية.
// لا يعتمد على وقت فتح الصفحة: تحديث الصفحة/OBS وإعادة الاتصال لا تغيّر المدة. الانتهاء الفعلي يجمّد المدة.

/** بداية الاحتساب للجلسة الحالية (يدوي ← TikTok ← الجلسة) */
export function durStartOf(L){ if(!L) return null; const M=L.durMan; if(M&&M.at&&(M.sid==null||M.sid===L.sid)) return M.at; return L.sid?(L.streamStart||L.startedAt||null):null }
/** المدة الحالية: {ms (مع المتراكم إن فُعّل الاستمرار), cur (هذا البث فقط), acc, running, ended, src} */
export function durOf(C,now){ const L=(C&&C.live)||{}, M=L.durMan, man=!!(M&&M.at&&(M.sid==null||M.sid===L.sid));
 const start=durStartOf(L); let end=null;
 if(man&&M.stop) end=M.stop; else if(!man&&L.sid&&L.endedAt) end=L.endedAt;
 const cur=start?Math.max(0,(end||now)-start):0, acc=(L.durCarry?Math.max(0,+L.durAcc||0):0)+Math.max(0,+L.durPrev||0);
 return {ms:cur+acc,cur,acc,running:!!start&&!end,ended:!!start&&!!end,idle:!start,src:man?"manual":L.streamStart?"tiktok":start?"session":"none",start} }

/** تقسيم المدة حسب المعادلات: إجمالي الساعات = ث÷3600، الأيام = ث÷86400، ساعات اليوم = إجمالي الساعات %24 */
export function durSplit(ms){ const s=Math.floor(Math.max(0,+ms||0)/1000); return {s,tm:Math.floor(s/60),th:Math.floor(s/3600),d:Math.floor(s/86400),h:Math.floor(s/3600)%24,m:Math.floor(s/60)%60,sec:s%60} }

export const DU_MODES=[
 ["auto","تلقائي — 19:22:18 ثم «1 يوم | 02:15:30» بعد 24 ساعة"],
 ["hours","إجمالي الساعات — 181:20:38"],
 ["dhms","الأيام والساعات والدقائق والثواني — 07:13:20:38"],
 ["days_only","الأيام فقط — 7 أيام"],
 ["days_hours","الأيام والساعات — 7 أيام و13 ساعة"],
 ["detail","عرض تفصيلي — 7 أيام و13 ساعة و20 دقيقة و38 ثانية"],
 ["minimal","عرض مختصر — 7D : 13H : 20M : 38S"],
 ["days_dash","الأيام والساعات بشكل مستقل — 7 DAYS — 13:20:38"],
 ["dual","عرض مزدوج — 181:20:38 — 7 أيام"],
 ["dual_words","عرض مزدوج بالكلمات — 181 ساعة — 7 أيام"],
 ["hours_word","الساعات فقط — 181 ساعة"],
 ["cur_day","اليوم الحالي من البث — اليوم الثامن"],
 ["en_dh","عرض إنجليزي — 7 DAYS — 13 HOURS"],
 ["decimal","عرض عشري للأيام — 7.56 يوم"],
 ["custom","عرض مخصص — تختار الوحدات الظاهرة"],
 ["hours_days","الساعات مع الأيام — 48 ساعة | يومان"],
 ["hours_days_detail","الساعات والأيام بالتفصيل — 53 ساعة | يومان و5 ساعات"],
 ["hms_days","الوقت الإجمالي مع الأيام — 48:35:20 | يومان"],
 ["days_time","الأيام مع الوقت — يومان | 05:20:15"],
 ["full","التفاصيل الكاملة — يومان | 5 ساعات | 30 دقيقة | 45 ثانية"]];

const p2=n=>String(n).padStart(2,"0");
/** صيغ العدد العربية: 1 مفرد، 2 مثنى، 3–10 جمع، 11+ مفرد */
const AR={d:["يوم","يومان","أيام","يوماً","يوم واحد"],h:["ساعة","ساعتان","ساعات","ساعة","ساعة واحدة"],m:["دقيقة","دقيقتان","دقائق","دقيقة","دقيقة واحدة"],s:["ثانية","ثانيتان","ثوانٍ","ثانية","ثانية واحدة"]};
const EN={d:["Day","Days"],h:["Hour","Hours"],m:["Minute","Minutes"],s:["Second","Seconds"]};
/**
 * عبارة «عدد + وحدة» كقطع: [{k:"n"|"u", t}] — n=رقم، u=كلمة
 * long: «يوم واحد» بدل «1 يوم» · unit=false: الرقم فقط (حتى «يومان» تصبح 2)
 */
export function durWord(n,kind,lang,{long=false,unit=true}={}){ const N=Math.max(0,Math.floor(+n||0));
 if(!unit) return [{k:"n",t:String(N)}];
 if(lang==="en") return [{k:"n",t:String(N)},{k:"u",t:" "+(N===1?EN[kind][0]:EN[kind][1])}];
 const w=AR[kind];
 if(N===0) return [{k:"n",t:"0"},{k:"u",t:" "+w[0]}];
 if(N===1) return long?[{k:"u",t:w[4]}]:[{k:"n",t:"1"},{k:"u",t:" "+w[0]}];
 if(N===2) return [{k:"u",t:w[1]}];
 if(N>=3&&N<=10) return [{k:"n",t:String(N)},{k:"u",t:" "+w[2]}];
 return [{k:"n",t:String(N)},{k:"u",t:" "+w[3]}] }
const tag=(arr,kind)=>arr.map(x=>({...x,c:kind}));
/** «يومان و5 ساعات» / «2 Days 5 Hours» */
function daysDetail(d,h,lang,o){ const a=tag(durWord(d,"d",lang,{long:true,unit:o.unitD}),"d"); if(!h) return a;
 return [...a,{k:"x",t:lang==="en"?" ":" و",c:"d"},...tag(durWord(h,"h",lang,{unit:o.unitH}),"h")] }

/**
 * يحوّل المدة إلى قطع عرض حسب طريقة العرض — كل قطعة {k:"n"|"u"|":"|"|"|"x", t, c:"d"|"h"|"m"|"s"}
 * o: {mode, lang, daysAlways, showD, showH, showM, showS, unitD, unitH, sep, dayDetail, totalH}
 */
export function duParts(ms,o={}){
 const lang=o.lang==="en"?"en":"ar", mode=o.mode||"auto", S=durSplit(ms);
 const showD=o.showD!==false, showH=o.showH!==false, showM=o.showM!==false, showS=o.showS!==false;
 const unitD=o.unitD!==false, unitH=o.unitH!==false, sep=o.sep!=null?String(o.sep):"|";
 const SEP=[{k:"|",t:` ${sep} `}], C={k:":",t:":"};
 const daysOn=showD&&(S.d>0||!!o.daysAlways);
 /** وقت HH:MM:SS — الساعات إجمالية أو ضمن اليوم، والمخفي يُدمج فيما قبله حتى لا يضيع وقت */
 const clock=(hoursTotal)=>{ const out=[];
  let H=hoursTotal?S.th:S.h, M=S.m, Sx=S.sec;
  if(!showH){ M=(hoursTotal?S.tm:S.tm-S.d*1440) } // بدون ساعات: الدقائق إجمالية
  if(showH){ out.push({k:"n",t:p2(H),c:"h"}) }
  if(showM){ if(out.length) out.push({...C,c:"m"}); out.push({k:"n",t:p2(M),c:"m"}) }
  if(showS){ if(out.length) out.push({...C,c:"s"}); out.push({k:"n",t:p2(Sx),c:"s"}) }
  return out };
 const dShort=()=>tag(durWord(S.d,"d",lang,{unit:unitD}),"d"), dLong=()=>tag(durWord(S.d,"d",lang,{long:true,unit:unitD}),"d");
 const hTot=()=>tag(durWord(S.th,"h",lang,{unit:unitH}),"h");
 switch(mode){
  case "hours": return clock(true);
  case "hours_days": return [...(showH?hTot():[]),...(daysOn&&showH?SEP:[]),...(daysOn?dLong():[])];
  case "hours_days_detail": return [...(showH?hTot():[]),...(daysOn&&showH?SEP:[]),...(daysOn?daysDetail(S.d,S.h,lang,{unitD,unitH}):[])];
  case "hms_days": return [...clock(true),...(daysOn?[...SEP,...(o.dayDetail?daysDetail(S.d,S.h,lang,{unitD,unitH}):dLong())]:[])];
  case "days_time": return [...(showD?dShort():[]),...(showD?SEP:[]),...clock(!showD)];
  case "full": { const parts=[]; const add=a=>{ if(parts.length) parts.push(...SEP); parts.push(...a) };
   if(daysOn) add(dLong()); if(showH) add(tag(durWord(daysOn?S.h:S.th,"h",lang,{unit:unitH}),"h"));
   if(showM) add(tag(durWord(showH?S.m:S.tm,"m",lang),"m")); if(showS) add(tag(durWord(S.sec,"s",lang),"s")); return parts }
  case "minimal": { const L=lang==="en"?{d:"D",h:"H",m:"M",s:"S"}:{d:"ي",h:"س",m:"د",s:"ث"}, parts=[]; const add=(n,k)=>{ if(parts.length) parts.push({k:":",t:" : ",c:k}); parts.push({k:"n",t:n,c:k},{k:"u",t:L[k],c:k}) };
   if(daysOn) add(String(S.d),"d"); if(showH) add(p2(daysOn?S.h:S.th),"h"); if(showM) add(p2(showH?S.m:S.tm),"m"); if(showS) add(p2(S.sec),"s"); return parts }
  case "dhms": { const out=[]; const add=(t,k)=>{ if(out.length) out.push({k:":",t:":",c:k}); out.push({k:"n",t,c:k}) };
   if(showD) add(p2(S.d),"d"); if(showH) add(p2(showD?S.h:S.th),"h"); if(showM) add(p2(showH?S.m:(showD?S.tm-S.d*1440:S.tm)),"m"); if(showS) add(p2(S.sec),"s"); return out }
  case "days_only": return dLong();
  case "days_hours": return showH?daysDetail(S.d,S.h,lang,{unitD,unitH}):dLong();
  case "detail": { const out=[]; const add=a=>{ if(out.length) out.push({k:"x",t:lang==="en"?" ":" و",c:a[0].c}); out.push(...a) };
   if(showD&&S.d>0||o.daysAlways) add(tag(durWord(S.d,"d",lang,{long:true,unit:unitD}),"d")); if(showH) add(tag(durWord(daysOn?S.h:S.th,"h",lang,{unit:unitH}),"h"));
   if(showM) add(tag(durWord(S.m,"m",lang),"m")); if(showS) add(tag(durWord(S.sec,"s",lang),"s")); return out.length?out:[{k:"n",t:"0",c:"s"}] }
  case "days_dash": { const dw=lang==="en"?[{k:"n",t:String(S.d),c:"d"},{k:"u",t:" "+(S.d===1?"DAY":"DAYS"),c:"d"}]:dShort(); return [...(showD?[...dw,{k:"|",t:" — ",c:"d"}]:[]),...clock(!showD)] }
  case "hours_word": return tag(durWord(S.th,"h",lang,{unit:unitH}),"h");
  case "dual_words": return [...tag(durWord(S.th,"h",lang,{unit:unitH}),"h"),{k:"|",t:" — ",c:"d"},...dLong()];
  case "cur_day": { const c=S.d+1; if(lang==="en") return [{k:"u",t:"DAY ",c:"d"},{k:"n",t:String(c),c:"d"}]; return [{k:"u",t:"اليوم "+(AR_ORD[c]||c),c:"d"}] }
  case "en_dh": return [{k:"n",t:String(S.d),c:"d"},{k:"u",t:S.d===1?" DAY":" DAYS",c:"d"},{k:"|",t:" — ",c:"h"},{k:"n",t:String(S.h),c:"h"},{k:"u",t:S.h===1?" HOUR":" HOURS",c:"h"}];
  case "dual": return [...clock(true),{k:"|",t:" — ",c:"d"},...dLong()];
  case "decimal": { const v=(S.s/86400).toFixed(+o.decimals>=0?Math.min(3,+o.decimals):2); return [{k:"n",t:v,c:"d"},{k:"u",t:" "+(lang==="en"?(v==="1.00"?"Day":"Days"):"يوم"),c:"d"}] }
  case "custom": { const tot=!!o.totalH||!daysOn; return [...(daysOn?[...dShort(),...SEP]:[]),...clock(tot)] }
  default: // auto: أقل من يوم «19:22:18»، ومن 24 ساعة «1 يوم | 02:15:30» — الساعات لا تُصفّر دون زيادة الأيام
   return daysOn?[...dShort(),...SEP,...clock(false)]:clock(true) }
}
/** النص الكامل (للسجل والاختبارات وقارئ الشاشة) */
export const durText=(ms,o)=>duParts(ms,o).map(p=>p.t).join("");
/** خيارات العرض من إعدادات العنصر */
export const durOpts=w=>({decimals:w.duDec,mode:w.duMode||"auto",lang:w.duLang==="en"?"en":"ar",daysAlways:!!w.duDaysAlways,showD:w.duShowD!==false,showH:w.duShowH!==false,showM:w.duShowM!==false,showS:w.duShowS!==false,unitD:w.duUnitD!==false,unitH:w.duUnitH!==false,sep:w.duSep??"|",dayDetail:!!w.duDayDetail,totalH:!!w.duTotalH});

/** الترتيب العربي للأيام: «اليوم السابع» */
const AR_ORD=["","الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر","السادس عشر","السابع عشر","الثامن عشر","التاسع عشر","العشرين"];
const EN_ORD=n=>n+(n%100>=11&&n%100<=13?"th":["th","st","nd","rd"][n%10]||"th");
/** نص الأيام المخصص — {n} عدد الأيام المكتملة، {ord} ترتيبها (السابع)، {cur} ترتيب اليوم الجاري (الثامن)، {next} رقم اليوم الجاري، {unit} العدد مع الكلمة */
export function durDaysText(ms,o={}){ const S=durSplit(ms), lang=o.lang==="en"?"en":"ar", n=S.d, cur=n+1;
 const unitW=durWord(n,"d",lang,{long:false,unit:true}).map(x=>x.t).join("");
 const tpl=String(o.tpl||"").trim();
 if(!tpl) return unitW;
 const on=Math.max(1,n), ORD=k=>lang==="en"?EN_ORD(k):(AR_ORD[k]||String(k));
 return tpl.replace(/\{n\}/g,String(n)).replace(/\{next\}/g,String(cur)).replace(/\{ord\}/g,ORD(on)).replace(/\{cur\}/g,ORD(cur)).replace(/\{unit\}/g,unitW).slice(0,60) }
/** مراحل الاحتفال الافتراضية (بالساعات) */
export const DU_MILESTONES=[[12,"12 ساعة"],[24,"24 ساعة"],[48,"يومين"],[72,"3 أيام"],[120,"5 أيام"],[168,"7 أيام"],[240,"10 أيام"],[360,"15 يوماً"],[720,"30 يوماً"]];
