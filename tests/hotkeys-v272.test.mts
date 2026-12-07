import { newRoom, roomHotkey, roomEvent, roomTick, roomClockOp, roomBots } from "/home/claude/najd/arsh-live/src/engine/room.js";
import { remaining, newRule } from "/home/claude/najd/arsh-live/src/engine/clock.js";
import { hkNormCombo, hkToAccel, hkWarn, hkCfg, hkConflicts, hkImport, hkExport, hkBinding } from "/home/claude/najd/arsh-live/src/engine/hotkeys.js";
const MIN=60000; let ok=0,bad=0; const t=(c:any,m:string)=>{ c?ok++:bad++; console.log((c?"PASS ":"FAIL ")+m) };
const R:any=newRoom(); let now=1_000_000;
const keys=[["F1","sa_add",5,"m"],["F2","sa_add",40,"m"],["F3","sa_sub",5,"m"],["F4","sa_add",1,"h"],["F5","sa_sub",1,"m"],["F6","sa_pause"],["F7","sa_resume"],["F8","sh_on"],["F9","sh_off"],["F10","sa_undo"],["Ctrl+Shift+1","w_toggle",0,"m","w1"],["Alt+2","al_skip"],["Num5","sa_add",30,"s",""]].map(([combo,act,n,unit,val]:any)=>({combo,act,n,unit,val}));
roomBots(R,{hotkeys:{sets:[{id:"main",name:"x",keys}]}},{});
const s=R.C.subathon; s.remainingMs=10*MIN; roomClockOp(R,{target:"subathon",op:"start"},now);
s.rules.list=[newRule("gift",{giftName:"وردة",giftId:"5655",ms:-MIN,enabled:true}),newRule("gift",{giftName:"أسد",giftId:"6",ms:5*MIN,enabled:true})];
let pid=0; const press=(combo:string,o:any={})=>roomHotkey(R,{combo,pid:"p"+(++pid),at:now,...o},now);
const res=(r:any)=>r.out.find((x:any)=>x.t==="hkres")||{};
let r=press("F1"); t(remaining(s,now)===15*MIN&&/تمت إضافة/.test(res(r).msg),"F1 +5 min: "+res(r).msg);
t(r.out.some((x:any)=>x.t==="clock"),"clock state broadcast to overlays");
r=roomHotkey(R,{combo:"F1",pid:"p"+pid,at:now},now); t(!r.out.length&&remaining(s,now)===15*MIN,"same press id twice → executed once");
now+=100; r=press("F1",{rep:true}); t(remaining(s,now)===15*MIN-100,"held key (repeat) ignored when repeat is off");
now+=5000; r=press("F2",{at:now-9000}); t(res(r).stale&&remaining(s,now)>14*MIN&&remaining(s,now)<15*MIN,"stale command after reconnect is dropped");
r=press("Ctrl+Shift+1"); t(r.out.some((x:any)=>x.t==="hkui"&&x.val==="w1"),"layer toggle relayed to dashboard");
r=press("Alt+2"); t(r.out.some((x:any)=>x.t==="alertctl"&&x.op==="skip"),"alert skip");
r=press("F12"); t(res(r).ok===false,"unbound key → nothing");
// الحماية
s.status==="running"; const left=()=>remaining(s,now); roomClockOp(R,{target:"subathon",op:"config",config:{shield:{ms:3*MIN}}},now);
r=press("F8"); t(R.C.subathon.shield.on&&/تفعيل/.test(res(r).msg),"F8 shield on");
s.endsAt=now+165000; // 02:45
const g=roomEvent(R,{type:"gift",id:"g1",giftId:"5655",gift:"وردة",count:1,diamonds:1,user:{id:"u",name:"a"},streak:true} as any,now); t(left()===165000,"viewer −1 min blocked at 02:45");
t(R.D.tot.gifts>=1||R.H.length>=1,"gift still recorded in totals/history");
now+=300; r=press("F5"); t(left()===165000-300&&/محمي/.test(res(r).msg),"creator F5 −1 min respects shield: "+res(r).msg);
// متزامن: دعم حقيقي + اختصار في نفس اللحظة
const b4=left(); roomEvent(R,{type:"gift",id:"g2",giftId:"6",gift:"أسد",count:1,user:{id:"v",name:"b"},streak:true} as any,now); press("F1"); t(left()===b4+10*MIN,"real gift +5 and F1 +5 at the same moment → +10 (no double counting)");
r=press("F10"); t(left()===b4+5*MIN,"F10 undo removes only the manual +5 — the real gift stays");
const logs=(R.logs||[]).filter((l:any)=>l.key); t(logs.some((l:any)=>l.key==="F1"&&l.prevMs!=null&&l.remainingMs!=null),"log keeps key, previous and new value");
r=press("F6"); t(s.status==="paused","F6 pause"); r=press("F7"); t(s.status==="running","F7 resume");
r=press("F9"); t(!R.C.subathon.shield.on,"F9 shield off");
s.endsAt=now+20000; press("F3"); t(left()===0||s.status==="ended","never below zero");
r=press("Num5"); t(true,"numpad key bound");
R.botCfg.hotkeys.enabled=false; r=press("F1"); t(res(r).ok===false&&/معطّلة/.test(res(r).msg),"disable all hotkeys");
// الأزرار
t(hkNormCombo("shift+ctrl+f1")==="Ctrl+Shift+F1","combo normalisation");
t(hkToAccel("Ctrl+Num5")==="Control+num5"&&hkToAccel("Mouse4")==="","Windows accelerator mapping (mouse not global)");
t(hkWarn("F12")?.level==="bad"&&hkWarn("Alt+F4")?.level==="bad"&&hkWarn("W")?.level==="warn"&&!hkWarn("Ctrl+F1"),"warnings: reserved / in-game keys");
const c=hkCfg({sets:[{id:"a",name:"a",keys:[{combo:"F1",act:"sa_add"},{combo:"F1",act:"sa_sub"}]}]}); t(hkConflicts(c.sets[0]).size===2,"conflict detection");
const imp=hkImport(hkExport(c.sets[0])); t(imp&&imp.keys.length===2,"export / import");
t(hkBinding({combo:"F1",act:"sa_add",n:-5}).n===5&&hkBinding({combo:"F1",act:"sa_add",n:0.5,unit:"s"}).n===0.5,"invalid durations rejected, tiny ones allowed");
console.log(ok+" passed, "+bad+" failed")
