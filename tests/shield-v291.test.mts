// V29.1 SUBATHON SHIELD — حالات الاختبار الإلزامية على محرك الخادم
import { newSubathon, subathonOp, subathonOnEvent, subathonOnDonation, subathonTick, remaining, shieldActive, shieldCfg, shieldStats, newRule, SHIELD_PRESETS } from "/home/claude/najd/arsh-live/src/engine/clock.js";
import { newRoom, roomTick, roomBots, roomEvent, roomHotkey } from "/home/claude/najd/arsh-live/src/engine/room.js";
import { rbItems } from "/home/claude/najd/arsh-live/src/engine/rboard.js";
const MIN=60000; let ok=0,bad=0; const t=(c:any,m:string)=>{ c?ok++:bad++; console.log((c?"PASS ":"FAIL ")+m) };
const rules=()=>[newRule("gift",{giftName:"وردة",giftId:"5655",ms:-MIN,dir:1,enabled:true}),newRule("gift",{giftName:"أسد",giftId:"6",ms:5*MIN,enabled:true}),newRule("gift",{giftName:"قنبلة",giftId:"9",ms:-5*MIN,dir:1,enabled:true}),newRule("comment",{keyword:"نقص",ms:-MIN,enabled:true})];
const mk=(ms:number,sh:any={on:true,ms:3*MIN})=>{ const s:any=newSubathon({initialMs:ms}); s.remainingMs=ms; s.rules.list=rules(); subathonOp(s,{op:"start"},0); subathonOp(s,{op:"config",config:{shield:sh}},0); return s };
const gift=(s:any,id:string,gid:string,now=0)=>subathonOnEvent(s,{type:"gift",id,giftId:gid,gift:gid,count:1,diamonds:1,user:{name:"u"+id}},now);

t(shieldCfg(newSubathon({})).on===false,"off by default — creator decides");
t(SHIELD_PRESETS.includes(30*1000)&&SHIELD_PRESETS.includes(30*MIN)&&SHIELD_PRESETS.length===8,"presets 30s … 30 min");
let s:any=mk(10*MIN); t(!shieldActive(s,0),"10:00 with 3-min shield → not protected yet");
t(shieldActive(s,7*MIN),"timer reaches 03:00 → protected");
t(shieldActive(s,7*MIN+30000),"02:30 → protected");
let L=gift(s,"a","5655",7*MIN+30000); t(remaining(s,7*MIN+30000)===150000&&L[0].shielded,"−1 min gift at 02:30 → blocked, time stays 02:30");
t(L[0].deltaMs===0&&L[0].user,"the gift is still logged/counted (support recorded)");
L=gift(s,"b","6",7*MIN+30000); t(remaining(s,7*MIN+30000)===450000,"+5 min gift → 07:30");
t(!shieldActive(s,7*MIN+30000),"protection stops automatically above 03:00");
let now=7*MIN+30000+(450000-180000); const T=subathonTick(s,now); t(shieldActive(s,now)&&T.some((x:any)=>x.sa==="shield_on"),"back to 03:00 → re-activates");
const s2:any=mk(4*MIN); gift(s2,"c","9",0); t(remaining(s2,0)===3*MIN,"04:00 −5 min gift → stops at the floor 03:00");
t(shieldStats(s2).blocked===1&&shieldStats(s2).savedMs===3*MIN,"stats: 1 blocked attempt, 3 min kept from being removed");
const s3:any=mk(3*MIN); for(let i=0;i<60;i++) gift(s3,"x"+i,i%3?"5655":"9",0); subathonOnDonation(s3,{type:"donation",id:"d1",amount:5,currency:"USD",message:"نقص",name:"q"},0);
t(remaining(s3,0)===3*MIN,"60 simultaneous −gifts + donation → never below the floor");
subathonOnEvent(s3,{type:"comment",id:"cm1",text:"نقص",user:{name:"z"}},0); t(remaining(s3,0)===3*MIN,"chat command blocked");
const s4:any=mk(2*MIN); subathonTick(s4,0); t(remaining(s4,2*MIN)===0,"natural countdown continues to zero");
t(subathonTick(s4,2*MIN).some((x:any)=>x.sa==="end"||/انتهى/.test(x.reason||""))||s4.status==="ended","subathon ends normally at 00:00");
const s5:any=mk(2*MIN); subathonOp(s5,{op:"shield",on:false},0); gift(s5,"e","5655",0); t(remaining(s5,0)===MIN,"turned off live → subtraction works");
subathonOp(s5,{op:"shield",on:true},0); gift(s5,"f","5655",0); t(remaining(s5,0)===MIN,"turned on again live → protected");
// صلاحيات
const s6:any=mk(2*MIN); subathonOp(s6,{op:"add",ms:-MIN,source:"manual"},0); t(remaining(s6,0)===2*MIN,"creator manual blocked by default");
subathonOp(s6,{op:"config",config:{shield:{allowCreator:true}}},0); subathonOp(s6,{op:"add",ms:-30000,source:"manual"},0); t(remaining(s6,0)===90000,"allow creator manual → works");
subathonOp(s6,{op:"add",ms:-30000,source:"hotkey",key:"F5"},0); t(remaining(s6,0)===90000,"hotkeys separate: still blocked (allowHotkeys off)");
subathonOp(s6,{op:"config",config:{shield:{allowHotkeys:true}}},0); subathonOp(s6,{op:"add",ms:-30000,source:"hotkey",key:"F5"},0); t(remaining(s6,0)===60000,"allow hotkeys → hotkey −30s works");
const s7:any=mk(2*MIN); subathonOp(s7,{op:"add",ms:-MIN,source:"mod",x:{mod:true}},0); t(remaining(s7,0)===2*MIN,"moderators blocked by default");
subathonOp(s7,{op:"config",config:{shield:{allowMods:true}}},0); subathonOp(s7,{op:"add",ms:-MIN,source:"mod",x:{mod:true}},0); t(remaining(s7,0)===MIN,"allowed moderators → works");
const s8:any=mk(2*MIN); s8.shield.allowCreator=true; delete s8.shield.allowHotkeys; t(shieldCfg(s8).allowHotkeys===true,"old setting (creator allowed) keeps hotkeys allowed after update");
// إعدادات المؤشر والصوت
subathonOp(s8,{op:"config",config:{shield:{ov:{style:"crystal",color:"#9fe3ff",size:1.4,show:false},voice:{on:true,text:"<b>تم</b>",g:"f",vol:.5},soundVol:.4}}},0); const c8=shieldCfg(s8);
t(c8.ov.style==="crystal"&&c8.ov.show===false&&c8.ov.size===1.4,"indicator style/size/hide saved");
t(shieldActive(s8,0),"hidden indicator — protection still works");
t(c8.voice.on&&c8.voice.g==="f"&&c8.voice.vol===.5&&!/[<>]/.test(c8.voice.text)&&c8.soundVol===.4,"voice phrase/gender/volume saved (sanitised)");
for(const st of ["silver","gold","crystal","line","clear","noreduce","protected","safe"]){ subathonOp(s8,{op:"config",config:{shield:{ov:{style:st}}}},0); if(shieldCfg(s8).ov.style!==st) t(false,"style "+st) } t(true,"all 8 indicator styles accepted");
const keep=JSON.stringify(shieldCfg(s8)); subathonOp(s8,{op:"config",config:{name:"x"}},0); t(JSON.stringify(shieldCfg(s8))===keep,"other timer config changes keep shield settings");
// الغرفة: صوت + إعلان مرة واحدة، قوانين البث
const R:any=newRoom(); roomBots(R,{tts:{on:false},hotkeys:{sets:[{id:"m",name:"m",keys:[{combo:"F6",act:"sh_toggle"},{combo:"F7",act:"sa_sub",ms:MIN}]}]}},{});
const S:any=R.C.subathon; S.initialMs=S.remainingMs=4*MIN; S.rules.list=rules(); let n0=Date.now(); roomHotkey(R,{combo:"F6",pid:"p1",at:n0},n0);
t(shieldCfg(S).on,"hotkey toggles protection on (existing hotkey system)");
const {subathonOp:op2}=await import("/home/claude/najd/arsh-live/src/engine/clock.js"); op2(S,{op:"start"},n0); op2(S,{op:"config",config:{shield:{sound:"lib:x",voice:{on:true}}}},n0);
let o1=roomTick(R,n0+MIN+1000), o2=roomTick(R,n0+MIN+2000), o3=roomTick(R,n0+MIN+3000);
const vs=[o1,o2,o3].flatMap((r:any)=>r.out||r).filter((m:any)=>m&&m.t==="ttsreq");
t(vs.length===1&&/حماية السابثون/.test(vs[0].it.text)&&vs[0].it.voice==="sa_m","voice announcement once on activation (male, default phrase) even if general TTS reading is off");
const b0=shieldStats(S).blocked, ge={type:"gift",id:"dupG",giftId:"5655",gift:"وردة",count:1,diamonds:1,user:{id:"q",name:"q"}}; roomEvent(R,ge as any,n0+MIN+3100); roomEvent(R,ge as any,n0+MIN+3200); t(shieldStats(S).blocked===b0+1,"same gift arriving twice (reconnect) → counted once");
const r7=roomHotkey(R,{combo:"F7",pid:"p2",at:n0+MIN+3500},n0+MIN+3500); t(Math.abs(remaining(S,n0+MIN+3500)-(3*MIN-3500))<1500,"hotkey −1 min respects protection");
const items=rbItems({type:"rules",shieldView:""},S); t(items.filter((x:any)=>x.ms<0).every((x:any)=>x.locked),"rules overlay: subtract rules locked while protected");
S.shield.rules="rule"; t(rbItems({type:"rules"},S)[0].what==="حماية الدقائق الأخيرة مفعلة","rule mode shows «حماية الدقائق الأخيرة مفعلة»");
S.shield.rules="hide"; t(!rbItems({type:"rules"},S).some((x:any)=>x.ms<0),"hide mode hides subtract rules");
S.shield.rules="paused"; t(rbItems({type:"rules"},S).filter((x:any)=>x.ms<0).every((x:any)=>/متوقف/.test(x.text)),"paused mode writes «متوقف مؤقتاً»");
S.shieldIn=false; t(!rbItems({type:"rules"},S).some((x:any)=>x.locked),"after protection ends rules return to normal");
console.log(ok+" passed, "+bad+" failed"); process.exit(bad?1:0)
