// V29.2 UNLIMITED SUBATHON — إزالة حد 72 ساعة
import { newSubathon, subathonOp, subathonOnEvent, subathonOnDonation, subathonTick, remaining, newRule, fmtClock, saCapLost, shieldCfg } from "/home/claude/najd/arsh-live/src/engine/clock.js";
import { newRoom, roomEvent, roomClockOp, roomHotkey, roomBots } from "/home/claude/najd/arsh-live/src/engine/room.js";
const H=3600000, M=60000; let ok=0,bad=0; const t=(c:any,m:string)=>{ c?ok++:bad++; console.log((c?"PASS ":"FAIL ")+m) };
const at=(h:number,m=0)=>h*H+m*M;
const mk=(ms:number)=>{ const s:any=newSubathon({initialMs:ms}); s.remainingMs=ms; subathonOp(s,{op:"start"},0); return s };
t(newSubathon({}).maxMs===0,"new subathons have no maximum");
for(const [cur,add,exp] of [[at(71,59),5*M,at(72,4)],[at(72),H,at(73)],[at(72),40*M,at(72,40)],[at(99),2*H,at(101)],[at(500),10*H,at(510)],[at(1000),H,at(1001)],[at(10000),H,at(10001)]] as any){
  const s=mk(cur); subathonOp(s,{op:"add",ms:add,source:"manual"},0); t(remaining(s,0)===exp,`${fmtClock(cur)} + ${add/M} min → ${fmtClock(remaining(s,0))} (expected ${fmtClock(exp)})`) }
// سابثون قديم محفوظ بحد 72 ساعة الافتراضي — بدون تصفير
const old:any=mk(at(71,30)); old.maxMs=72*H; delete old.maxSet; const before=remaining(old,0);
subathonOp(old,{op:"add",ms:2*H,source:"manual"},0); t(old.maxMs===0&&remaining(old,0)===before+2*H,"existing subathon with the old 72h default: limit removed on the fly, time kept + added ("+fmtClock(remaining(old,0))+")");
t(old.status==="running","…not reset / not restarted");
// حد يضعه صانع المحتوى بنفسه يبقى محترماً
const own:any=mk(at(10)); subathonOp(own,{op:"config",config:{maxMs:12*H}},0); subathonOp(own,{op:"add",ms:5*H,source:"manual"},0); t(remaining(own,0)===12*H&&own.maxSet,"a limit the creator sets himself is still respected");
subathonOp(own,{op:"config",config:{maxMs:0}},0); subathonOp(own,{op:"add",ms:5*H,source:"manual"},0); t(remaining(own,0)===17*H,"…and setting it to 0 = unlimited again");
// كل المصادر فوق 72 ساعة
const s:any=mk(at(80)); s.rules.list=[newRule("gift",{giftName:"وردة",giftId:"5655",ms:10*M,enabled:true}),newRule("likes",{every:100,ms:M,enabled:true}),newRule("donation",{unit:1,addMs:2*M,currency:"USD",defaultAction:"add",enabled:true}),newRule("follow",{ms:2*M,enabled:true}),newRule("comment",{keyword:"زد",ms:3*M,enabled:true})];
let r0=remaining(s,0);
subathonOnEvent(s,{type:"gift",id:"g1",giftId:"5655",gift:"وردة",count:3,diamonds:1,user:{name:"a"}},0); t(remaining(s,0)===r0+30*M,"gifts add above 72h"); r0=remaining(s,0);
subathonOnEvent(s,{type:"like",id:"l1",count:200,user:{name:"b"}},0,{likes:200}); t(remaining(s,0)>r0,"taps add above 72h"); r0=remaining(s,0);
subathonOnEvent(s,{type:"follow",id:"f1",user:{name:"c"}},0); t(remaining(s,0)===r0+2*M,"follow adds above 72h"); r0=remaining(s,0);
subathonOnEvent(s,{type:"comment",id:"c1",text:"زد",user:{name:"d"}},0); t(remaining(s,0)===r0+3*M,"chat command adds above 72h"); r0=remaining(s,0);
subathonOnDonation(s,{type:"donation",id:"d1",amount:10,currency:"USD",name:"e"},0); t(remaining(s,0)>r0,"donation adds above 72h"); r0=remaining(s,0);
subathonOp(s,{op:"add",ms:H,source:"hotkey",key:"F8"},0); t(remaining(s,0)===r0+H,"hotkey adds above 72h"); r0=remaining(s,0);
// تزامن
const z:any=mk(at(71,50));
z.rules.list=[newRule("gift",{giftName:"وردة",giftId:"5655",ms:M,enabled:true})]; for(let i=0;i<200;i++) subathonOnEvent(z,{type:"gift",id:"y"+i,giftId:"5655",gift:"وردة",count:1,diamonds:1,user:{name:"u"+i}},0);
t(remaining(z,0)===at(71,50)+200*M,"200 simultaneous gifts all counted ("+fmtClock(remaining(z,0))+")");
// العد التنازلي مستمر
const c:any=mk(at(1000)); const L=subathonTick(c,5000); t(remaining(c,5000)===at(1000)-5000,"countdown continues at 1000h");
t(fmtClock(at(10000))==="10000:00:00"&&fmtClock(at(100))==="100:00:00","display 100:00:00 / 10000:00:00");
// الإنقاص والحماية كما هي
const p:any=mk(at(100)); subathonOp(p,{op:"config",config:{shield:{on:true,ms:3*M}}},0); t(shieldCfg(p).on&&shieldCfg(p).ms===3*M,"last-minutes shield still configurable with no max");
subathonOp(p,{op:"add",ms:-H,source:"manual"},0); t(remaining(p,0)===at(99),"subtraction still works");
// استعادة الزيادات المفقودة (سجل قديم) — مرة واحدة
const R:any=newRoom(); const S=R.C.subathon; S.initialMs=S.remainingMs=at(71,30); roomClockOp(R,{t:"clock",target:"subathon",op:"start"},0); S.maxMs=72*H; S.maxSet=false;
const now=1000; S.status="running"; S.endsAt=now+at(71,30);
R.logs=[{subathonId:S.id,seq:900,deltaMs:30*M,requestedMs:H,reason:"وردة",remainingMs:72*H,at:now},{subathonId:S.id,seq:901,deltaMs:0,requestedMs:20*M,reason:"أسد (وصل الحد الأقصى)",remainingMs:72*H,at:now},{subathonId:S.id,seq:902,deltaMs:5*M,requestedMs:5*M,reason:"فولو",remainingMs:70*H,at:now},{subathonId:"other",seq:5,deltaMs:0,requestedMs:H,reason:"(وصل الحد الأقصى)",remainingMs:72*H,at:now}];
const lost=saCapLost(S,R.logs); t(lost.ms===50*M&&lost.n===2,"found lost additions from logs: "+lost.n+" = "+lost.ms/M+" min (only this subathon, only capped)");
const rb=remaining(S,now); roomClockOp(R,{t:"clock",target:"subathon",op:"restorecap",source:"manual"},now); t(remaining(S,now)===rb+50*M,"restore adds them once");
roomClockOp(R,{t:"clock",target:"subathon",op:"restorecap",source:"manual"},now); t(remaining(S,now)===rb+50*M&&saCapLost(S,R.logs).ms===0,"restore twice → not counted twice");
// حفظ: الحالة JSON كاملة بلا قص (إعادة الاتصال / إعادة التشغيل)
const big:any=mk(at(10000)); const copy=JSON.parse(JSON.stringify(big)); t(remaining(copy,0)===at(10000),"state survives save/reload exactly at 10000h");
console.log(ok+" passed, "+bad+" failed"); process.exit(bad?1:0)
