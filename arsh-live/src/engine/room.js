// ====== غرفة البث: تربط المحركات الثلاثة دون خلطها ======
// استقبال الأحداث → (منع التكرار) → محرك القوائم + محرك السبثون/المؤقتات → رسائل للعرض
// نفس الكود يعمل على الخادم (الوضع الحقيقي) وفي المتصفح (وضع التجربة بدون خادم).
import { audCtl, audGateOut, audTtsOk } from "./audioctl.js";
import { newBattle, battleOp, battleOnEvent, battleTick } from "./battle.js";
import { emptyData, applyEvent } from "./leaderboard.js";
import { emptyDonations, applyDonation } from "./donations.js";
import { followersOp, followersOnEvent } from "./followers.js";
import { latestOnEvent } from "./latest.js";
import { normalizeEvent } from "./events.js";
import { chatPush } from "./chat.js";
import { topsOnEvent } from "./tops.js";
import { sessionOnLive, sessionTick, sessionOnEvent } from "./poststats.js";
import { actionsOnEvent, newActState, actLog } from "./actions.js";
import { musicOnEvent, musicOp, newMusicState, defaultMusicCfg, musicSearch, musicAdd, musicNext, musicLog, musicAddedText } from "./music.js";
import { botsOnEvent, botsTick, newBotState } from "./bots.js";
import { alCfg, alFill, alNewState, alertsOnEvent, alertsOnLogs, alertsOnLive, alertsOnEnd, alertsManual, alLibTest, alVars, alTrigTest, alTrigSim, alConvert } from "./alerts.js";
import { giftStreak, glogPush } from "./giftstreak.js";
import { modState, modApply, modPin, modCheck, modAutoState, modAutoCfg, modKey } from "./chatmod.js";
import { chatMsgOf } from "./chat.js";
import { hkCfg, hkFind, hkMs, hkDesc, HK_ACT } from "./hotkeys.js";
import { ttsCfg, ttsState, ttsEnqueue, ttsFind, ttsDonText, ttsVoiceFor, ttsFill, ttsSafeName, ttsModerate, ttsClean, TTS_VOICE } from "./tts.js";
import { sndCfg, sndNewState, sndOnEvent, sndOnLogs, sndSessionReset, sndManual, SND_EVENTS, sndRef } from "./sounds.js";
import { dgFxOnDonation } from "./dgoalcore.js";
import { liveState, sessDecide, sessOpen, sessClose, sessPublic, okStart, sessStats } from "./session.js";
import { statsState, statsOnEvent, statsViewers, statsOffline } from "./livestats.js";
import { newClockState, giftCoins, subathonOp, subathonOnEvent, subathonOnDonation, migrateRules, subathonTick, timerOp, timerTick, newTimer } from "./clock.js";

const LIVE_TYPES=new Set(["like","gift","comment","superchat","cheer","raid","follow","subscribe","share","join","reset","shuffle","donation","donation_refund","donation_session","donation_clear_tests"]);
const DON_TYPES=new Set(["donation","donation_refund","donation_session","donation_clear_tests"]);
export function newRoom(){ return {D:emptyData(),H:[],C:newClockState(),DN:emptyDonations(),seen:new Map(),live:false,logs:[]} }
function keep(R,logs){ if(!logs.length) return; R.logs=(R.logs||[]); for(const l of logs) R.logs.unshift(l); if(R.logs.length>300) R.logs.length=300 }

/** حدث بث (حقيقي أو تجريبي). يرجع {out: رسائل للبث للعملاء, logs: سجلات وقت للحفظ} */
/** منع التكرار: نافذة زمنية (10 دقائق) بدل عدد ثابت — في الإكسبلور تصل آلاف الأحداث في دقيقة فكانت المعرفات القديمة تُنسى بسرعة */
function seenPrune(S,now){ const lim=now-600000; for(const [k,t] of S){ if(S.size<=20000||t>=lim) break; S.delete(k) } if(S.size>60000){ const it=S.keys(); while(S.size>50000) S.delete(it.next().value) } }
export function roomEvent(R,ev,now){ return roomAudGate(R,roomEvent0(R,ev,now),ev) }
function roomEvent0(R,ev,now){
 if(!ev||!LIVE_TYPES.has(ev.type)) return {out:[],logs:[]};
 // أحداث متأخرة من بث سابق (roomId مختلف عن الجلسة الحالية، أو من جلسة أُغلقت) لا تغيّر أرقام البث الجديد
 if(ev.lr!=null&&R.C&&R.C.live&&R.C.live.roomId&&(String(ev.lr)!==String(R.C.live.roomId)||(R.C.live.endedAt&&ev.type==="like"))) return {out:[],logs:[],stale:true};
 ev=normalizeEvent(ev,{now}); if(!ev) return {out:[],logs:[],bad:true};
 // التبرعات: محرك مستقل لا يلمس قوائم TikTok
 if(DON_TYPES.has(ev.type)){ R.DN=R.DN||emptyDonations(); ev.t=ev.t||now; if(!applyDonation(R.DN,ev)) return {out:[],logs:[],dup:true};
  // الدونيشن المؤكد فقط يصل هنا (المزوّد تحقق منه) ومرة واحدة فقط (applyDonation يمنع التكرار)
  R.C.latest=R.C.latest||{}; latestOnEvent(R.C.latest,ev,now);
  R.CHAT=R.CHAT||[]; chatPush(R.CHAT,ev);
  const out=[{t:"event",ev}], logs=ev.type==="donation"?subathonOnDonation(R.C.subathon,ev,now):[]; keep(R,logs); if(logs.length) out.push({t:"clock",C:R.C,now,logs});
 roomActions(R,ev,now,out); if(ev.type==="donation"){ const nm=String(ev.name||""), cur=String(ev.currency||"").toUpperCase(); ev.donorTotal=nm&&!ev.anonymous?R.DN.list.filter(d=>d.name===nm&&d.currency===cur&&!d.test).reduce((a,d)=>a+Math.max(0,d.amount-(d.refunded||0)),0):""; }
 if((ev.type==="donation"||ev.type==="donation_refund")&&statsOnEvent(R.C,ev,now)) out.push({t:"stats",ST:R.C.stats});
 roomAlerts(R,ev,logs,now,out); roomSounds(R,ev,logs,now,out); if(ev.type==="donation"&&!ev.test) roomDgFx(R,now,out); roomTts(R,ev,logs,now,out); botOut(R,ev,now,out); return {out,logs} }
 // هدايا TikTok: السلاسل ترسل عدداً تراكمياً — نحتسب الزيادة الجديدة فقط (وسجل الهدايا يوضح كل حدث)
 let gdiag=null;
 if(ev.type==="gift"){ const g=giftStreak(R.C,ev,now); gdiag=g.diag; if(!g.ev){ const it=glogPush(R.C,gdiag); return {out:[{t:"glog",it}],logs:[],gsdup:true} } ev=g.ev }
 if(ev.id){ if(R.seen.has(ev.id)) return {out:[],logs:[],dup:true}; R.seen.set(ev.id,now); if(R.seen.size>20000) seenPrune(R.seen,now) }
 ev.t=ev.t||now;
 if(ev.type==="like"&&+ev.total>0&&R.C){ const L0=liveState(R.C); if(+ev.total>(+L0.tkLikes||0)) L0.tkLikes=+ev.total }
 applyEvent(R.D,R.H,ev);
 const topEv=roomTopChange(R,ev,now);
 const out=[{t:"event",ev}];
 const logs=subathonOnEvent(R.C.subathon,ev,now,R.D.tot); keep(R,logs);
 R.C.latest=R.C.latest||{}; latestOnEvent(R.C.latest,ev,now);
 R.CHAT=R.CHAT||[]; chatPush(R.CHAT,ev);
 roomAutoMod(R,ev,now,out);
 roomMusic(R,ev,now,out);
 sessionOnEvent(R,ev);
 faRoomTTS(R,ev,now,out);
 R.C.tops=R.C.tops||{}; topsOnEvent(R.C.tops,ev,now,(R.botCfg&&R.botCfg.tzMin)??180);
 roomActions(R,ev,now,out);
 if(R.C.battle&&battleOnEvent(R.C.battle,ev,now)){ if(ev.type==="like") R.btDirty=true; else if(!logs.length) out.push({t:"clock",C:R.C,now,logs:[],bt:1}) } // تحدي الفريقين: الهدايا فوراً، التكبيس مجمّع كل ثانية
 if(ev.type==="follow"){ R.C.followers=R.C.followers||{}; if(followersOnEvent(R.C.followers,ev,now)&&!logs.length) out.push({t:"clock",C:R.C,now,logs:[],fc:"tiktok"}) }
 if(statsOnEvent(R.C,ev,now)) out.push({t:"stats",ST:R.C.stats}); // إحصائيات البث: دعم الجلسة بوحدته الأصلية
 if(gdiag){ const mine=logs.filter(l=>l.eventId===ev.id), ms=mine.reduce((a,l)=>a+(+l.deltaMs||0),0), capped=mine.some(l=>l.requestedMs!==l.deltaMs);
  const it=glogPush(R.C,gdiag,{ms,why:ms?"":giftWhy(R.C.subathon,ev)}); if(capped) it.why="وصل السبثون للحد الأقصى — أُضيف جزء من الوقت"; out.push({t:"glog",it}) }
 if(logs.length) out.push({t:"clock",C:R.C,now,logs});
 roomAlerts(R,ev,logs,now,out); roomSounds(R,ev,logs,now,out); if(topEv) roomSounds(R,topEv,[],now,out); roomTts(R,ev,logs,now,out);
 botOut(R,ev,now,out);
 return {out,logs};
}
/** سبب عدم إضافة وقت لهدية (لسجل الهدايا) — بدون تخمين قيم */
function giftWhy(s,ev){ if(!s) return "السبثون غير مُعد";
 if(!(s.status==="running"||(s.status==="paused"&&s.countWhilePaused))) return s.status==="paused"?"السبثون متوقف مؤقتاً":"السبثون غير مشغّل";
 const R=s.rules||{}; if(R.auto===false) return "الإضافة التلقائية مطفأة";
 const mode=R.giftMode||"gifts_first", L=R.list||[];
 const hasGift=L.some(r=>r.kind==="gift"&&r.enabled), hasCoins=L.some(r=>r.kind==="coins"&&r.enabled);
 if(mode==="gifts"&&!hasGift) return "لا توجد قاعدة هدايا مفعّلة";
 if(mode!=="gifts"&&R.coinsOn!==false&&hasCoins&&giftCoins(R,ev)==null) return "قيمة الهدية بالكوين غير معروفة — حددها يدوياً في قواعد الهدايا";
 if(mode!=="gifts"&&hasCoins) return "يتجمع مع الهدايا القادمة حتى يكتمل حد الكوين (أو فترة انتظار القاعدة)";
 return "لا توجد قاعدة مطابقة لهذه الهدية (أو فترة انتظار القاعدة)" }
/** صندوق الآيرتات: القواعد تأتي من إعدادات المستخدم (botCfg.alerts) — الغرفة مصدر واحد فلا يتكرر الآيرت بين روابط OBS */
function roomAlertCfg(R){ const raw=R.botCfg&&R.botCfg.alerts; if(!raw) return null; if(R.ALraw!==raw){ R.ALraw=raw; R.ALc=alCfg(raw) } R.AL=R.AL||alNewState(); return R.ALc }
/* ===== إدارة الشات: الإشراف التلقائي (محلي افتراضياً) ===== */
function roomAutoMod(R,ev,now,out){ if(ev.type!=="comment"||ev.test) return; const M=modState(R.C); if(!M.auto.on) return; R.AM=R.AM||modAutoState(); const m=chatMsgOf(ev); if(!m) return;
 let v=null; try{ v=modCheck(M.auto,R.AM,M,m,now) }catch(e){ return } if(!v) return;
 const base={platform:m.platform,uid:m.uid,name:m.name,msgId:m.id,auto:true,reason:v.reason};
 if(v.action==="warn"){ M.log.unshift({at:now,act:"warn",platform:m.platform,uid:m.uid,name:m.name,msgId:m.id,auto:true,reason:v.reason}); if(M.log.length>100) M.log.length=100 }
 else { modApply(M,{...base,act:"hide"},now); if(v.action==="timeout") modApply(M,{...base,act:"timeout",sec:M.auto.timeoutSec},now); if(v.action==="ban") modApply(M,{...base,act:"ban"},now);
  // على المنصة الأصلية: فقط إذا فعّله صانع المحتوى صراحةً (معطّل افتراضياً) والخادم يتحقق من الربط والصلاحيات
  if(M.auto.native&&v.action!=="hide") out.push({t:"modnative",a:{...base,act:v.action,sec:M.auto.timeoutSec}}) }
 out.push({t:"clock",C:R.C,now,logs:[],cm:1}) }
/* ===== مكتبة الأصوات: القرار هنا (مصدر واحد) — رابط OBS يشغّل فقط ===== */
/** مفتاح التحكم بالأصوات (من إعدادات مكتبة الأصوات) — يطبَّق على كل مخرجات الغرفة */
function roomAudCtl(R){ const raw=R.botCfg&&R.botCfg.sounds; const c=raw&&raw.ctl; if(R.AUDraw!==c){ R.AUDraw=c; R.AUDc=c?audCtl(c):null } return R.AUDc }
function roomAudGate(R,res,ev){ try{ const ctl=roomAudCtl(R); if(ctl&&res){ if(Array.isArray(res.out)) audGateOut(ctl,res.out,ev); else if(Array.isArray(res)) audGateOut(ctl,res,ev) } }catch(e){} return res }
function roomSoundCfg(R){ const raw=R.botCfg&&R.botCfg.sounds; if(!raw) return null; if(R.SNDraw!==raw){ R.SNDraw=raw; R.SNDc=sndCfg(raw) } R.SND=R.SND||sndNewState(); return R.SNDc }
function roomSoundGoals(R){ const L=R.botCtx&&R.botCtx.layout, v=R.D&&R.D.tot?R.D.tot.likes:0; return (L&&Array.isArray(L.widgets)?L.widgets:[]).filter(w=>w&&w.type==="goal"&&+w.target>0).map(w=>({id:"lk:"+w.id+":"+w.target,kind:"likes",target:+w.target,value:v})) }
/** تغيّر المتصدّر في التكبيس أو الدعم ← حدث «rank_top» لصوت التتويج (من مكتبة الأصوات) */
function roomTopChange(R,ev,now){ if(ev.type!=="like"&&ev.type!=="gift") return null; const sc=ev.type==="like"?"likes":"gifts", B=R.D&&R.D[sc]; if(!B) return null; let top=null; for(const r of Object.values(B)) if(!top||r.v>top.v) top=r; R.TOP=R.TOP||{}; const prev=R.TOP[sc]; R.TOP[sc]=top&&top.k; if(!top||!prev||prev===top.k) return null; return {id:"rt:"+sc+":"+top.k+":"+now,type:"rank_top",scope:sc,user:{id:top.k,name:top.name,avatar:top.av},test:!!ev.test} }
/** V24: مؤثرات مراحل هدف الدونيشن (25/50/75/100%) — على الخادم مرة واحدة لكل مرحلة، فلا تتكرر مع تحديث الصفحة أو إعادة الاتصال */
function roomDgFx(R,now,out){ try{ const DC=(R.botCtx||{}).donCfg; if(!DC||!Array.isArray(DC.goals)||!DC.goals.some(g=>g&&g.fx&&g.fx.on!==false)) return; R.DGM=R.DGM||{}; const tm=(R.C.timers||[]).find(t=>t.id==="stream");
  const F=dgFxOnDonation(DC,R.DN,R.DGM,{now,tz:DC.tz,weekStart:DC.weekStart,streamStart:tm&&(tm.startedAt||tm.startAt),epoch:R.DN&&R.DN.gEpoch});
  for(const f of F){ out.push({t:"dgfx",goalId:f.goalId,m:f.m,stage:f.stage,stages:f.stages,fx:{text:f.fx.text,celebrate:f.fx.celebrate}});
   if(f.fx.alertId) out.push({t:"alert",items:[{id:"dg:"+f.goalId+":"+f.stage+":"+f.m+":"+now,ruleId:"dg:"+f.goalId,alertId:String(f.fx.alertId).slice(0,80),event:"donation",level:"goal",priority:20,vars:{display_name:f.m>=100?"تم تحقيق الهدف 🎉":`${f.m}% من الهدف`,message:f.name||"",amount:String(f.cur),currency:f.currency,goal:String(f.target)},over:{hideAv:true}}]});
   if(f.fx.soundId) out.push({t:"snd",items:[{id:"dg:"+f.goalId+":"+f.m+":"+now,rule:"dg:"+f.goalId,ev:"goal",s:sndRef({src:f.fx.soundId,vol:100}),prio:50,at:now,merged:0,test:false,low:false}]}) } }catch(e){} }
function roomSounds(R,ev,logs,now,out){ const c0=roomSoundCfg(R), c=c0&&c0.on?c0:null; R.SND=R.SND||sndNewState(); if(!c&&!(logs&&logs.length)) return; try{
  const ac=roomAlertCfg(R), ctx={totalLikes:R.D&&R.D.tot?R.D.tot.likes:0,goals:roomSoundGoals(R),explore:!!R.explore,rates:ac&&ac.don&&ac.don.rates};
  const items=[...(ev&&c?sndOnEvent(c,R.SND,ev,now,ctx):[]),...sndOnLogs(c,R.SND,logs||[],now,{rules:R.C&&R.C.subathon&&R.C.subathon.rules&&R.C.subathon.rules.list,soundsOff:R.C&&R.C.subathon&&R.C.subathon.soundsOff})];
  { const sa=R.C&&R.C.subathon, sh=sa&&sa.shield; const hit=(logs||[]).find(l=>l.sa==="shield_on"); if(hit&&sh&&sh.sound&&!sa.soundsOff&&sndRef({src:sh.sound}).src) items.push({id:"shield:"+hit.seq,rule:"shield",ev:"shield",s:sndRef({src:sh.sound,vol:Math.round(100*(sh.soundVol==null?1:Math.max(0,Math.min(1,+sh.soundVol))))}),prio:60,at:now,merged:0,test:false,low:false}) } // صوت الحماية مرة واحدة عند الدخول فقط
  if(items.length) out.push({t:"snd",items}) }catch(e){} }
function roomAlerts(R,ev,logs,now,out){ const c=roomAlertCfg(R); if(!c) return; try{ const items=[...(ev?alertsOnEvent(c,R.AL,ev,now,{totalLikes:R.D&&R.D.tot?R.D.tot.likes:0}):[]),...alertsOnLogs(c,R.AL,logs||[],now)]; if(!items.length) return; out.push({t:"alert",items});
  // القارئ الصوتي (اختياري لكل قاعدة): يمر عبر مركز البوتات — مفتاح خدمة الصوت يبقى على الخادم
  const say=items.map(it=>{ const r=c.rules.find(x=>x.id===it.ruleId); if(!r||!r.over.tts||!r.over.ttsText) return null; const text=alFill(r.over.ttsText,it.vars).slice(0,200); return text?{id:"al_tts_"+it.id,kind:"reply",bot:"alerts",text,speech:text,show:false,say:true,user:{name:it.vars.display_name||""},at:now,test:!!it.test}:null }).filter(Boolean); if(say.length) out.push({t:"bot",items:say}) }catch(e){} }
/** سياق البوتات: بيانات الغرفة الحقيقية + آخر تخطيط وحسابات من لوحة التحكم */
function botCtx(R,now){ const c=R.botCtx||{}; return {now,D:R.D,H:R.H,C:R.C,DN:R.DN,DC:c.donCfg,layout:c.layout,socials:c.socials,live:R.live||!!c.forceLive,startedAt:R.C.timers.find(t=>t.id==="stream")?.startedAt||0} }
function botOut(R,ev,now,out){ if(!R.botCfg) return; R.B=R.B||newBotState(); try{ const items=botsOnEvent(R.botCfg,R.B,ev,botCtx(R,now)); if(items.length) out.push({t:"bot",items}) }catch(e){ R.B.stats.errors++ } }
/** إعدادات البوتات وسياقها (تصل مع التخطيط) */
/** إعدادات الأغاني تُحفظ داخل إعدادات البوتات (cfg.music) — بدون تغيير قاعدة البيانات */
/** مكتبة الأغاني القابلة للتشغيل (بيانات فقط — الملفات على الخادم). لا تُحفظ داخل حالة الغرفة؛ تُحمَّل من قاعدة البيانات */
export function roomMusicLib(R){ return R.MLIB||(R.C&&R.C.music&&R.C.music.lib)||[] }
export function roomMusicSetLib(R,lib){ R.MLIB=(lib||[]).slice(0,2000).map(t=>({id:String(t.id),title:String(t.title||"").slice(0,120),artist:String(t.artist||"").slice(0,80),dur:+t.dur||0,cover:t.cover&&String(t.cover).length<2000?String(t.cover):""})); if(R.C&&R.C.music) R.C.music.lib=[] }
/** نتيجة بحث YouTube لطلب من الشات: إضافة للقائمة + رد بالاسم (أو سبب الفشل) — نفس قيود الطلب */
export function roomMusicFound(R,s,res,now){ R.C.music=R.C.music||newMusicState(); const M=R.C.music, cfg=roomMusicCfg(R), out=[], u=s.user||{}, at="@"+(u.name||u.id||"مشاهد");
 let text="", changed=false;
 if(!res||!res.ok){ const why=res&&res.message||"تعذر البحث"; musicLog(M,now,"refused",{why,by:u.name,via:s.plat,title:String(s.q).slice(0,60)}); text=`${at} ${why}`; }
 else { const t=res.track; musicLog(M,now,"found",{title:t.title,by:u.name,via:s.plat,why:res.cached?"من الكاش":""}); const r=musicAdd(M,cfg,t,u,now,{via:"chat"}); if(!r.ok){ musicLog(M,now,"refused",{why:r.reply,title:t.title,by:u.name}); text=`${at} ${r.reply}` } else { changed=true; text=musicAddedText(t,r,at) } }
 out.push({t:"clock",C:R.C,now,logs:[],mu:"found"});
 if(text&&cfg.replies!==false) out.push({t:"bot",items:[{id:"mu_f"+now+Math.random().toString(36).slice(2,6),kind:"reply",bot:"music",text,show:true,say:false,user:{name:"🎵 الأغاني"},at:now,...(cfg.chatReplies!==false&&!s.test&&s.plat&&s.plat!=="tiktok"?{chat:s.plat}:{})}]});
 return {out,changed} }
/** طلب من صفحة الطلب العامة (مشاهد) — نفس القيود والطابور */
export function roomMusicRequest(R,trackId,user,now){ R.C.music=R.C.music||newMusicState(); const cfg=roomMusicCfg(R), M=R.C.music;
 if(cfg.page===false) return {res:{ok:false,reply:"صفحة طلب الأغاني متوقفة"},out:[]};
 const t=roomMusicLib(R).find(x=>x.id===String(trackId)); if(!t){ musicLog(M,now,"refused",{why:"الأغنية غير موجودة في المكتبة",by:user&&user.name}); return {res:{ok:false,reply:"الأغنية غير موجودة في المكتبة"},out:[]} }
 const res=musicAdd(M,cfg,t,{id:String(user.id||""),name:String(user.name||"").slice(0,40),platform:"page"},now,{via:"page"});
 if(!res.ok) musicLog(M,now,"refused",{why:res.reply,title:t.title,by:user.name});
 return {res,out:[{t:"clock",C:R.C,now,logs:[],mu:"req"}]} }
export function roomMusicCfg(R){ return {...defaultMusicCfg(),...((R.botCfg&&R.botCfg.music)||{})} }
function roomMusic(R,ev,now,out){ if(ev.type!=="comment"&&ev.type!=="follow") return; R.C.music=R.C.music||newMusicState(); const cfg=roomMusicCfg(R);
 if(ev.test&&ev.type==="follow") return; const r=musicOnEvent(R.C.music,cfg,ev.test?{...ev,user:{...(ev.user||{}),test:true}}:ev,now,roomMusicLib(R)); if(!r) return;
 if(r.search){ out.push({t:"musicsearch",q:r.search.q,user:r.search.user,plat:r.search.plat,test:!!ev.test,cfg:{maxDurSec:cfg.maxDurSec||0,region:cfg.ytRegion||"SA"}}); out.push({t:"clock",C:R.C,now,logs:[],mu:"search"}); return }
 if(r.changed) out.push({t:"clock",C:R.C,now,logs:[],mu:"cmd"});
 /* الرد: على الشاشة (ودجت البوت) + في شات المنصة نفسها إن كانت تسمح بالإرسال (YouTube / Twitch / Kick). TikTok لا يوفر إرسال رسائل */
 if(r.reply&&cfg.replies!==false) out.push({t:"bot",items:[{id:"mu_"+(ev.id||now),kind:"reply",bot:"music",text:r.reply,show:true,say:false,user:{name:"🎵 الأغاني"},at:now,...(cfg.chatReplies!==false&&!ev.test&&!ev.sim&&r.platform&&r.platform!=="tiktok"?{chat:r.platform}:{})}]}) }
/** تنفيذ قواعد «عندما ← إذا ← نفّذ» — كل إجراء له نتيجة مسجّلة (نجاح/فشل + السبب) */
function roomActions(R,ev,now,out){ const rules=R.botCfg&&R.botCfg.actions; if(!rules||!rules.length) return; R.ACT=R.ACT||newActState();
 const D=R.D||{}, tot=D.tot||{}; const donSum=((R.DN&&R.DN.list)||[]).filter(d=>!d.test&&!d.refunded).reduce((a,d)=>a+(+d.amount||0),0);
 const fires=actionsOnEvent(R.ACT,rules,ev,{now,totals:{likes:tot.likes||0,giftsValue:tot.gifts||0,follows:tot.follows||0,donations:donSum}});
 for(const f of fires){ const media=[], bot=[];
  for(const a of f.actions){
   switch(a.t){
    case "sound": case "video": case "gif": case "image": case "text": case "celebrate":
     if(a.t!=="text"&&a.t!=="celebrate"&&!a.src){ a.ok=false; a.why="لا يوجد ملف/رابط"; break }
     media.push({id:"ac_"+f.rule.id+"_"+now+"_"+media.length,kind:a.t,src:a.src||"",text:a.text||"",dur:Math.max(1,Math.min(60,+a.dur||5)),vol:a.vol??80,pos:a.pos||"center",user:(f.ev.user&&f.ev.user.name)||f.ev.name||"",test:!!f.ev.test}); a.ok=true; break;
    case "alert": { if(!a.alertId){ a.ok=false; a.why="لم يُختر آيرت"; break } const vars=alVars(f.ev); out.push({t:"alert",items:[{id:"act_"+f.rule.id+"_"+now,ruleId:"act:"+f.rule.id,alertId:String(a.alertId),event:"action",vars,over:{...(a.text?{sub:String(a.text)}:{}),...(+a.dur>0?{durationSec:Math.max(1,Math.min(600,+a.dur))}:{}),...(a.vol!=null?{volume:Math.max(0,Math.min(100,+a.vol))}:{})},priority:+f.rule.priority||5,at:now,test:!!f.ev.test,...(f.rule.screen?{screen:String(f.rule.screen)}:{})}]}); a.ok=true; break }
    case "tts": bot.push({id:"act_tts_"+f.rule.id+now,kind:"reply",bot:"actions",text:a.text||"",speech:a.text||"",show:false,say:true,user:{name:"⚡"},at:now}); a.ok=true; break;
    case "reply": bot.push({id:"act_rp_"+f.rule.id+now,kind:"reply",bot:"actions",text:a.text||"",show:true,say:false,user:{name:"⚡ "+f.rule.name},at:now}); a.ok=true; break;
    case "subAdd": case "subSub": { const ms=Math.round((+a.sec||0)*1000*(f.mult||1))*(a.t==="subSub"?-1:1); const lg=subathonOp(R.C.subathon,{op:"add",ms,source:"action",reason:"⚡ "+f.rule.name},now); a.ok=!!(lg&&lg.length); if(!a.ok) a.why="السابثون غير مشغّل"; else out.push({t:"clock",C:R.C,now,logs:lg}); break }
    case "goalAdd": media.push({id:"ac_goal_"+now,kind:"goal",widgetId:a.widgetId||"",n:(+a.n||1)*(f.mult||1)}); a.ok=true; break;
    case "songAdd": { R.C.music=R.C.music||newMusicState(); const t=musicSearch(roomMusicLib(R),a.text||""); const r=musicAdd(R.C.music,roomMusicCfg(R),t,{id:"actions",name:"⚡ "+f.rule.name,owner:true},now,{force:true}); a.ok=r.ok; if(!r.ok) a.why=r.reply; else out.push({t:"clock",C:R.C,now,logs:[],mu:"act"}); break }
    case "songSkip": { R.C.music=R.C.music||newMusicState(); a.ok=!!R.C.music.current; if(a.ok){ musicNext(R.C.music,now,roomMusicCfg(R)); out.push({t:"clock",C:R.C,now,logs:[],mu:"act"}) } else a.why="لا توجد أغنية"; break }
    case "discord": case "telegram": out.push({t:"notify",channel:a.t,text:a.text||"",rule:f.rule.name,test:!!f.ev.test}); a.ok=true; a.why="أُرسل لخدمة الإشعارات"; break;
    default: a.ok=false; a.why="إجراء غير معروف";
   } }
  if(media.length) out.push({t:"act",items:media}); if(bot.length) out.push({t:"bot",items:bot});
  const bad=f.actions.filter(a=>a.ok===false); actLog(R.ACT,now,f.rule,f.ev,f.actions,!bad.length,bad.map(a=>a.t+": "+(a.why||"فشل")).join(" · ")) }
 out.push({t:"actlog",log:R.ACT.log.slice(0,30)}) }
export function roomBots(R,cfg,ctx){ R.botCfg=cfg||null; R.botCtx=ctx||{}; R.B=R.B||newBotState() }

/** V27.2 — تنفيذ اختصار على الخادم (تسلسلي داخل الغرفة: لا تعارض مع الدعم المتزامن).
   m={combo,pid,at,rep}: at بتوقيت الخادم التقديري — أمر قديم بعد انقطاع لا يُنفَّذ. */
export function roomHotkey(R,m,now){ return roomAudGate(R,roomHotkey0(R,m,now),null) }
function roomHotkey0(R,m,now){
 const cfg=hkCfg(R.botCfg&&R.botCfg.hotkeys), combo=String(m.combo||"").slice(0,40), pid=String(m.pid||"").slice(0,40);
 const res=(ok,msg,x)=>({out:[{t:"hkres",ok,msg,combo,pid,at:now,...(x||{})}],logs:[]});
 if(!cfg.enabled) return res(false,"الاختصارات معطّلة مؤقتاً");
 const at=+m.at||0; if(!at||Math.abs(now-at)>6000) return res(false,"تم تجاهل أمر قديم وصل بعد انقطاع الاتصال",{stale:1});
 R.HKP=R.HKP||[]; if(pid&&R.HKP.includes(pid)) return {out:[],logs:[]}; if(pid){ R.HKP.push(pid); if(R.HKP.length>300) R.HKP.shift() }
 const b=hkFind(cfg,combo); if(!b) return res(false,"لا يوجد اختصار مفعّل لهذا الزر");
 R.HKL=R.HKL||{}; const last=R.HKL[b.id]||0; R.HKL[b.id]=now;
 if(!b.repeat&&(m.rep||now-last<200)) return {out:[],logs:[]}; // استمرار الضغط لا يكرر الأمر إلا إذا فعّل التكرار
 const A=HK_ACT[b.act], s=R.C.subathon, op=(target,o)=>roomClockOp(R,{target,...o},now), msgOf=d=>`${combo} — ${d}`;
 const saOp=(o,okMsg)=>{ const r=op("subathon",{...o,source:"hotkey",key:combo}); const l=r.logs.find(x=>x.deltaMs||x.sa||x.shielded); r.out.push({t:"hkres",ok:!!l,msg:l?(l.shielded&&!l.deltaMs?"🛡️ الوقت محمي — لم يتم الإنقاص":okMsg(l)):"لم يتغير شيء (المؤقت غير شغّال؟)",combo,pid,at:now,act:b.act}); return r };
 switch(b.act){
  case "sa_add": case "sa_sub": { const ms=hkMs(b)*(b.act==="sa_sub"?-1:1); if(!ms) return res(false,"مدة غير صالحة");
   return saOp({op:"add",ms,override:!!b.override,reason:msgOf(hkDesc(b))},l=>`${hkDesc(b)} — ${l.shielded?"توقف عند حد الحماية":b.act==="sa_add"?"تمت إضافة الوقت بنجاح":"تم إنقاص الوقت"}`) }
  case "sa_pause": return saOp({op:"pause"},()=>"⏸ تم إيقاف المؤقت مؤقتاً");
  case "sa_resume": return saOp({op:"resume"},()=>"▶ تم استكمال المؤقت");
  case "sa_toggle": return saOp({op:s.status==="running"?"pause":"resume"},()=>s.status==="running"?"▶ تم استكمال المؤقت":"⏸ تم إيقاف المؤقت مؤقتاً");
  case "sa_undo": return saOp({op:"undo"},l=>l.sa==="undo_none"?"لا يوجد تعديل يدوي للتراجع عنه":"↩ تم التراجع عن آخر تعديل يدوي");
  case "sh_on": case "sh_off": case "sh_toggle": return saOp({op:"shield",on:b.act==="sh_toggle"?null:b.act==="sh_on"},l=>l.sa==="shield_enable"?"🛡️ تم تفعيل حماية الوقت":"تم إيقاف حماية الوقت");
  case "al_fire": { const r=op("alerts",{op:"trigtest",id:b.val}); r.out.push({t:"hkres",ok:r.out.some(x=>x.t==="alert"),msg:"تشغيل أليرت (تجربة — لا يُحتسب دعماً)",combo,pid,at:now}); return r }
  case "al_skip": case "al_stop": case "al_mute": case "al_unmute": case "al_replay": { const o=b.act.slice(3); const r=op("alerts",{op:o}); r.out.push({t:"hkres",ok:true,msg:A.label,combo,pid,at:now}); return r }
  case "snd_play": { const r=op("sounds",{op:"play",s:{src:b.val,vol:100}}); r.out.push({t:"hkres",ok:r.out.length>0,msg:r.out.length?"🔊 تشغيل الصوت":"الصوت غير متاح",combo,pid,at:now}); return r }
  case "snd_stop": { const r=op("sounds",{op:"stopall"}); r.out.push({t:"hkres",ok:true,msg:"تم إيقاف جميع الأصوات",combo,pid,at:now}); return r }
  case "tts_stop": case "tts_skip": case "tts_pause": case "tts_resume": case "tts_replay": case "tts_mute": case "tts_clear": { const T=ttsState(R); const o=b.act==="tts_mute"?(T.muted?"unmute":"mute"):b.act.slice(4); const r=op("tts",{op:o}); r.out.push({t:"hkres",ok:true,msg:A.label,combo,pid,at:now}); return r }
  case "mu_toggle": case "mu_next": case "mu_up": case "mu_down": case "mu_mute": { const M=R.C.music||{}; let o;
   if(b.act==="mu_toggle") o={op:M.paused?"resume":"pause"}; else if(b.act==="mu_next") o={op:"next"};
   else if(b.act==="mu_mute"){ if(+M.volume>0){ R.HKmv=+M.volume; o={op:"volume",v:0} } else o={op:"volume",v:R.HKmv||60} }
   else o={op:"volume",v:Math.max(0,Math.min(100,(+M.volume||0)+(b.act==="mu_up"?10:-10)))};
   const r=op("music",o); r.out.push({t:"hkres",ok:true,msg:A.label+(o.v!=null?` (${o.v}%)`:""),combo,pid,at:now}); return r }
  default: if(A&&A.cat==="ui") return {out:[{t:"hkui",act:b.act,val:b.val,combo,pid,at:now},{t:"hkres",ok:true,msg:A.label,combo,pid,at:now}],logs:[]}; // الطبقات ملك لوحة التحكم: تنفذها وتحفظ التخطيط
 }
 return res(false,"وظيفة غير معروفة") }

/* ===== V28.1 — صوت بطوط الذكي: بناء النص وفحصه وترتيب القائمة على الخادم (الصوت يُولَّد بمفتاح الخادم ويُشغَّل في رابط بث واحد) ===== */
function ttsTimeAr(ms){ const m=Math.round(Math.abs(ms)/60000), s=Math.round(Math.abs(ms)/1000); return m>=60?`${Math.round(m/6)/10} ساعة`:m>=1?(m===1?"دقيقة":m===2?"دقيقتين":m<=10?`${m} دقائق`:`${m} دقيقة`):`${s} ثانية` }
function roomShieldVoice(R,logs,now,out){ const sa=R.C&&R.C.subathon, v=sa&&sa.shield&&sa.shield.voice; if(!v||!v.on) return; { const AC=roomAudCtl(R); if(AC&&!audTtsOk(AC,"salast")) return } const hit=(logs||[]).find(l=>l.sa==="shield_on"); if(!hit) return;
 let c; try{ c=ttsCfg(R.botCfg&&R.botCfg.tts) }catch(e){ return } const text=String(v.text||"").trim().slice(0,160); if(!text) return;
 const req=ttsEnqueue(R,{src:"shv:"+sa.id+":"+hit.seq,kind:"salast",name:"",text,voice:v.g==="f"?"sa_f":"sa_m",timing:"during",prio:5},now); if(req) out.push({t:"ttsreq",it:{...req,rate:c.rate,pitch:c.pitch,vol:Math.max(0,Math.min(1,v.vol==null?.9:+v.vol)),fallback:"",duck:c.duck}}); out.push({t:"ttsq",T:ttsPub(R)}) }
function roomTts(R,ev,logs,now,out){ try{ roomShieldVoice(R,logs,now,out) }catch(e){} let c; try{ c=ttsCfg(R.botCfg&&R.botCfg.tts) }catch(e){ return } if(!c.on) return; const T=ttsState(R), AC=roomAudCtl(R), push=it=>{ if(AC&&!audTtsOk(AC,it.kind)) return; const req=ttsEnqueue(R,it,now); if(req) out.push({t:"ttsreq",it:{...req,rate:c.rate,pitch:c.pitch,vol:c.vol,fallback:c.fallback,duck:c.duck}}); out.push({t:"ttsq",T:ttsPub(R)}) };
 const ev2=(k,v,src,vx)=>{ const E=c.events[k]; if(!E||!E.on) return; T.lastK=T.lastK||{}; if(now-(T.lastK[k]||0)<4000) return; T.lastK[k]=now; const text=ttsFill(E.tpl,v,c); if(text) push({src,kind:k,name:v.name||"",text,voice:c.voice,timing:"during",...(vx||{})}) };
 try{
 if(ev&&ev.type==="donation"&&!ev.refund){ const usd=alConvert(+ev.amount||0,ev.currency||"USD","USD"); if(usd<c.min) return;
  const trusted=c.mode!=="trusted"||c.trusted.some(n=>n.toLowerCase()===String(ev.name||"").toLowerCase()), voice=ttsVoiceFor(c,usd);
  const d=ttsDonText(trusted?c:{...c,read:{...c.read,msg:false}},{name:ev.name,amount:ev.amount,currency:ev.currency,message:ev.message,anonymous:ev.anonymous},voice); if(!d.text) return;
  const al=out.find(m=>m.t==="alert"&&m.items&&m.items.some(i=>i.event==="donation")), alIt=al&&al.items.find(i=>i.event==="donation");
  if(c.timing==="noalert"&&al){ al.items=al.items.filter(i=>i.event!=="donation"); if(!al.items.length) out.splice(out.indexOf(al),1) }
  push({src:"don:"+ev.id,kind:"donation",name:ttsSafeName(ev.anonymous?"مجهول":ev.name),amount:`${Math.round((+ev.amount||0)*100)/100} ${ev.currency||""}`,msg:d.blocked?"":ttsClean(ev.message,c.maxLen).text,text:d.text,voice,prio:c.prioBig&&usd>=c.bigAt?1:0,
   st:c.mode==="approve"?"wait":"synth",reason:d.blocked?"حُجبت الرسالة: "+d.reason:(!trusted?"داعم غير موثوق — قُرئ الاسم والمبلغ فقط":d.reason),timing:c.timing==="noalert"||!alIt?"now":c.timing,delay:c.delay,alertId:alIt?alIt.id:"",test:!!ev.test}); return }
 if(ev&&ev.type==="gift"&&(ev.repeatEnd||!ev.streak)){ const val=(+ev.diamonds||+ev.value||0)*(+ev.count||1); if(val>=(c.events.gift.min||0)) ev2("gift",{name:ttsSafeName(ev.user&&ev.user.name),gift:ttsClean(ev.gift||"هدية",30).text,count:ev.count||1,value:val},"gift:"+ev.id) }
 if(ev&&ev.type==="follow") ev2("follow",{name:ttsSafeName(ev.user&&ev.user.name)},"fol:"+(ev.user&&ev.user.id||ev.id));
 if(ev&&ev.type==="subscribe") ev2("sub",{name:ttsSafeName(ev.user&&ev.user.name)},"sub:"+ev.id);
 if(ev&&ev.type==="comment"&&c.events.chat.on&&ev.user&&(ev.user.mod||ev.user.isModerator)){ const m=/^\s*(!قول|!tts)\s+(.+)/i.exec(String(ev.text||"")); if(m){ const md=ttsModerate(m[2],c); if(md.ok) ev2("chat",{name:ttsSafeName(ev.user.name),message:md.text},"chat:"+ev.id) } }
 if(ev&&ev.type==="like"&&c.events.likegoal.on){ const step=Math.max(1000,c.events.likegoal.min||100000), tot=R.D&&R.D.tot?R.D.tot.likes:0, k=Math.floor(tot/step); T.likeK=T.likeK||k; if(k>T.likeK){ T.likeK=k; ev2("likegoal",{value:(k*step).toLocaleString("en-US")},"lg:"+k+":"+(R.C.live&&R.C.live.roomId||"")) } }
 if(out.some(m=>m.t==="dgfx")){ const f=out.find(m=>m.t==="dgfx"); ev2("dongoal",{goal:String(f.title||f.goalTitle||"الدعم")},"dg:"+(f.goalId||"")+":"+(f.m||"")) }
 for(const l of logs||[]){ if(l.deltaMs&&l.source==="rule"&&!l.shielded){ ev2(l.deltaMs>0?"saadd":"sasub",{name:ttsSafeName(l.user||"داعم"),time:ttsTimeAr(l.deltaMs)},"sa:"+l.seq) } if(l.sa==="shield_on"&&!((R.C.subathon.shield||{}).voice||{}).on){ const ms=(R.C.subathon.shield||{}).ms||180000; ev2("salast",{time:ttsTimeAr(ms)},"sl:"+l.seq) } }
 }catch(e){} }
/** نسخة القائمة للوحة التحكم (بدون النص الأصلي للرسائل المحجوبة) */
export function ttsPub(R){ const T=ttsState(R); return {q:T.q.slice(-25).map(x=>({id:x.id,kind:x.kind,name:x.name,amount:x.amount,msg:x.msg,text:x.st==="blocked"?"":x.text,voice:x.voice,st:x.st,reason:x.reason,at:x.at,prio:x.prio,test:x.test})),paused:!!T.paused,muted:!!T.muted,player:!!(R.TTSP&&R.TTSP.pid&&Date.now()-R.TTSP.at<45000)} }
/** أوامر التحكم المباشر (لوحة التحكم + الاختصارات) ونتائج التوليد والتشغيل */
export function roomTtsOp(R,m,now){ const T=ttsState(R), c=ttsCfg(R.botCfg&&R.botCfg.tts), out=[], ctl=op=>out.push({t:"ttsctl",op,id:m.id||""}), done=()=>{ out.push({t:"ttsq",T:ttsPub(R)}); return {out,logs:[]} };
 const it=m.id?ttsFind(R,m.id):null;
 switch(m.op){
  case "stop": ctl("stop"); break; case "skip": ctl("skip"); break;
  case "pause": T.paused=true; ctl("pause"); break; case "resume": T.paused=false; ctl("resume"); break;
  case "mute": T.muted=true; ctl("mute"); break; case "unmute": T.muted=false; ctl("unmute"); break;
  case "clear": for(const x of T.q) if(["synth","ready","wait","queued"].includes(x.st)) x.st="skipped"; ctl("clear"); break;
  case "replay": { const L=T.last&&ttsFind(R,T.last); if(!L||!L.url) return {out:[{t:"status",text:"لا توجد رسالة سابقة للإعادة"}],logs:[]}; out.push({t:"tts",it:{id:L.id+"r"+now.toString(36),url:L.url,timing:"now",vol:c.vol,duck:c.duck,prio:1,replay:true},pid:R.TTSP&&R.TTSP.pid}); break }
  case "approve": if(it&&it.st==="wait"){ it.st="synth"; out.push({t:"ttsreq",it:{...it,rate:c.rate,pitch:c.pitch,vol:c.vol,fallback:c.fallback,duck:c.duck,timing:"now"}}) } break;
  case "reject": if(it&&["wait","ready","queued","synth"].includes(it.st)){ it.st="skipped"; ctl("skipid") } break;
  case "skipid": if(it){ it.st="skipped"; ctl("skipid") } break;
  case "play": if(it&&it.url){ out.push({t:"tts",it:{id:it.id+"p"+now.toString(36),url:it.url,timing:"now",vol:c.vol,duck:c.duck,prio:1},pid:R.TTSP&&R.TTSP.pid}) } else if(it&&(it.st==="skipped"||it.st==="failed")){ it.st="synth"; out.push({t:"ttsreq",it:{...it,rate:c.rate,pitch:c.pitch,vol:c.vol,fallback:c.fallback,duck:c.duck,timing:"now"}}) } break;
  case "test": { const v=m.vars||{}, voice=TTS_VOICE[m.voice]?m.voice:c.voice, d=ttsDonText(c,{name:v.name||"محمد",amount:+v.amount||50,currency:v.currency||"USD",message:v.message||"استمر يا أسطورة"},voice);
   return {out:[{t:"ttsreq",it:{id:"tst_"+now.toString(36),text:d.text||"تجربة الصوت",voice,rate:c.rate,pitch:c.pitch,vol:c.vol,local:true,test:true,blocked:d.blocked,reason:d.reason}}],logs:[]} }
  case "preview": { const voice=TTS_VOICE[m.voice]?m.voice:c.voice, txt=ttsClean(m.text||(TTS_VOICE[voice].voice.startsWith("en-")?"Thank you for the support, legend!":"يا سلام! محمد دعمك بخمسين دولار، ويقول لك استمر يا أسطورة."),160).text;
   return {out:[{t:"ttsreq",it:{id:"pv_"+now.toString(36),text:txt,voice,rate:c.rate,pitch:c.pitch,vol:c.vol,local:true,test:true}}],logs:[]} }
  /* نتائج الخادم والمشغّل */
  case "synthok": if(it){ it.url=m.url; it.ms=m.ms||0; if(it.st==="synth") it.st="queued" } return {out:[{t:"ttsq",T:ttsPub(R)}],logs:[]};
  case "synthfail": if(it){ it.st="failed"; it.reason=String(m.why||"تعذر توليد الصوت").slice(0,120) } return {out:[{t:"ttsq",T:ttsPub(R)}],logs:[]};
  case "claim": { const P=R.TTSP; if(!P||P.pid===m.pid||now-P.at>45000) R.TTSP={pid:String(m.pid||"").slice(0,40),at:now}; return {out:[{t:"ttslead",pid:R.TTSP.pid}],logs:[]} }
  case "pstate": { if(R.TTSP&&R.TTSP.pid===m.pid) R.TTSP.at=now; if(it&&["playing","done","blocked","error","skipped"].includes(m.st)){ it.st=m.st; if(m.st==="done"&&it.url&&!it.test) T.last=it.id; if(m.st==="blocked") it.reason="المتصفح منع تشغيل الصوت تلقائياً" } return {out:[{t:"ttsq",T:ttsPub(R)}],logs:[]} }
  default: return {out:[],logs:[]} }
 return done() }
/** أوامر لوحة التحكم للمؤقتات والسبثون */
export function roomClockOp(R,m,now){ return roomAudGate(R,roomClockOp0(R,m,now),null) }
function roomClockOp0(R,m,now){
 if(m.target==="tts") return roomTtsOp(R,m,now);
 let logs=[];
 if(m.target==="music"){ R.C.music=R.C.music||newMusicState(); if(m.op==="lib"){ roomMusicSetLib(R,m.lib); return {out:[],logs:[]} } if(!musicOp(R.C.music,m,now,roomMusicCfg(R),roomMusicLib(R))) return {out:[],logs:[]}; return {out:[{t:"clock",C:R.C,now,logs:[],mu:m.op}],logs:[]} }
 // القوائم المتناوبة: إيقاف/استئناف/تثبيت/التالي/السابق — تُحفظ في حالة الغرفة وتصل لكل الروابط فوراً
 if(m.target==="rot"){ const id=String(m.wid||"").slice(0,40); if(!/^[\w-]{2,40}$/.test(id)) return {out:[],logs:[]}; R.C.rot=R.C.rot||{}; const c=R.C.rot[id]=R.C.rot[id]||{paused:false,pin:"",seq:0};
  const op=m.op; if(op==="pause") c.paused=true; else if(op==="resume"){ c.paused=false; c.pin="" } else if(op==="pin") c.pin=String(m.item||"").slice(0,40); else if(op==="unpin") c.pin=""; else if(op==="next"||op==="prev"){ c.pin=""; c.cmd=op } else if(op==="toggle"){ c.paused=!c.paused; if(!c.paused) c.pin="" } else return {out:[],logs:[]};
  c.seq=(+c.seq||0)+1; c.at=now; const ks=Object.keys(R.C.rot); if(ks.length>60) delete R.C.rot[ks[0]];
  return {out:[{t:"clock",C:R.C,now,logs:[],rot:id}],logs:[]} }
 if(m.target==="battle"){ R.C.battle=R.C.battle||newBattle(); if(!battleOp(R.C.battle,m,now)) return {out:[],logs:[]}; return {out:[{t:"clock",C:R.C,now,logs:[],bt:1}],logs:[]} }
 if(m.target==="followers"){ R.C.followers=R.C.followers||{}; if(!followersOp(R.C.followers,m,now)) return {out:[],logs:[]}; return {out:[{t:"clock",C:R.C,now,logs:[],fc:m.platform}],logs:[]} }
 if(m.target==="chatmod"){ // إدارة الشات من اللوحة / الشات العائم
  const M=modState(R.C), a=m.a&&typeof m.a==="object"?m.a:{}, ok=s=>/^[a-z]{3,10}$/.test(String(s||""));
  if(m.op==="act"&&ok(a.platform)&&a.uid!=null){ const e=modApply(M,{act:a.act,platform:a.platform,uid:String(a.uid).slice(0,80),name:a.name,msgId:a.msgId?String(a.msgId).slice(0,120):"",sec:+a.sec||0},now); if(!e) return {out:[],logs:[]};
   const out=[{t:"clock",C:R.C,now,logs:[],cm:1}]; if(a.native) out.push({t:"modnative",a:{act:a.act,platform:a.platform,uid:String(a.uid),name:a.name,msgId:a.msgId||"",sec:+a.sec||0}}); return {out,logs:[]} }
  if(m.op==="pin"){ const msg=(R.CHAT||[]).find(x=>x.id===m.msgId)||(m.msg&&typeof m.msg==="object"?m.msg:null); if(!modPin(M,msg,Math.max(0,+m.sec||0),now)) return {out:[],logs:[]}; return {out:[{t:"clock",C:R.C,now,logs:[],cm:1}],logs:[]} }
  if(m.op==="unpin"){ M.pin=null; return {out:[{t:"clock",C:R.C,now,logs:[],cm:1}],logs:[]} }
  if(m.op==="auto"){ M.auto=modAutoCfg(m.auto); R.AM=modAutoState(); return {out:[{t:"clock",C:R.C,now,logs:[],cm:1}],logs:[]} }
  return {out:[],logs:[]} }
 if(m.target==="sounds"){ // لوحة التشغيل السريع / «تشغيل الآن» / إيقاف — من لوحة التحكم فقط
  const c=roomSoundCfg(R)||sndCfg({});
  if(m.op==="play"){ const it=sndManual(c,m.s,now,{test:!!m.test}); return {out:it?[{t:"snd",items:[it]}]:[],logs:[]} }
  if(m.op==="stop"||m.op==="stopall") return {out:[{t:"snd",stop:m.op==="stopall"?"all":"cur"}],logs:[]};
  if(m.op==="test"){ const r=c.rules.find(x=>x.id===m.ruleId); if(!r||!r.sounds.length) return {out:[],logs:[]}; const s=r.sounds[Math.floor(Math.random()*r.sounds.length)];
   return {out:[{t:"snd",items:[{id:"t"+now.toString(36),rule:r.id,ev:r.ev,s,prio:(SND_EVENTS[r.ev]||{}).prio||10,at:now,merged:0,test:true}]}],logs:[]} }
  return {out:[],logs:[]} }
 if(m.target==="alerts"){ // تحكم صندوق الآيرتات من اللوحة: تجربة قاعدة / تخطي / إيقاف / إعادة
  if(m.op==="test"){ const c=roomAlertCfg(R), r=c&&c.rules.find(x=>x.id===m.ruleId); if(!r) return {out:[],logs:[]}; const cu=m.vars&&typeof m.vars==="object"?Object.fromEntries(Object.entries(m.vars).filter(([k,v])=>typeof v==="string"&&v.length<300).slice(0,20)):{}; const v=Object.assign({username:"test_user",display_name:"مشاهد تجريبي",platform:"TikTok",likes:"100",total_likes:"1000",gift_name:"وردة",gift_count:"1",diamonds:"1",amount:"5",currency:"USD",message:"رسالة تجريبية",time_added:"0:30",time_removed:"0:30",goal:"1000",progress:"100%"},r.level?{level:r.level}:{},cu); /* بيانات تجربة مخصصة من اللوحة */ return {out:[{t:"alert",items:[{id:"test:"+now+":"+r.id,ruleId:r.id,alertId:r.alertId,event:r.event,vars:v,priority:r.priority,at:now,test:true}]}],logs:[]} }
  if(m.op==="testdon"){ // تجربة دعم: تمر بنفس منطق الشرائح لكنها لا تُسجَّل في الدونيشن ولا الإحصائيات
   const c=roomAlertCfg(R); if(!c) return {out:[],logs:[]}; const amt=Math.max(0,+m.amount||0); if(!(amt>0)) return {out:[],logs:[]};
   const ev={type:"donation",id:"testdon:"+now,test:true,provider:"test",amount:amt,currency:String(m.currency||c.don.base).toUpperCase().slice(0,3),name:String(m.name||"داعم تجريبي").slice(0,40),message:String(m.message||"").slice(0,200),avatar:String(m.avatar||"").slice(0,400)};
   const items=alertsOnEvent(c,{...alNewState()},ev,now); return {out:items.length?[{t:"alert",items}]:[{t:"status",text:"لا توجد شريحة تنطبق على "+amt+" "+ev.currency}],logs:[]} }
  if(m.op==="libtest"){ /* تجربة مستوى من مكتبة الأقسام: لا تمر على الدونيشن ولا الإحصائيات ولا عدادات التكبيس */
   const c=roomAlertCfg(R); if(!c) return {out:[],logs:[]}; R.ALT=R.ALT||{}; const tv=m.vars&&typeof m.vars==="object"?m.vars:{}; const items=alLibTest(c,R.ALT,String(m.sec||""),String(m.key||""),now,tv);
   return {out:items.length?[{t:"alert",items}]:[{t:"status",text:"لا يوجد مقطع مفعّل في هذا المستوى"}],logs:[]} }
  if(m.op==="trigtest"){ const c=roomAlertCfg(R); if(!c||!c.lib) return {out:[{t:"status",text:"لا توجد قواعد أليرتات بعد"}],logs:[]}; const tv=m.vars&&typeof m.vars==="object"?m.vars:{}; const items=alTrigTest(c.lib,String(m.id||""),now,tv); return {out:items.length?[{t:"alert",items}]:[{t:"status",text:"القاعدة غير مفعّلة أو بدون أليرت"}],logs:[]} }
  if(m.op==="trigsim"){ const c=roomAlertCfg(R); if(!c||!c.lib) return {out:[],logs:[]}; const e=m.ev&&typeof m.ev==="object"?m.ev:{}, T=["gift","donation","like","follow","subscribe","comment","share"]; if(!T.includes(e.type)) return {out:[],logs:[]};
   const ev={type:e.type,user:{id:"test_user",name:String(e.name||"تجربة — داعم").slice(0,40)},gift:String(e.gift||"").slice(0,60),giftId:e.giftId!=null?String(e.giftId).slice(0,20):null,diamonds:Math.max(0,+e.diamonds||0),count:Math.max(1,Math.min(100000,+e.count||1)),value:Math.max(0,+e.value||0),streakTotal:Math.max(1,+e.count||1),amount:Math.max(0,+e.amount||0),currency:String(e.currency||"USD").slice(0,3).toUpperCase(),message:String(e.message||"").slice(0,200),name:String(e.name||"تجربة — داعم").slice(0,40),text:String(e.text||"").slice(0,200),total:+e.total||0,verified:true,provider:"test"};
   if(e.type==="gift"&&!ev.value) ev.value=ev.diamonds*ev.count; const items=alTrigSim(c.lib,ev,now,c.don&&c.don.rates,{}); return {out:items.length?[{t:"alert",items}]:[{t:"status",text:"لا توجد قاعدة تنطبق على هذا الحدث"}],logs:[]} } // حالة منفصلة: لا تُحتسب كدعم ولا تكبيس ولا سبثون
  if(m.op==="fire"){ const c=roomAlertCfg(R), items=c?alertsManual(c,R.AL,m.ruleId,now):[]; return {out:items.length?[{t:"alert",items}]:[],logs:[]} }
  if(["skip","stop","replay","pause","resume","clear","mute","unmute"].includes(m.op)) return {out:[{t:"alertctl",op:m.op}],logs:[]}; return {out:[],logs:[]} }
 if(m.target==="subathon"){ if(m.op==="restorecap") m={...m,logs:R.logs||[]}; logs=subathonOp(R.C.subathon,m,now); keep(R,logs); const out=[{t:"clock",C:R.C,now,logs}]; roomAlerts(R,null,logs,now,out); roomSounds(R,null,logs,now,out); return {out,logs} }
 else if(m.target==="timers"){ // إضافة/حذف/ترتيب مؤقتات
  if(m.op==="create"){ if(R.C.timers.length<30) R.C.timers.push(newTimer(m.kind||"countdown",m.config||{})) }
  else if(m.op==="delete"){ if(m.id!=="stream") R.C.timers=R.C.timers.filter(t=>t.id!==m.id) }
 } else { const t=R.C.timers.find(x=>x.id===m.target); if(!t) return {out:[],logs:[]}; timerOp(t,m,now) }
 keep(R,logs); return {out:[{t:"clock",C:R.C,now,logs}],logs};
}
/** نبضة كل ثانية من الخادم */
export function roomTick(R,now){ return roomAudGate(R,roomTick0(R,now),null) }
function roomTick0(R,now){
 const logs=subathonTick(R.C.subathon,now); keep(R,logs); let changed=logs.length>0;
 const rep=sessionTick(R,now); if(rep) changed=true;
 const bo=[]; if(R.botCfg){ R.B=R.B||newBotState(); try{ const items=botsTick(R.botCfg,R.B,botCtx(R,now)); if(items.length) bo.push({t:"bot",items}) }catch(e){ R.B.stats.errors++ } }
 for(const t of R.C.timers) if(timerTick(t,now)) changed=true;
 if(R.C.battle&&battleTick(R.C.battle,now)) changed=true; if(R.btDirty){ R.btDirty=false; changed=true }
 if(rep) bo.push({t:"report",report:rep});
 if(logs.length){ const so=[]; roomSounds(R,null,logs,now,so); roomTts(R,null,logs,now,so); bo.push(...so) }
 return changed?{out:[{t:"clock",C:R.C,now,logs},...bo],logs}:{out:bo,logs:[]};
}
/** حالة الاتصال بالبث: إيقاف/استكمال السبثون تلقائياً حسب الإعداد، وتشغيل مؤقت مدة البث */
export function roomLive(R,live,now){
 const s=R.C.subathon, logs=[], was=!!R.live; R.live=live; sessionOnLive(R,live,now);
 if(!live&&s.pauseOnDisconnect&&s.status==="running") logs.push(...subathonOp(s,{op:"pause",auto:true},now));
 if(live&&s.autoPaused&&s.status==="paused") logs.push(...subathonOp(s,{op:"resume",auto:true},now));
 for(const t of R.C.timers) if(t.autoLive){ if(live&&t.status!=="running") timerOp(t,{op:t.status==="paused"?"resume":"start"},now); if(!live&&t.status==="running") timerOp(t,{op:"pause"},now) }
 keep(R,logs); const out=[{t:"clock",C:R.C,now,logs}];
 const gap=!R.liveOffAt||now-R.liveOffAt>5*60e3; if(!live&&was) R.liveOffAt=now;
 if(!live&&was){ const c=roomAlertCfg(R); if(c){ const items=alertsOnEnd(c,R.AL,now); if(items.length) out.push({t:"alert",items}) } }
 if(live&&!was&&gap){ const c=roomAlertCfg(R); if(c){ const items=alertsOnLive(c,R.AL,true,now); if(items.length) out.push({t:"alert",items}) } } // بداية جلسة جديدة فقط (لا عند إعادة اتصال قصيرة خلال 5 دقائق)
 return {out,logs};
}
export function roomSnapshot(R,now){ if(R.C&&R.C.subathon) migrateRules(R.C.subathon); return {t:"snapshot",CH:(R.CHAT||[]).slice(-60),BS:R.B?{stats:R.B.stats,log:R.B.log.slice(0,60)}:null,D:R.D,H:R.H,C:R.C,DN:R.DN,logs:R.logs||[],now} }

/** القارئ الصوتي لتنبيه المتابعة: مرة واحدة لكل حدث (من الغرفة، لا من كل نافذة مفتوحة) */
function faRoomTTS(R,ev,now,out){ const c=R.botCfg&&R.botCfg.falert; if(!c||!c.tts||ev.type!=="follow") return; const nm=String((ev.user&&(ev.user.name||ev.user.nick))||"").slice(0,40); if(!nm) return;
 const text=String(c.text||"يا هلا والله بـ {username}، نورتنا يا أسطورة!").replace(/\{(username|display_name)\}/g,nm).slice(0,200);
 out.push({t:"bot",items:[{id:"fa_tts_"+ev.id,kind:"reply",bot:"falert",text,speech:text,show:false,say:true,user:{name:nm},at:now,test:!!ev.test}]}) }

/* ====== جلسات البث: تصفير بيانات الجلسة فقط ====== */
/** يصفّر بيانات البث (التكبيس دائماً + النطاقات المختارة) ويرجع رسائل التحديث لكل الطبقات — الإعدادات والتصاميم والأهداف المحددة ووقت السبثون لا تُلمس */
export function roomSessionReset(R,now,scopes){ const L=liveState(R.C), sc=scopes||L.scopes||{}, out=[];
 if(R.SND) sndSessionReset(R.SND); // مراحل التكبيس والأهداف الصوتية تبدأ من جديد مع البث الجديد
 const list=["likes","interact",...["gifts","comments","follows"].filter(k=>sc[k])];
 for(const s of list){ const r=roomEvent(R,{type:"reset",scope:s,id:`sr:${L.sid||"m"}:${s}:${now}`,t:now},now); out.push(...r.out) }
 if(R.C.latest){ delete R.C.latest.like; if(sc.gifts) delete R.C.latest.gift; if(sc.follows) delete R.C.latest.follow; if(sc.comments) delete R.C.latest.comment } // آخر شخص كبس
 if(R.C.battle&&+R.C.battle.likePts>0) battleOp(R.C.battle,{op:"reset"},now); // تحدي التكبيس: الإعدادات تبقى والنقاط تُصفّر
 const s=R.C.subathon; if(s&&s.rstate&&s.rstate.acc){ for(const r of (s.rules&&s.rules.list)||[]) if(r.kind==="likes") delete s.rstate.acc[r.id]; s.likeAcc=0 } // بقايا تكبيس البث السابق لا تُحتسب في السبثون — الوقت المتبقي لا يُلمس
 if(R.ACT&&R.botCfg&&Array.isArray(R.botCfg.actions)) for(const a of R.botCfg.actions){ const tr=a.trigger||{}; if(tr.type==="likes"&&R.ACT.acc) delete R.ACT.acc[a.id]; if(tr.type==="goal"&&tr.metric==="likes"&&R.ACT.goalsHit) delete R.ACT.goalsHit[a.id] } // مراحل أهداف التكبيس تبدأ من جديد
 if(R.AL&&typeof R.AL==="object"){ if("tl" in R.AL) R.AL.tl=0; if(R.AL.ul) R.AL.ul={} } // تنبيهات مراحل اللايك: عدّاد جديد (لا تعاد تنبيهات المراحل القديمة)
 R.D.startedAt=now; R.btDirty=false;
 out.push({t:"clock",C:R.C,now,logs:[]});
 return out }
/** بدء جلسة جديدة (تلقائي عند بث جديد أو يدوي): يغلق السابقة ويحفظ إحصائياتها، ثم يصفّر */
export function roomSessionStart(R,now,o={}){ const L=liveState(R.C);
 if(!L.sid&&L.keep!==false&&R.D&&R.D.tot&&(R.D.tot.likes||0)>0){ L.sid="pre"+now.toString(36); L.roomId=null; L.startedAt=R.D.startedAt||now; L.endedAt=null } // بيانات قبل نظام الجلسات: تُحفظ كجلسة سابقة بدل أن تضيع
 sessClose(L,R.D,now,o.why||"new"); sessOpen(L,{roomId:o.roomId??null,now,source:o.source||"manual",startAt:o.startAt});
 const out=o.reset===false?[]:roomSessionReset(R,now);
 if(o.reset!==false){ const sc=L.scopes||{}; resetLog(L,R,now,[...RESET15_PRESETS.likes,"alerts","stats",...(sc.gifts?["gifters","lastGifter","giftsCount","giftGoals"]:[]),...(sc.follows?["lastFollower","followsCount"]:[]),...(sc.comments?["comments"]:[])],o.why||"new",o.source==="manual"?"manual":"auto",null) }
 statsState(R.C); out.push({t:"stats",ST:R.C.stats}); // إحصائيات جلسة جديدة تبدأ من الصفر
 out.push({t:"session",S:sessPublic(L),started:true,reset:o.reset!==false});
 return {out,logs:[],session:true} }
/** اتصال بـ TikTok نجح ومعه roomId: نفس البث = استمرار، بث جديد = جلسة جديدة (مع التصفير إن كان مفعّلاً) */
export function roomSessionConnect(R,roomId,now,o={}){ const it=o.intent; if(!it||!it.mode) return roomSessionConnect0(R,roomId,now,o);
 const L=liveState(R.C), d=sessDecide(L,roomId,now);
 // «اتصال واستكمال العدادات»: حتى لو كان بثاً جديداً — تُفتح جلسة جديدة (لمدة البث والسجل) بدون تصفير
 if(it.mode==="keep"){ if(d.act==="new"||d.act==="first"){ const r=roomSessionStart(R,now,{roomId:d.id,source:"tiktok",why:d.act==="first"?"first":"new_stream",reset:false,startAt:okStart(o.startAt,now)}); resetLog(L,R,now,[],"reconnect_keep","manual",null); return {...r,act:d.act} } const r=roomSessionConnect0(R,roomId,now,o); resetLog(L,R,now,[],"reconnect_keep","manual",null); r.out.push({t:"session",S:sessPublic(L)}); return r }
 const r=roomSessionConnect0(R,roomId,now,o), did=r.out.some(m=>m.t==="session"&&m.started&&m.reset!==false);
 const keys=it.mode==="custom"?it.keys:RESET15_PRESETS.full;
 if(did&&it.mode!=="custom") return r;
 const x=roomCounterReset(R,now,keys,{why:"reconnect",mode:"manual"}); return {out:[...r.out,...x.out],logs:[],act:r.act,reset15:true} }
function roomSessionConnect0(R,roomId,now,o={}){ const L=liveState(R.C), d=sessDecide(L,roomId,now), st=okStart(o.startAt,now);
 if(d.act==="same"){ let ch=false; if(d.id&&!L.roomId){ L.roomId=d.id; ch=true } if(st&&!L.streamStart&&(!L.roomId||!d.id||String(L.roomId)===d.id)){ L.streamStart=st; ch=true } // وقت البدء الحقيقي يصل لاحقاً (مثلاً بعد إعادة تشغيل الخادم)
  return ch?{out:[{t:"session",S:sessPublic(L)}],logs:[],act:"same"}:{out:[],logs:[],act:"same"} }
 if(d.act==="resume"){ L.endedAt=null; L.endWhy=""; L.history=L.history.filter(h=>h.sid!==L.sid); if(L.durAdded){ L.durAcc=Math.max(0,(+L.durAcc||0)-L.durAdded); L.durAdded=0 } if(st&&!L.streamStart) L.streamStart=st; return {out:[{t:"session",S:sessPublic(L)}],logs:[],act:"resume"} }
 if(d.act==="first"){ // أول جلسة: إن كانت لدينا بيانات من قبل نظام الجلسات فهي من بث سابق غير معروف — تُصفّر فقط إن كان التصفير التلقائي مفعّلاً
  const had=(R.D&&R.D.tot&&(R.D.tot.likes||0))>0; const r=roomSessionStart(R,now,{roomId:d.id,source:"tiktok",why:"first",reset:L.auto!==false&&had,startAt:st}); return {...r,act:"first"} }
 const r=roomSessionStart(R,now,{roomId:d.id,source:"tiktok",why:"new_stream",reset:L.auto!==false,startAt:st}); return {...r,act:"new"} }
/** انتهاء البث (حدث STREAM_END من TikTok): يُغلق ويحفظ الإحصائيات بدون تصفير — الأرقام تبقى ظاهرة حتى يبدأ بث جديد */
export function roomSessionEnd(R,now,why){ const L=liveState(R.C); if(!sessClose(L,R.D,now,why||"stream_end")) return {out:[],logs:[]}; return {out:[{t:"session",S:sessPublic(L),ended:true}],logs:[]} }
/** أوامر من لوحة التحكم: إعدادات / تصفير يدوي / جلسة جديدة */
export function roomSessionOp(R,m,now){ const L=liveState(R.C);
 if(m.op==="config"){ const c=m.config||{}; if(c.policy&&RESET15_POLICIES.some(p=>p[0]===c.policy)){ L.policy=c.policy; L.auto=!["keep","manual"].includes(c.policy) } if(Array.isArray(c.ckeys)) L.ckeys=c.ckeys.filter(k=>RESET15_IDS.has(k)); if(Array.isArray(c.rkeys)) L.rkeys=c.rkeys.filter(k=>RESET15_IDS.has(k)); if(c.auto!==undefined&&!c.policy) L.auto=!!c.auto; if(c.keep!==undefined) L.keep=!!c.keep; if(c.scopes&&typeof c.scopes==="object") for(const k of ["gifts","comments","follows"]) if(k in c.scopes) L.scopes[k]=!!c.scopes[k]; return {out:[{t:"session",S:sessPublic(L)}],logs:[]} }
 if(m.op==="reset"){ const keys=typeof m.keys==="string"?RESET15_PRESETS[m.keys]:m.keys; return roomCounterReset(R,now,keys,{why:String(m.why||"manual").slice(0,30),mode:m.mode==="auto"?"auto":"manual"}) }
 if(m.op==="resetNow"){ const out=roomSessionReset(R,now); out.push({t:"session",S:sessPublic(L),reset:true}); return {out,logs:[]} }
 if(m.op==="newSession") return roomSessionStart(R,now,{roomId:null,source:"manual",why:"manual"});
 if(m.op==="clearHistory"){ L.history=[]; return {out:[{t:"session",S:sessPublic(L)}],logs:[]} }
 // مدة البث: استمرار بين البثوث، بدء/إيقاف يدوي، العودة للتلقائي، تصفير المتراكم
 const pub=()=>({out:[{t:"session",S:sessPublic(L)}],logs:[]});
 if(m.op==="durCarry"){ L.durCarry=!!m.on; if(!L.durCarry){ L.durAcc=0; L.durAdded=0 } return pub() }
 if(m.op==="durStart"){ L.durMan={sid:L.sid||null,at:now,stop:null}; return pub() }
 if(m.op==="durStartAt"){ const at=Math.round(+m.at); if(!(at>0)||at>now+60e3||at<now-400*86400e3) return {out:[],logs:[]}; L.durMan={sid:null,at:Math.min(at,now),stop:null}; return pub() }
 if(m.op==="durAddPrev"){ const ms=Math.round(+m.ms); if(!isFinite(ms)||Math.abs(ms)>3650*86400e3) return {out:[],logs:[]}; L.durPrev=Math.max(0,(+L.durPrev||0)+ms); return pub() }
 if(m.op==="durReset"){ L.durMan={sid:null,at:now,stop:null}; L.durAcc=0; L.durAdded=0; L.durPrev=0; return pub() }
 if(m.op==="durStop"){ const st=(L.durMan&&L.durMan.at&&(L.durMan.sid==null||L.durMan.sid===L.sid))?L.durMan.at:(L.sid?(L.streamStart||L.startedAt):null); if(!st) return {out:[],logs:[]}; L.durMan={sid:L.sid||null,at:st,stop:now}; return pub() }
 if(m.op==="durAuto"){ L.durMan=null; return pub() }
 if(m.op==="durAccReset"){ L.durAcc=0; L.durAdded=0; return pub() }
 return {out:[],logs:[]} }
/** أرقام المشاهدين من منصة (TikTok roomUser / YouTube / Twitch / Kick) → رسالة stats لكل الواجهات */
export function roomStats(R,platform,data,now){ const ch=data&&data.offline?statsOffline(R.C,platform):statsViewers(R.C,platform,data||{},now); return ch?{out:[{t:"stats",ST:R.C.stats}],logs:[]}:{out:[],logs:[]} }

/* ====== V15 — Smart Connection & Reset: دورات احتساب مستقلة ======
   تجديد العدادات = دورة احتساب جديدة للجلسة الحالية. تُصفّر قيم العرض المختارة فقط على الخادم (مصدر الحقيقة) ثم تصل لقطة كاملة لكل
   الروابط. لا يُلمس: وقت السبثون، مدة البث، الدونيشن المالي وسجله، سجل الهدايا (H)، منع التكرار (seen)، سلاسل الهدايا، الإعدادات والقوانين.
   أحداث الدورة السابقة لا تُعاد ولا تُحتسب مرتين: لا إعادة تشغيل لأي حدث، ومعرّفات الأحداث المعالجة تبقى. */
export const RESET15_KEYS=[["likesTotal","إجمالي التكبيس"],["likers","قائمة أعلى المكبسين"],["lastLiker","آخر مكبس"],["likeStages","مراحل التكبيس"],["likeGoals","أهداف التكبيس"],["gifters","أعلى الداعمين"],["lastGifter","آخر داعم"],["lastFollower","آخر متابع"],["followsCount","عداد المتابعين الجدد أثناء البث"],["giftsCount","عداد الهدايا خلال الجلسة"],["alerts","عدادات تشغيل التنبيهات"],["alertTaps","مراحل تكبيس الأليرتات"],["donGoal","هدف الدونيشن (بدون مسح سجلات الدعم)"],["alertCoins","مراحل دعم الكوينز في الأليرتات"],["giftGoals","مراحل وأهداف الدعم"],["stats","إحصائيات الجلسة الحالية"],["comments","التعليقات وأكثر المعلقين"]];
export const RESET15_IDS=new Set(RESET15_KEYS.map(k=>k[0]));
export const RESET15_PRESETS={likes:["likesTotal","likers","lastLiker","likeStages","likeGoals"],full:RESET15_KEYS.map(k=>k[0])};
export const RESET15_POLICIES=[["ask","اسألني عند كل اتصال (مع التجديد عند بث جديد فعلياً)"],["new_stream","عند بدء بث جديد فعلياً فقط"],["reconnect","عند الفصل والاتصال يدوياً"],["keep","الاحتفاظ بالعدادات دائماً (تراكمي)"],["manual","التجديد اليدوي فقط"]];
const RESET15_LOG_CAP=30;
function resetLog(L,R,now,keys,why,mode,prev){ L.resets=Array.isArray(L.resets)?L.resets:[]; const e={at:now,keys:[...new Set(keys)],why,mode,sid:L.sid||null,live:!!R.live,...(prev?{prev}:{})};
 if(keys.length){ L.cycle={id:"c"+now.toString(36)+Math.random().toString(36).slice(2,5),at:now,why,mode}; L.tkBase=+L.tkLikes||0 }
 L.resets.unshift(e); if(L.resets.length>RESET15_LOG_CAP) L.resets.length=RESET15_LOG_CAP; return e }
/** تجديد عدادات مختارة أثناء البث — بدون فصل ولا إيقاف */
export function roomCounterReset(R,now,keys,o={}){ const L=liveState(R.C), D=R.D, C=R.C, K=new Set((Array.isArray(keys)?keys:[]).filter(k=>RESET15_IDS.has(k)));
 if(!K.size) return {out:[],logs:[],none:true};
 const prev={...sessStats(D),giftCount:(D.tot&&D.tot.giftCount)||0,gifters:Object.keys(D.gifts||{}).length,from:(L.cycle&&L.cycle.at)||L.startedAt||null};
 D.tot=D.tot||{}; C.latest=C.latest||{};
 if(K.has("likesTotal")) D.tot.likes=0;
 if(K.has("likers")) D.likes={};
 if(K.has("likers")&&K.has("gifters")&&(K.has("comments")||K.has("likesTotal"))) D.interact={};
 if(K.has("lastLiker")) delete C.latest.like;
 if(K.has("likeStages")){ if(R.SND) sndSessionReset(R.SND); if(R.AL&&typeof R.AL==="object"){ R.AL.tl=0; R.AL.ul={}; if(R.AL.taps) R.AL.taps={} }
  const s=C.subathon; if(s&&s.rstate&&s.rstate.acc){ for(const r of (s.rules&&s.rules.list)||[]) if(r.kind==="likes") delete s.rstate.acc[r.id]; s.likeAcc=0 } // بقايا التكبيس فقط — الوقت لا يُلمس
  if(R.ACT&&R.botCfg&&Array.isArray(R.botCfg.actions)) for(const a of R.botCfg.actions){ const tr=a.trigger||{}; if(tr.type==="likes"&&R.ACT.acc) delete R.ACT.acc[a.id] } }
 if(K.has("likeGoals")){ if(R.SND&&R.SND.goals) R.SND.goals={}; if(C.battle&&+C.battle.likePts>0) battleOp(C.battle,{op:"reset"},now);
  if(R.ACT&&R.botCfg&&Array.isArray(R.botCfg.actions)) for(const a of R.botCfg.actions){ const tr=a.trigger||{}; if(tr.type==="goal"&&tr.metric==="likes"&&R.ACT.goalsHit) delete R.ACT.goalsHit[a.id] } }
 if(K.has("gifters")){ D.gifts={}; D.giftBy={} }
 if(K.has("lastGifter")){ delete C.latest.gift; D.recentGifts=[] }
 if(K.has("lastFollower")){ delete C.latest.follow; D.recentFollows=[] }
 if(K.has("followsCount")){ D.tot.follows=0; const f=C.followers&&C.followers.tiktok; if(f) f.session=0 } // الرقم الكلي للمتابعين لا يُلمس — فقط عداد هذا البث
 if(K.has("giftsCount")){ D.tot.gifts=0; D.tot.giftCount=0 }
 if(K.has("donGoal")&&R.DN&&typeof R.DN==="object"){ R.DN.gEpoch=now; R.DGM={} } // V24: تجديد هدف الدونيشن فقط — سجلات الدعم المالية لا تُلمس
 if(K.has("alerts")&&R.AL&&typeof R.AL==="object"){ const k=R.AL; R.AL={...alNewState(),last:k.last||{},...(k.libIds?{libIds:k.libIds}:{}),...(k.seq?{seq:k.seq}:{}),...(k.tu?{tu:k.tu}:{}),...(k.fol?{fol:k.fol}:{}),...(k.lgs?{lgs:k.lgs}:{})} }
 if(!K.has("alerts")&&R.AL&&typeof R.AL==="object"){ const A=R.AL, tf=A.tf||{}; if(K.has("alertTaps")){ delete A.taps; delete A.tl; delete A.tlk; for(const x of Object.keys(tf)) if(/^l:/.test(x)) delete tf[x] } if(K.has("alertCoins")){ A.tc={}; A.cb={}; for(const x of Object.keys(tf)) if(/^c:.*:(y|cb[^:]*)$/.test(x)) delete tf[x] } } // V21: تجديد جزئي — القواعد والملفات لا تُلمس // ملفات وإعدادات الآيرتات لا تُلمس — عدادات التشغيل فقط
 if(K.has("giftGoals")){ D.giftTot={}; if(R.ACT&&R.botCfg&&Array.isArray(R.botCfg.actions)) for(const a of R.botCfg.actions){ const tr=a.trigger||{}; if(tr.type==="goal"&&tr.metric!=="likes"&&R.ACT.goalsHit) delete R.ACT.goalsHit[a.id] } }
 if(K.has("comments")){ D.comments={}; D.tot.comments=0; D.feed=[] }
 const out=[];
 if(K.has("stats")&&C.stats){ C.stats.sid="__reset"; statsState(C); out.push({t:"stats",ST:C.stats}) }
 D.startedAt=K.has("likesTotal")?now:D.startedAt; R.btDirty=false;
 const e=resetLog(L,R,now,[...K],o.why||"manual",o.mode==="auto"?"auto":"manual",prev);
 out.unshift(roomSnapshot(R,now)); // كل الروابط (OBS / TikTok LIVE Studio / الرابط الموحد / اللوحة) تستلم الحالة الجديدة فوراً بدون إعادة تحميل
 out.push({t:"session",S:sessPublic(L),reset15:{at:now,keys:e.keys,why:e.why,mode:e.mode}});
 return {out,logs:[],reset15:true} }
